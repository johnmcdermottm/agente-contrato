import React, { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, Sparkles, UploadCloud, X } from 'lucide-react'
import { categories, statuses, classify, extract } from './contracts.js'

const blank = { title: '', category: '', party: '', status: 'Borrador', start: '', end: '', notes: '' }

export default function Editor({ contract, initialCategory, onClose, onSave, onDelete }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const currentRead = useRef(0)
  const [form, setForm] = useState(contract ?? { ...blank, category: initialCategory })
  const [file, setFile] = useState(contract?.file)
  const [reading, setReading] = useState(false)
  const [suggestion, setSuggestion] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    dialog.current.showModal()
    return () => { currentRead.current++ }
  }, [])

  function update(event) {
    const { name, value } = event.target
    setForm(previous => ({ ...previous, [name]: value }))
  }

  async function selectFile(selected) {
    if (!selected || busy) return
    if (!/\.(pdf|docx|txt)$/i.test(selected.name) || selected.size > 25 * 1024 * 1024 || !selected.size) {
      setError('Selecciona un PDF, DOCX o TXT de hasta 25 MB que tenga contenido.')
      return
    }
    const readId = ++currentRead.current
    setFile(selected)
    setError('')
    setSuggestion('')
    setReading(true)
    setForm(previous => ({ ...previous, title: previous.title || selected.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ') }))
    let contents = ''
    let unreadable = false
    try { contents = await extract(selected) } catch { unreadable = true }
    if (readId !== currentRead.current) return
    const category = classify(selected.name, contents)
    if (category) {
      setForm(previous => ({ ...previous, category }))
      setSuggestion('Categoría sugerida: ' + category + (contents.trim() ? '. Revisa la sugerencia antes de guardar.' : ' (según el nombre del archivo).'))
    } else {
      setSuggestion(unreadable || !contents.trim()
        ? 'El archivo no tiene texto legible para clasificarlo. Elige la categoría manualmente.'
        : 'La clasificación no es concluyente. Elige la categoría manualmente.')
    }
    setReading(false)
  }

  async function submit(event) {
    event.preventDefault()
    if (busy || reading) return
    if (!file) return setError('Adjunta el archivo del contrato.')
    if (!form.title.trim()) return setError('Escribe el título del contrato.')
    if (form.start && form.end && form.end < form.start) return setError('El vencimiento debe ser igual o posterior a la fecha de inicio.')
    setBusy(true)
    setError('')
    try {
      const id = form.id ?? crypto.randomUUID()
      await onSave({
        ...form, id, title: form.title.trim(), party: form.party.trim(), file,
        code: form.code ?? 'BSC-' + id.slice(0, 8).toUpperCase(), created: form.created ?? Date.now(),
      })
    } catch {
      setError('No se pudo guardar el contrato en este navegador. Comprueba el espacio disponible y vuelve a intentarlo.')
      setBusy(false)
    }
  }

  function download() {
    const url = URL.createObjectURL(exampleFile ?? file)
    const link = document.createElement('a')
    link.href = url
    link.download = (exampleFile ?? file).name
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function erase() {
    setBusy(true)
    try { await onDelete(contract.id) }
    catch { setError('No se pudo eliminar el contrato. Vuelve a intentarlo.'); setBusy(false) }
  }

  const example = contract?.id.startsWith('demo-')
  const exampleFile = example ? new File([
    'DOCUMENTO FICTICIO PARA DEMOSTRACIÓN ACADÉMICA\n\n',
    contract.title + '\n',
    'Categoría: ' + contract.category + '\n',
    'Contraparte ficticia: ' + contract.party + '\n\n',
    contract.notes + '\n',
  ], contract.code + '.txt', { type: 'text/plain;charset=utf-8' }) : null
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); if (!busy) onClose() }} aria-labelledby="editor-title">
    <header className="dialog-header">
      <div><h2 id="editor-title">{example ? 'Contrato de ejemplo' : contract ? 'Editar contrato' : 'Subir contrato'}</h2>
        <p>{contract?.code ?? 'Adjunta un documento y revisa su clasificación.'}</p></div>
      <button className="icon-button" aria-label="Cerrar" onClick={onClose} disabled={busy}><X size={21} /></button>
    </header>
    <form onSubmit={submit}>
      <div className="dialog-body">
        {example && <button type="button" className="button secondary" onClick={download}><ArrowDownToLine size={16} /> Descargar ejemplo ficticio</button>}
        {!example && <>
          <input ref={input} type="file" accept=".pdf,.docx,.txt" hidden onChange={event => { selectFile(event.target.files[0]); event.target.value = '' }} />
          <button type="button" className={'dropzone ' + (dragging ? 'dragging' : '')} disabled={busy}
            onClick={() => input.current.click()} onDragOver={event => { event.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); selectFile(event.dataTransfer.files[0]) }}>
            <UploadCloud size={26} /><strong>{file?.name ?? 'Arrastra o selecciona un archivo'}</strong>
            <small>{file ? 'Haz clic para reemplazarlo' : 'PDF, DOCX o TXT · Hasta 25 MB'}</small>
          </button>
          {file && <button type="button" className="text-button download" onClick={download}><ArrowDownToLine size={16} /> Descargar adjunto</button>}
          {(reading || suggestion) && <p className="suggestion" role="status"><Sparkles size={18} />{reading ? 'Analizando el documento…' : suggestion}</p>}
        </>}
        <fieldset disabled={busy || example}>
          <label>Título del contrato<input name="title" value={form.title} onChange={update} maxLength={200} required /></label>
          <div className="field-grid">
            <label>Categoría<select name="category" value={form.category} onChange={update} disabled={reading} required>
              <option value="">Seleccionar categoría</option>{categories.map(({ name }) => <option key={name}>{name}</option>)}
            </select></label>
            <label>Estado<select name="status" value={form.status} onChange={update}>{statuses.map(status => <option key={status}>{status}</option>)}</select></label>
          </div>
          <label>Contraparte<input name="party" value={form.party} onChange={update} maxLength={160} /></label>
          <div className="field-grid">
            <label>Fecha de inicio<input type="date" name="start" value={form.start} onChange={update} /></label>
            <label>Fecha de vencimiento<input type="date" name="end" min={form.start || undefined} value={form.end} onChange={update} /></label>
          </div>
          {!example && <label>Notas internas<textarea name="notes" value={form.notes} onChange={update} rows="3" maxLength={6000} /></label>}
        </fieldset>
        {error && <p className="error" role="alert">{error}</p>}
        {confirmDelete && <p className="error" role="alert">Se eliminará el contrato y su archivo del repositorio local.</p>}
      </div>
      <footer className="dialog-footer">
        {contract && !example && !confirmDelete && <button type="button" className="text-button danger" disabled={busy} onClick={() => setConfirmDelete(true)}>Eliminar</button>}
        <div className="dialog-actions">
          <button type="button" className="button secondary" disabled={busy} onClick={confirmDelete ? () => setConfirmDelete(false) : onClose}>{example ? 'Cerrar' : 'Cancelar'}</button>
          {confirmDelete ? <button type="button" className="button delete-button" disabled={busy} onClick={erase}>Confirmar eliminación</button>
            : !example && <button className="button primary" disabled={busy || reading} type="submit">Guardar contrato</button>}
        </div>
      </footer>
    </form>
  </dialog>
}

