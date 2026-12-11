import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Archive, BriefcaseBusiness, CalendarDays, ChevronDown, CircleDollarSign, ClipboardList,
  FileText, FolderOpen, Handshake, Landmark, LayoutGrid, LockKeyhole, Package,
  Plus, Search, Tag, Users, X,
} from 'lucide-react'
import { categories, statuses, normalize, listContracts, saveContract, removeContract, daysLeft, isDue } from './contracts.js'
import Editor from './Editor.jsx'
import './style.css'

const icons = [Users, Handshake, BriefcaseBusiness, Landmark, Tag, CircleDollarSign, Package]
const modules = categories.map((item, index) => ({ ...item, Icon: icons[index] }))
const byCategory = Object.fromEntries(modules.map(item => [item.name, item]))
const views = [
  { id: 'board', label: 'Flujo de trabajo', Icon: ClipboardList },
  { id: 'files', label: 'Archivo', Icon: LayoutGrid },
  { id: 'agenda', label: 'Agenda', Icon: CalendarDays },
]
const statusClass = {
  Borrador: 'slate', 'En revisión': 'amber', 'Pendiente de firma': 'blue',
  Vigente: 'green', Archivado: 'slate', Vencido: 'red', 'Por vencer': 'amber',
}
const formatter = new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const formatDate = date => formatter.format(new Date(date + 'T00:00:00Z'))
const effectiveStatus = item => item.status === 'Vigente' && daysLeft(item.end) < 0 ? 'Vencido' : item.status
const badgeLabel = item => isDue(item) ? 'Por vencer' : effectiveStatus(item)

function relativeDate(offset) {
  const date = new Date()
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + offset)).toISOString().slice(0, 10)
}

const examples = [
  ['Incorporación al plantel profesional', 'Andrés Lema', 'Jugadores', 'Pendiente de firma', 120, 'Contrato de jugador profesional. Las partes acuerdan una incorporación simulada al plantel por una temporada.'],
  ['Visibilidad de marca en estadio', 'Costa Luz', 'Auspicios', 'En revisión', 71, 'Contrato de auspicio. El patrocinador ficticio recibe presencia de marca en el estadio durante seis jornadas.'],
  ['Coordinación operativa de partidos', 'Marina Torres', 'Administrativos', 'Vigente', 34, 'Contrato de trabajo para personal administrativo. La contraparte coordina el registro operativo de partidos.'],
  ['Financiamiento de equipamiento', 'Financiera del Sur', 'Créditos', 'Borrador', null, 'Contrato de crédito. Una entidad financiera ficticia ofrece un préstamo para renovar equipamiento.'],
  ['Uso de escudo en indumentaria', 'Taller Albamar', 'Licencias', 'Vigente', 12, 'Contrato de licencia de uso de marca. Se autoriza el uso ficticio del escudo en una colección de demostración.'],
  ['Convenio de cuotas pendientes', 'Gestión Litoral', 'Acuerdos de pago', 'En revisión', 95, 'Convenio de pago y reconocimiento de deuda. Las partes acuerdan un plan de pagos simulado en tres cuotas.'],
  ['Suministro de material de entrenamiento', 'Cancha Norte', 'Proveedores', 'Archivado', -30, 'Contrato de suministro. El proveedor ficticio entrega material de entrenamiento en dos lotes.'],
].map(([title, party, category, status, offset, notes], index) => ({
  id: 'demo-' + index, title, party, category, status, notes,
  start: relativeDate(-60), end: offset === null ? '' : relativeDate(offset),
  created: 10 - index, code: 'DEMO-' + String(index + 1).padStart(3, '0'),
}))

function ContractCard({ item, onOpen }) {
  const { Icon } = byCategory[item.category]
  const status = badgeLabel(item)
  return <button className="contract-card" onClick={() => onOpen(item)}>
    <span className="card-category"><Icon size={15} />{item.category}</span>
    <strong>{item.title}</strong>
    <span className="counterparty">{item.party || item.code}</span>
    <span className="card-meta"><span className={'status-pill ' + statusClass[status]}>{status}</span>
      {item.end && <span>{formatDate(item.end)}</span>}
    </span>
  </button>
}

