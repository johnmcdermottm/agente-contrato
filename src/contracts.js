export const categories = [
  { name: 'Jugadores', color: 'gold', terms: ['contrato de jugador', 'jugador profesional', 'contrato deportivo', 'derechos federativos', 'futbolista', 'transferencia deportiva', 'jugador'] },
  { name: 'Auspicios', color: 'purple', terms: ['contrato de auspicio', 'contrato de patrocinio', 'patrocinador', 'auspiciante', 'auspicio', 'patrocinio', 'sponsor'] },
  { name: 'Administrativos', color: 'blue', terms: ['contrato administrativo', 'contrato de trabajo', 'contrato laboral', 'personal administrativo', 'relacion de dependencia', 'cargo administrativo', 'administrativo'] },
  { name: 'Créditos', color: 'green', terms: ['contrato de credito', 'contrato de mutuo', 'tasa de interes', 'linea de credito', 'entidad financiera', 'prestamo', 'credito', 'mutuo'] },
  { name: 'Licencias', color: 'pink', terms: ['contrato de licencia', 'licencia de uso', 'uso de marca', 'licenciante', 'licenciatario', 'regalias', 'licencia'] },
  { name: 'Acuerdos de pago', color: 'orange', terms: ['acuerdo de pago', 'convenio de pago', 'reconocimiento de deuda', 'plan de pagos', 'acuerdo de refinanciamiento', 'cuotas pendientes'] },
  { name: 'Proveedores', color: 'teal', terms: ['contrato de suministro', 'contrato de proveedor', 'orden de compra', 'prestacion de servicios', 'proveedor', 'suministro', 'entrega de bienes'] },
]

export const statuses = ['Borrador', 'En revisión', 'Pendiente de firma', 'Vigente', 'Archivado']
export const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim()

export function classify(filename, content) {
  const title = ' ' + normalize(filename.replace(/\.[^.]+$/, '')) + ' '
  const body = ' ' + normalize(content) + ' '
  const ranked = categories.map(({ name, terms }) => {
    const score = terms.reduce((sum, term) => {
      const phrase = ' ' + term + ' '
      return sum + (title.includes(phrase) ? 5 : 0)
        + (body.includes(phrase) ? (term.includes(' ') ? 3 : 1) : 0)
    }, 0)
    return { name, score }
  }).sort((a, b) => b.score - a.score)
  const [first, second] = ranked
  return first.score >= 3 && first.score - second.score >= 2 ? first.name : ''
}

export async function extract(file) {
  const extension = file.name.split('.').pop().toLowerCase()
  if (extension === 'txt') return file.text()
  if (extension === 'docx') {
    const { unzipSync, strFromU8 } = await import('fflate')
    const archive = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: entry => entry.name === 'word/document.xml' && entry.originalSize < 16 * 1024 * 1024,
    })
    if (!archive['word/document.xml']) throw new Error('Documento de Word ilegible')
    const xml = new DOMParser().parseFromString(strFromU8(archive['word/document.xml']), 'application/xml')
    return Array.from(xml.getElementsByTagNameNS('*', 'p'), paragraph =>
      Array.from(paragraph.getElementsByTagNameNS('*', 't'), node => node.textContent).join('')
    ).join('\n')
  }
  const [{ getDocument, GlobalWorkerOptions }, { default: worker }] = await Promise.all([
    import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  GlobalWorkerOptions.workerSrc = worker
  const task = getDocument({ data: await file.arrayBuffer(), isEvalSupported: false })
  try {
    const pdf = await task.promise
    const lines = []
    for (let page = 1; page <= pdf.numPages; page++) {
      const content = await (await pdf.getPage(page)).getTextContent()
      lines.push(content.items.map(item => item.str || '').join(' '))
    }
    return lines.join('\n')
  } finally {
    await task.destroy()
  }
}

let database
function openDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('barcelona-clm', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('contracts', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => { database = undefined; reject(request.error) }
  })
  return database
}

async function transact(mode, operation) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('contracts', mode)
    const request = operation(transaction.objectStore('contracts'))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error ?? request.error)
  })
}

export const listContracts = () => transact('readonly', store => store.getAll())
export const saveContract = contract => transact('readwrite', store => store.put(contract))
export const removeContract = id => transact('readwrite', store => store.delete(id))

export function daysLeft(date, now = new Date()) {
  if (!date) return Infinity
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((Date.parse(date + 'T00:00:00Z') - today) / 86400000)
}

export function isDue(contract) {
  const days = daysLeft(contract.end)
  return contract.status === 'Vigente' && days >= 0 && days <= 60
}
