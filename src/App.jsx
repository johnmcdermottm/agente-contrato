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
  const openEditor = contract => { setNotice(''); setEditor({ contract }) }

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
        <button className="button primary" onClick={() => openEditor()} disabled={!loaded || storageError}><Plus size={20} /> Subir contrato</button>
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
    {editor && <Editor contract={editor.contract} initialCategory={module} onClose={() => setEditor(null)} onSave={commit} onDelete={erase} />}
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