function Workflow({ items, onOpen, onArchive }) {
  const lanes = [
    ...statuses.filter(status => status !== 'Archivado'),
    'Vencido',
  ]
  return <>
    <div className="board">
      {lanes.filter(lane => lane !== 'Vencido' || items.some(item => effectiveStatus(item) === lane)).map(lane => {
        const contracts = items.filter(item => effectiveStatus(item) === lane)
        return <section className={'lane ' + statusClass[lane]} key={lane} aria-label={lane}>
          <div className="lane-heading"><h3>{lane}</h3><span>{contracts.length}</span></div>
          {contracts.length ? contracts.map(item => <ContractCard key={item.id} item={item} onOpen={onOpen} />)
            : <p className="lane-empty">Sin contratos</p>}
        </section>
      })}
    </div>
    <button className="text-button archive-link" onClick={onArchive}><Archive size={17} /> Ver archivados</button>
  </>
}

function DeadlineList({ items, onOpen }) {
  const deadlines = items.filter(isDue).sort((a, b) => a.end.localeCompare(b.end))
  return <div className="deadline-list">
    {deadlines.length ? deadlines.map(item => <button key={item.id} className="deadline" onClick={() => onOpen(item)}>
      <span className="date-tile"><CalendarDays size={20} />{formatDate(item.end)}</span>
      <span className="deadline-contract"><strong>{item.title}</strong><small>{item.category}{item.party && ' · ' + item.party}</small></span>
      <span className="status-pill amber">{daysLeft(item.end) === 0 ? 'Vence hoy' : 'En ' + daysLeft(item.end) + ' días'}</span>
    </button>) : <div className="empty"><CalendarDays size={26} /><p>No hay vencimientos en los próximos 60 días.</p></div>}
  </div>
}


const draftSections = {
  Jugadores: ['Comparecientes', 'Antecedentes', 'Objeto y vinculación deportiva', 'Plazo', 'Remuneración y forma de pago', 'Obligaciones de las partes', 'Terminación', 'Solución de controversias'],
  Auspicios: ['Comparecientes', 'Antecedentes', 'Objeto del auspicio', 'Prestaciones publicitarias', 'Contraprestación y forma de pago', 'Plazo', 'Uso de marcas', 'Terminación', 'Solución de controversias'],
  Administrativos: ['Comparecientes', 'Antecedentes', 'Objeto y funciones', 'Modalidad y condiciones de la relación', 'Remuneración', 'Plazo', 'Obligaciones de las partes', 'Terminación', 'Solución de controversias'],
  Créditos: ['Comparecientes', 'Antecedentes', 'Monto y destino del crédito', 'Intereses y costos', 'Plazo y forma de pago', 'Garantías', 'Incumplimiento', 'Solución de controversias'],
  Licencias: ['Comparecientes', 'Antecedentes', 'Objeto y derechos licenciados', 'Alcance, territorio y restricciones', 'Contraprestación', 'Plazo', 'Propiedad intelectual', 'Terminación', 'Solución de controversias'],
  'Acuerdos de pago': ['Comparecientes', 'Antecedentes de la obligación', 'Monto reconocido', 'Calendario y forma de pago', 'Incumplimiento', 'Garantías, si corresponden', 'Solución de controversias'],
  Proveedores: ['Comparecientes', 'Antecedentes', 'Objeto del contrato', 'Especificaciones y entregables', 'Precio y forma de pago', 'Plazo', 'Obligaciones y garantías', 'Terminación', 'Solución de controversias'],
}

const wordMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const wordEscape = value => String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]))
const wordParagraph = (value, { bold = false, center = false, size = 24 } = {}) =>
  '<w:p><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/><w:jc w:val="' + (center ? 'center' : 'both') + '"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="' + size + '"/>' + (bold ? '<w:b/>' : '') + '</w:rPr><w:t xml:space="preserve">' + wordEscape(value) + '</w:t></w:r></w:p>'

async function makeWord(form, body) {
  const { zipSync, strToU8 } = await import('fflate')
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const parts = [
    wordParagraph('BORRADOR · SUJETO A REVISIÓN JURÍDICA', { bold: true, center: true, size: 18 }),
    wordParagraph(form.title.trim(), { bold: true, center: true, size: 32 }),
    wordParagraph('Categoría: ' + form.category),
    ...(form.party.trim() ? [wordParagraph('Contraparte: ' + form.party.trim())] : []),
    ...(form.start ? [wordParagraph('Fecha de inicio: ' + form.start)] : []),
    ...(form.end ? [wordParagraph('Fecha de vencimiento: ' + form.end)] : []),
    wordParagraph(''),
    ...body.replace(/\r\n?/g, '\n').split('\n').map(line => wordParagraph(line)),
  ].join('')
  const archive = zipSync({
    '[Content_Types].xml': strToU8(xml + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels': strToU8(xml + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml': strToU8(xml + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + parts + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>'),
  })
  const filename = form.title.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/[. ]+$/, '').slice(0, 100) || 'Contrato'
  return new File([archive], filename + '.docx', { type: wordMime })
}

function DraftEditor({ contract, initialCategory, onClose, onSave, onDelete }) {
  const dialog = React.useRef(null)
  const [form, setForm] = useState(() => contract ?? { title: '', category: initialCategory || '', party: '', start: '', end: '', status: 'Borrador', notes: '' })
  const [body, setBody] = useState(contract?.draftBody ?? '')
  const [instructions, setInstructions] = useState('')
  const [accessCode, setAccessCode] = useState('')
  const [aiEnabled, setAiEnabled] = useState(null)
  const [consent, setConsent] = useState(false)
  useEffect(() => { let live = true; fetch('/api/draft/status', {cache:'no-store'}).then(r => r.json()).then(data => { if(live) setAiEnabled(data.enabled === true) }).catch(() => { if(live) setAiEnabled(false) }); return () => {live=false} }, [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { dialog.current.showModal() }, [])
  function update(event) {
    const { name, value } = event.target
    setForm(old => ({ ...old, [name]: value }))
  }
  async function generate(save) {
    if (busy) return
    if (!form.title.trim() || !form.category || !body.trim()) {
      setError('Completa el título, la categoría y el contenido del documento.')
      return
    }
    if (form.start && form.end && form.end < form.start) {
      setError('El vencimiento debe ser igual o posterior a la fecha de inicio.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const file = await makeWord(form, body)
      if (save) {
        const id = form.id ?? crypto.randomUUID()
        await onSave({ ...form, id, title: form.title.trim(), party: form.party.trim(), draftBody: body, file, code: form.code ?? 'BSC-' + id.slice(0, 8).toUpperCase(), created: form.created ?? Date.now() })
      } else {
        const url = URL.createObjectURL(file)
        const link = document.createElement('a')
        link.href = url
        link.download = file.name
        document.body.appendChild(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
      }
    } catch (err) {
      console.error('No se pudo generar o guardar el documento', err)
      setError(save ? 'No se pudo generar o guardar el Word. Revisa el almacenamiento del navegador e inténtalo de nuevo.' : 'No se pudo generar el Word. Inténtalo de nuevo.')
    } finally { setBusy(false) }
  }
  async function generateAI() {
    if (busy) return
    if (!form.title.trim() || !form.category || !instructions.trim()) return setError('Indica el título, categoría y las condiciones del documento.')
    if (!consent || !accessCode) return setError('Autoriza el envío de los datos e introduce tu código de acceso.')
    if (body.trim() && !window.confirm('Se reemplazará el borrador actual. ¿Continuar?')) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/draft', {
        method: 'POST',
        headers: {'Content-Type':'application/json','X-Mesa-Access-Code':accessCode},
        body: JSON.stringify({title:form.title,category:form.category,party:form.party,start:form.start,end:form.end,instructions})
      })
      const data = await response.json()
      if (!response.ok || typeof data.draft !== 'string') throw new Error(data.error || 'No se pudo redactar el documento.')
      setBody(data.draft)
      setForm(old => ({ ...old, status:'Borrador' }))
    } catch (err) { setError(err.message || 'No se pudo conectar con la IA.') }
    finally { setBusy(false) }
  }
  async function deleteDraft() {
    if (!contract || !window.confirm('¿Eliminar este documento del repositorio local?')) return
    setBusy(true)
    try { await onDelete(contract.id) } catch { setError('No se pudo eliminar el documento.'); setBusy(false) }
  }
  function insertTemplate() {
    const sections = draftSections[form.category]
    if (!sections || body.trim()) return
    setBody(sections.map((section, i) => (i + 1) + '. ' + section.toUpperCase() + '\n[Completar]\n').join('\n') + '\nFIRMAS\n[Completar]')
  }
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); if (!busy) onClose() }} aria-labelledby="draft-title" style={{width:'min(790px, calc(100% - 24px))'}}>
    <header className="dialog-header"><div><h2 id="draft-title">{contract ? 'Editar documento' : 'Crear documento Word'}</h2><p>Describe el documento y la IA redactará sus cláusulas completas.</p></div><button type="button" className="icon-button" aria-label="Cerrar" onClick={onClose} disabled={busy}><X size={21}/></button></header>
    <form onSubmit={event => { event.preventDefault(); generate(true) }}>
      <div className="dialog-body">
        <fieldset disabled={busy}>
          <label>Título del documento<input name="title" value={form.title} onChange={update} maxLength={200} required /></label>
          <div className="field-grid">
            <label>Categoría<select name="category" value={form.category} onChange={update} required><option value="">Seleccionar categoría</option>{categories.map(({name}) => <option key={name}>{name}</option>)}</select></label>
            <label>Estado<select name="status" value={form.status} onChange={update}>{statuses.map(status => <option key={status}>{status}</option>)}</select></label>
          </div>
          <label>Contraparte<input name="party" value={form.party} onChange={update} maxLength={160}/></label>
          <div className="field-grid"><label>Fecha de inicio<input type="date" name="start" value={form.start} onChange={update}/></label><label>Fecha de vencimiento<input type="date" name="end" value={form.end} min={form.start || undefined} onChange={update}/></label></div>
          <div style={{display:'flex',flexDirection:'column',gap:9,padding:12,border:'1px solid var(--border)',borderRadius:8,background:'#fffbee'}}>
            <strong>Asistente de redacción jurídica</strong>
            <label>¿Qué documento necesitas?<textarea value={instructions} onChange={event => setInstructions(event.target.value)} rows={5} maxLength={12000} placeholder="Ej.: contrato de auspicio por 12 meses, USD 30.000 pagaderos en tres cuotas, publicidad en camiseta y redes sociales. Indica las condiciones que deben constar."/></label>
            {aiEnabled === false && <p className="suggestion">La IA necesita activación en Railway. La descarga y edición manual siguen disponibles.</p>}
            <label>Código privado de acceso<input type="password" value={accessCode} onChange={event => setAccessCode(event.target.value)} autoComplete="off" maxLength={256}/></label>
            <label style={{display:'flex',flexDirection:'row',alignItems:'flex-start',fontWeight:400}}><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} style={{width:18,minHeight:18,flexShrink:0}}/> Autorizo enviar al proveedor de IA únicamente el título, categoría, contraparte, fechas e instrucciones. Evitaré datos confidenciales o personales sin autorización.</label>
            <button type="button" className="button primary" onClick={generateAI} disabled={busy || aiEnabled !== true || !consent}>{busy ? 'Procesando…' : 'Redactar documento con IA'}</button>
          </div>
          <button type="button" className="button secondary" onClick={insertTemplate} disabled={!form.category || !!body.trim()}>Insertar estructura de {form.category || 'contrato'}</button>
          <label>Contenido del documento<textarea value={body} onChange={event => setBody(event.target.value)} rows={12} maxLength={100000} required placeholder="Escribe o pega aquí el contenido del documento. Completa las cláusulas antes de usarlo."/></label>
          <label>Notas internas (no se incluyen en Word)<textarea name="notes" value={form.notes} onChange={update} rows={2} maxLength={6000}/></label>
          <p style={{fontSize:'.85rem', color:'var(--muted)'}}>Todo texto generado es un borrador. Verifica los datos, las cláusulas y la normativa vigente antes de firmar. El archivo Word se genera localmente.</p>
        </fieldset>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      <footer className="dialog-footer">{contract && <button type="button" className="text-button danger" onClick={deleteDraft} disabled={busy}>Eliminar</button>}<div className="dialog-actions">
        <button type="button" className="button secondary" onClick={onClose} disabled={busy}>Cancelar</button>
        <button type="button" className="button secondary" onClick={() => generate(false)} disabled={busy}>Descargar Word</button>
        <button type="submit" className="button primary" disabled={busy}>{busy ? 'Generando…' : 'Guardar documento'}</button>
      </div></footer>
    </form>
  </dialog>
}

