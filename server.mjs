import { createServer } from 'node:http'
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

createServer(async (request, response) => {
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
