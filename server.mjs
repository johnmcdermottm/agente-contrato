import { createServer } from 'node:http'
import { createHash, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { createReadStream } from 'node:fs'
import { readdir, stat } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'

const dist = new URL('./dist/', import.meta.url)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
}
const assets = new Map([['/', new URL('index.html', dist)]])
for (const name of await readdir(dist, { recursive: true, withFileTypes: true })) {
  if (!name.isFile()) continue
  const path = relative(fileURLToPath(dist), join(name.parentPath, name.name)).replaceAll('\\', '/')
  assets.set('/' + path, new URL(path, dist))
}


const allowedCategories = new Set(['Jugadores','Auspicios','Administrativos','Créditos','Licencias','Acuerdos de pago','Proveedores'])
const apiKey = process.env.OPENAI_API_KEY || ''
const accessCode = process.env.MESA_AI_ACCESS_CODE || ''
const aiReady = () => !!apiKey && accessCode.length >= 24
let requestTimes = []
let activeGenerations = 0
function json(response, status, data) {
  response.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  response.end(JSON.stringify(data))
}
function authorized(value) {
  const expected = createHash('sha256').update(accessCode).digest()
  const received = createHash('sha256').update(typeof value === 'string' ? value : '').digest()
  return timingSafeEqual(expected, received)
}
async function draftRequest(request, response) {
  if (!aiReady()) return json(response, 503, {error:'La IA aún no está activada. Configura OPENAI_API_KEY y MESA_AI_ACCESS_CODE en Railway.'})
  if (!authorized(request.headers['x-mesa-access-code'])) return json(response, 401, {error:'Código de acceso incorrecto.'})
  if (!String(request.headers['content-type'] || '').startsWith('application/json')) return json(response,415,{error:'Formato no admitido.'})
  let payload
  try {
    let bytes = 0
    const chunks = []
    for await (const chunk of request) {
      bytes += chunk.length
      if (bytes > 48000) { json(response,413,{error:'La solicitud es demasiado extensa.'}); return }
      chunks.push(chunk)
    }
    payload = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch { return json(response,400,{error:'Solicitud inválida.'}) }
  if (!payload || typeof payload !== 'object') return json(response,400,{error:'Solicitud inválida.'})
  const { title, category, party, start, end, instructions } = payload
  const fields = [title, category, party, start, end, instructions]
  if (fields.some(v => typeof v !== 'string') || !title.trim() || title.length > 200 || !allowedCategories.has(category) || party.length > 160 || start.length > 10 || end.length > 10 || !instructions.trim() || instructions.length > 12000) return json(response,400,{error:'Completa el título, categoría y las instrucciones del documento.'})
  const now = Date.now()
  requestTimes = requestTimes.filter(t => now-t < 86400000)
  if (activeGenerations >= 2 || requestTimes.length >= 60 || requestTimes.filter(t => now-t < 60000).length >= 6) return json(response,429,{error:'Límite temporal de generación alcanzado. Inténtalo más tarde.'})
  requestTimes.push(now)
  activeGenerations++
  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method:'POST',
      headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},
      signal:AbortSignal.timeout(110000),
      body:JSON.stringify({
        model:process.env.OPENAI_MODEL || 'gpt-6.1-sol',
        store:false,
        max_output_tokens:6500,
        instructions:'Redacta un borrador contractual completo y profesional en español para el departamento jurídico de Barcelona Sporting Club, Ecuador. Usa exclusivamente los hechos suministrados; no inventes representantes, identificaciones, valores, fechas, domicilios, jurisdicción ni obligaciones pactadas. Marca la información faltante como [POR COMPLETAR]. Redacta cláusulas completas, numeradas, con títulos, comparecientes, objeto, obligaciones, condiciones económicas y de duración cuando correspondan, terminación, controversias y firmas; adapta la estructura al tipo de documento. No afirmes que una norma está vigente ni cites artículos o jurisprudencia no proporcionados y verificados por el usuario. No introduzcas condiciones materiales no acordadas sin identificarlas como [PROPUESTA SUJETA A REVISIÓN]. Entrega únicamente el texto editable del borrador, sin Markdown ni comentarios externos. No repitas el título ni la etiqueta de borrador porque el exportador Word los añade.',
        input:JSON.stringify({title,category,party,start,end,instructions})
      })
    })
    if (!upstream.ok) return json(response,502,{error:'El proveedor de IA no pudo generar el documento. Revisa la clave, el saldo y el modelo configurados.'})
    const result = await upstream.json()
    const draft = (result.output || []).filter(item=>item.type==='message').flatMap(item=>item.content || []).filter(item=>item.type==='output_text').map(item=>item.text).join('\n').trim()
    if (!draft || result.status !== 'completed') return json(response,502,{error:'La generación no terminó correctamente. Reduce la extensión de la solicitud o vuelve a intentarlo.'})
    return json(response,200,{draft})
  } catch { return json(response,502,{error:'No se pudo conectar con el servicio de IA. Inténtalo de nuevo.'}) }
  finally { activeGenerations-- }
}

createServer(async (request, response) => {
  const path = request.url.split('?')[0]
  if (path === '/api/draft/status' && request.method === 'GET') return json(response, 200, {enabled:aiReady()})
  if (path === '/api/draft' && request.method === 'POST') return draftRequest(request,response)
  const method = request.method
  if (method !== 'GET' && method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  const file = assets.get(request.url.split('?')[0])
  if (!file) {
    response.writeHead(404).end('No encontrado')
    return
  }

  try {
    const info = await stat(file)
    response.writeHead(200, {
      'Content-Type': types[extname(file.pathname)] || 'application/octet-stream',
      'Content-Length': info.size,
      'X-Content-Type-Options': 'nosniff',
    })
    if (method === 'HEAD') response.end()
    else createReadStream(file).on('error', () => response.destroy()).pipe(response)
  } catch {
    response.writeHead(500).end('No se pudo servir el archivo')
  }
}).listen(Number(process.env.PORT || 3000), '0.0.0.0')