function App() {
  const [records, setRecords] = useState([])
  const [demo, setDemo] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const [view, setView] = useState('board')
  const [module, setModule] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [editor, setEditor] = useState(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    listContracts().then(items => {
      if (!active) return
      setRecords(items)
      if (!items.length) {
        try { setDemo(localStorage.getItem('bsc-demo-hidden') !== 'yes') }
        catch { setDemo(true) }
      }
    }).catch(() => { if (active) setStorageError(true) }).finally(() => { if (active) setLoaded(true) })
    return () => { active = false }
  }, [])

  const data = demo ? examples : records
  const search = normalize(query)
  const results = data.filter(item => {
    const text = normalize([item.title, item.party, item.code, item.category].join(' '))
    return (!module || item.category === module) && (!search || text.includes(search))
      && (view !== 'files' || !status || effectiveStatus(item) === status)
  }).sort((a, b) => b.created - a.created)
  const dueCount = data.filter(isDue).length
  const openEditor = contract => { setNotice(''); setEditor({ contract, create: typeof contract?.draftBody === 'string' }) }
  const openDraft = () => { setNotice(''); setEditor({ create: true }) }

  function navigate(destination, nextModule = '', nextStatus = '') {
    setView(destination)
    setModule(nextModule)
    setStatus(nextStatus)
    setQuery('')
  }

  function hideDemo() {
    try { localStorage.setItem('bsc-demo-hidden', 'yes') } catch { /* The current session still applies. */ }
    setDemo(false)
  }

  async function commit(item) {
    await saveContract(item)
    setRecords(previous => [...previous.filter(row => row.id !== item.id), item])
    hideDemo()
    navigate('files', item.category)
    setEditor(null)
    setNotice('Contrato guardado en ' + item.category + '.')
  }

  async function erase(id) {
    await removeContract(id)
    setRecords(previous => previous.filter(row => row.id !== id))
    setEditor(null)
    setNotice('Contrato eliminado.')
  }

  return <div className="app">
    <header className="masthead"><div className="masthead-content">
      <button className="brand" onClick={() => navigate('board')} aria-label="Mesa Legal, inicio">
        <img src="/escudo.png" alt="" /><span><strong>Mesa Legal</strong><small>Barcelona Sporting Club</small></span>
      </button>
      <nav aria-label="Vistas principales">
        {views.map(({ id, label, Icon }) => <button key={id} className={view === id ? 'current' : ''} aria-current={view === id ? 'page' : undefined} onClick={() => navigate(id)}>
          <Icon size={17} />{label}{id === 'agenda' && dueCount > 0 && <span className="nav-count">{dueCount}</span>}
        </button>)}
      </nav>
      <span className="local"><LockKeyhole size={15} /> Local</span>
    </div></header>
    <main>
      <section className="intro">
        <div>
          <h1>{view === 'board' ? 'Mesa de contratos' : view === 'agenda' ? 'Agenda de vencimientos' : 'Archivo contractual'}</h1>
          <p>{view === 'board' ? 'Revisa el avance de cada contrato desde borrador hasta su entrada en vigencia.' : view === 'agenda' ? 'Consulta los contratos vigentes que vencen dentro de los próximos 60 días.' : 'Encuentra los documentos guardados en cada módulo.'}</p>
        </div>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 8}}><button className="button secondary" onClick={() => openEditor()} disabled={!loaded || storageError}><Plus size={20} /> Subir contrato</button><button className="button primary" onClick={openDraft} disabled={!loaded || storageError}><FileText size={20} /> Crear documento</button></div>
      </section>
      {demo && <div className="message demo"><span>Estás viendo contratos ficticios.</span><button className="text-button" onClick={hideDemo}>Abrir mi repositorio</button></div>}
      {notice && <div className="message success" role="status">{notice}<button className="icon-button" aria-label="Cerrar aviso" onClick={() => setNotice('')}><X size={18} /></button></div>}
      {storageError && <p className="error" role="alert">El almacenamiento local no está disponible.</p>}

      {view !== 'agenda' && <>
        <div className="module-tabs" aria-label="Módulos">
          <button className={!module ? 'chosen' : ''} aria-pressed={!module} onClick={() => setModule('')}><FolderOpen size={18} />Todos</button>
          {modules.map(({ name, Icon }) => <button key={name} className={module === name ? 'chosen' : ''} aria-pressed={module === name} onClick={() => setModule(name)}><Icon size={18} />{name}</button>)}
        </div>
        <div className="filters">
          <label className="search"><Search size={18} /><input aria-label="Buscar contratos" placeholder="Buscar por título, contraparte o código" value={query} onChange={event => setQuery(event.target.value)} />
            {query && <button className="icon-button" aria-label="Limpiar búsqueda" onClick={() => setQuery('')}><X size={16} /></button>}
          </label>
          {view === 'files' && <label className="filter"><select aria-label="Estado del contrato" value={status} onChange={event => setStatus(event.target.value)}>
            <option value="">Todos los estados</option>
            {[...statuses, 'Vencido'].map(item => <option key={item}>{item}</option>)}
          </select><ChevronDown size={17} /></label>}
        </div>
      </>}
      {!loaded ? <p className="empty" role="status">Cargando contratos…</p> : <>
        {view === 'board' && <Workflow items={results} onOpen={openEditor} onArchive={() => navigate('files', module, 'Archivado')} />}
        {view === 'agenda' && <DeadlineList items={data} onOpen={openEditor} />}
        {view === 'files' && (results.length ? <div className="card-grid" aria-label="Resultados del archivo">
          {results.map(item => <ContractCard key={item.id} item={item} onOpen={openEditor} />)}
        </div> : <div className="empty"><FileText size={28} /><p>{query || status ? 'No encontramos contratos con esos filtros.' : 'Este módulo aún no tiene contratos.'}</p></div>)}
      </>}
      {loaded && !demo && !records.length && !storageError && <button className="text-button example-link" onClick={() => { setDemo(true); navigate('board') }}>Explorar con contratos ficticios</button>}
    </main>
    {editor && (editor.create ? <DraftEditor contract={editor.contract} initialCategory={module} onClose={() => setEditor(null)} onSave={commit} onDelete={erase} /> : <Editor contract={editor.contract} initialCategory={module} onClose={() => setEditor(null)} onSave={commit} onDelete={erase} />)}
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
