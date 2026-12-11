import React, { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, Sparkles, UploadCloud, X } from 'lucide-react'
import { categories, statuses, classify, extract } from './contracts.js'


const sampleTerms = {
  Jugadores: [
    'CONTRATO DE VINCULACIÓN DEPORTIVA PROFESIONAL',
    'Objeto. El club incorpora al jugador al plantel profesional para participar en entrenamientos, concentraciones, encuentros oficiales y amistosos autorizados, conforme al plan deportivo y a las condiciones de este contrato.',
    'Vigencia. La vinculación se extiende desde la fecha inicial hasta la fecha final indicada en este documento. Cualquier renovación deberá formalizarse por escrito y respetar las reglas deportivas y laborales aplicables.',
    'Remuneración. Para este supuesto académico se acuerda una remuneración bruta mensual de USD 3.000, pagadera por transferencia al cierre de cada mes. Los beneficios, aportes y retenciones que correspondan se reconocerán conforme al régimen aplicable. No se incluyen premios adicionales salvo acuerdo escrito.',
    'Obligaciones del club. Facilitar instalaciones, medios de entrenamiento, indumentaria y atención médica deportiva; pagar oportunamente la remuneración y realizar los registros y trámites deportivos que correspondan.',
    'Obligaciones del jugador. Participar en actividades programadas, observar instrucciones deportivas legítimas, cuidar el material entregado y comunicar lesiones o impedimentos. Las obligaciones de conducta respetarán sus derechos y su vida privada.',
    'Imagen y salud. La utilización comercial de la imagen individual requerirá autorización específica. La información médica se tratará de manera reservada y únicamente para fines legítimos relacionados con la vinculación.',
    'Terminación. La relación podrá concluir por vencimiento, acuerdo escrito o las causas admitidas por la normativa aplicable, respetando los procedimientos, derechos e indemnizaciones que correspondan. No se pactan sanciones automáticas ni renuncias a derechos.'
  ],
  Auspicios: [
    'CONTRATO DE AUSPICIO Y PUBLICIDAD DEPORTIVA',
    'Objeto. El patrocinador contrata espacios de exposición de su marca en el estadio durante seis jornadas deportivas organizadas por el club, sujeto a la disponibilidad de espacios y a las autorizaciones correspondientes.',
    'Vigencia. El contrato comprende el período indicado en la carátula. Las partes acordarán por escrito el calendario de las seis jornadas. En caso de reprogramación, se coordinará una fecha alternativa dentro del período contractual o una extensión escrita.',
    'Contraprestación. El valor ficticio total del auspicio es USD 18.000, más los tributos que correspondan. El patrocinador pagará USD 9.000 dentro de los diez días siguientes a la firma y USD 9.000 dentro de los diez días siguientes a la tercera jornada, contra la documentación de cobro correspondiente.',
    'Prestaciones del club. Exhibir la marca en un espacio publicitario perimetral durante cada jornada convenida; coordinar previamente el diseño y entregar evidencia fotográfica de la exposición dentro de cinco días hábiles posteriores a cada evento.',
    'Obligaciones del patrocinador. Entregar los artes y autorizaciones de uso de marca con al menos cinco días hábiles de anticipación; garantizar que los materiales sean lícitos y pagar las sumas en los plazos acordados.',
    'Propiedad intelectual y exclusividad. Cada parte conserva sus signos distintivos. El uso autorizado se limita a la ejecución del contrato y no supone cesión de derechos, licencia general ni exclusividad comercial. Cualquier campaña adicional exigirá acuerdo escrito.',
    'Incumplimiento y contingencias. Ante un incumplimiento subsanable, la parte afectada notificará por escrito y concederá diez días hábiles para corregirlo. Si una jornada no puede realizarse por causa no imputable a las partes, se procurará reprogramar la prestación; de no ser posible, se conciliará el valor proporcional de lo no ejecutado.'
  ],
  Administrativos: [
    'CONTRATO DE TRABAJO PARA PERSONAL ADMINISTRATIVO',
    'Objeto. La trabajadora realizará funciones de coordinación administrativa de partidos, registro operativo, elaboración de reportes y comunicación con las áreas responsables de la logística.',
    'Modalidad y jornada. Para este ejemplo se contempla una relación laboral ordinaria de duración indefinida, con jornada de cuarenta horas semanales organizada de común acuerdo y conforme a los descansos y límites legales. Las fechas de la ficha corresponden al seguimiento interno, no a una causa automática de terminación.',
    'Remuneración. El empleador pagará una remuneración bruta mensual ficticia de USD 1.200 por transferencia al cierre de cada mes, además de los beneficios laborales y aportes que resulten obligatorios.',
    'Obligaciones del empleador. Proporcionar los recursos necesarios, garantizar condiciones adecuadas de seguridad y salud, efectuar los registros y afiliaciones exigibles, y respetar la dignidad, privacidad y derechos de la trabajadora.',
    'Obligaciones de la trabajadora. Cumplir las funciones convenidas con diligencia, registrar novedades operativas, utilizar adecuadamente los recursos y observar las instrucciones legítimas vinculadas con el puesto.',
    'Confidencialidad y datos. Los documentos internos y datos personales deberán tratarse únicamente para las funciones asignadas. Esta obligación no limita las comunicaciones lícitas con autoridades ni el ejercicio de derechos laborales.',
    'Terminación. La relación se sujetará a las causas y procedimientos previstos por la normativa laboral aplicable. Se reconocerán las liquidaciones, beneficios y demás derechos que correspondan.'
  ],
  Créditos: [
    'CONTRATO DE CRÉDITO PARA EQUIPAMIENTO',
    'Objeto. La entidad acreedora ficticia concede al club un financiamiento por USD 60.000 destinado exclusivamente a la adquisición de equipamiento deportivo.',
    'Desembolso. La suma se entregará por transferencia dentro de cinco días hábiles posteriores a la suscripción y a la entrega de la documentación acordada. El comprobante de transferencia formará parte del expediente contractual.',
    'Plazo y amortización. El capital se amortizará en doce cuotas mensuales de USD 5.000 a partir de un mes después del desembolso. Las fechas exactas se identificarán en un cronograma firmado por ambas partes.',
    'Intereses y costos. Para este supuesto académico el crédito no devenga intereses ordinarios ni comisiones. Cualquier modificación requerirá acuerdo escrito y deberá respetar las condiciones y límites normativos aplicables.',
    'Obligaciones. La acreedora entregará los fondos y emitirá comprobantes de pago. El club aplicará los fondos al destino pactado, conservará sus soportes y pagará el capital en las fechas convenidas.',
    'Pago anticipado y garantías. El club podrá efectuar abonos anticipados al capital sin penalidad en este ejemplo. No se constituye hipoteca, prenda ni garantía personal mediante este documento.',
    'Incumplimiento. La acreedora notificará cualquier cuota vencida y concederá diez días hábiles para su regularización antes de ejercer las acciones contractuales y legales procedentes. No se establecen cargos moratorios automáticos.'
  ],
  Licencias: [
    'CONTRATO DE LICENCIA DE USO DE MARCA',
    'Objeto. El club concede al licenciatario una autorización limitada y no exclusiva para reproducir el signo distintivo descrito en el anexo de diseño sobre una colección ficticia de cien prendas.',
    'Alcance y territorio. La autorización se limita a la fabricación y comercialización de las prendas convenidas en Ecuador durante la vigencia indicada. No comprende sublicencias, cesión, otros productos ni registro de signos semejantes.',
    'Contraprestación. El licenciatario pagará una suma ficticia fija de USD 4.000 dentro de diez días hábiles posteriores a la firma, más los tributos aplicables.',
    'Control de calidad. Antes de producir las prendas, el licenciatario remitirá muestras y diseños para aprobación escrita del club. Los cambios posteriores exigirán nueva aprobación.',
    'Titularidad. Los derechos sobre los signos distintivos permanecen con su titular. La licencia no transmite propiedad intelectual ni permite presentar al licenciatario como representante del club.',
    'Control y rendición. El licenciatario conservará registros de producción y comercialización y entregará un reporte al concluir el período. Cualquier inspección se coordinará con aviso razonable.',
    'Terminación. Al finalizar la licencia cesarán la fabricación y el uso publicitario autorizado. Las partes acordarán por escrito el tratamiento del inventario remanente, sin perjuicio de las acciones procedentes por usos no autorizados.'
  ],
  'Acuerdos de pago': [
    'CONVENIO DE RECONOCIMIENTO DE OBLIGACIÓN Y PAGO',
    'Antecedentes. En este supuesto académico, el club mantiene una obligación pendiente a favor de la acreedora ficticia derivada de prestaciones previamente recibidas, cuyos soportes deberán integrar el expediente.',
    'Reconocimiento. Las partes acuerdan para el ejemplo un saldo de capital de USD 15.000. No se reconocen rubros adicionales ni obligaciones de terceros por medio de este convenio.',
    'Plan de pagos. El club abonará tres cuotas iguales de USD 5.000. La primera vencerá treinta días después de la fecha inicial; la segunda, sesenta días después; y la tercera, noventa días después. Los pagos se realizarán mediante transferencia a la cuenta comunicada por escrito por la acreedora.',
    'Imputación y constancias. Cada abono se imputará al capital reconocido y la acreedora remitirá una constancia de recepción. Una vez cancelado el saldo emitirá una certificación de pago total.',
    'Incumplimiento. Si una cuota no es pagada a su vencimiento, la acreedora notificará al club y concederá diez días hábiles para regularizarla. De persistir el incumplimiento podrá ejercer los derechos que correspondan.',
    'Alcance. Este acuerdo no contiene una renuncia general de derechos, ni incorpora garantías nuevas. Las partes deberán especificar por escrito si pretenden modificar o extinguir otras obligaciones preexistentes.',
    'Terminación. El convenio concluirá con el pago íntegro del saldo o mediante acuerdo escrito, sin perjuicio de las obligaciones pendientes y de las constancias que deban expedirse.'
  ],
  Proveedores: [
    'CONTRATO DE SUMINISTRO DE MATERIAL DEPORTIVO',
    'Objeto. El proveedor se obliga a entregar al club cien balones de entrenamiento y cincuenta conos de señalización, nuevos y conformes a las especificaciones aprobadas por las partes.',
    'Precio y pago. El precio ficticio total asciende a USD 8.000, más los tributos que correspondan. Se pagará USD 4.000 contra recepción conforme de cada uno de los dos lotes y presentación de los documentos de cobro.',
    'Entregas. El primer lote incluirá cincuenta balones y veinticinco conos; el segundo, las cantidades restantes. Las fechas y el lugar exacto de entrega se acordarán en una orden escrita dentro del período indicado en la carátula.',
    'Recepción y calidad. El club verificará cantidades, estado y especificaciones dentro de cinco días hábiles desde cada entrega. Las discrepancias se documentarán en un acta de recepción.',
    'Garantía. El proveedor reemplazará, sin costo para el club, los artículos entregados con defectos de fabricación o que no correspondan a las especificaciones acordadas, dentro de diez días hábiles de la notificación, sin perjuicio de los derechos aplicables.',
    'Obligaciones. El proveedor asumirá el transporte hasta el lugar convenido y entregará los soportes correspondientes. El club facilitará la recepción y pagará las entregas conformes en los términos pactados.',
    'Incumplimiento y terminación. Ante incumplimiento subsanable, se notificará por escrito y se concederán diez días hábiles para corregirlo. La parte afectada podrá ejercer los derechos legales y contractuales procedentes si no se subsana.'
  ],
}

function exampleParagraphs(contract) {
  const terms = sampleTerms[contract.category]
  if (!terms) throw new Error('Categoría de ejemplo desconocida')
  const [heading, ...clauses] = terms
  const party = contract.party
  return [
    {text:'DOCUMENTO FICTICIO · DEMOSTRACIÓN ACADÉMICA', bold:true, center:true, size:20},
    {text:heading, bold:true, center:true, size:30},
    {text:'Referencia: '+contract.code+' | '+contract.title, center:true, size:20},
    {text:'Este modelo no corresponde a una operación real de Barcelona Sporting Club. Todos los nombres de contrapartes, montos y condiciones son ilustrativos. No es un documento firmado ni listo para uso contractual.', italic:true},
    {text:'1. COMPARECIENTES', bold:true},
    {text:'En Guayaquil, Ecuador, a '+contract.start+', comparecen, exclusivamente para este ejercicio ficticio, Barcelona Sporting Club (el club), por intermedio de un representante simulado sin identificación real, y '+party+' (la contraparte ficticia). Las partes convienen las siguientes condiciones de demostración.'},
    {text:'Datos de referencia: inicio '+contract.start+'; '+(contract.end ? 'fecha de seguimiento o vencimiento en el sistema '+contract.end : 'sin fecha de vencimiento registrada')+'.'},
    ...clauses.flatMap((clause,index)=>{
      const pos=clause.indexOf('. ')
      return [{text:(index+2)+'. '+clause.slice(0,pos).toUpperCase(),bold:true},{text:clause.slice(pos+2)}]
    }),
    {text:(clauses.length+2)+'. NOTIFICACIONES Y CONTROVERSIAS',bold:true},
    {text:'Las comunicaciones se realizarán por los medios que las partes acuerden por escrito. Toda diferencia se intentará resolver mediante diálogo directo, sin afectar el acceso a las autoridades competentes ni los procedimientos obligatorios aplicables.'},
    {text:(clauses.length+3)+'. ACEPTACIÓN',bold:true},
    {text:'Las partes dejarían constancia de su aceptación mediante firma y anexos debidamente identificados. En este ejemplar académico no se incorpora firma, sello ni identificación auténtica. Antes de adaptar el modelo a una operación real deberán verificarse la capacidad de los comparecientes, los datos, las condiciones y la normativa vigente.'},
    {text:'ESPACIOS DE FIRMA — NO SUSCRITO',bold:true,center:true},
    {text:'____________________________',center:true},
    {text:'Representante del club (simulado)',center:true},
    {text:'____________________________',center:true},
    {text:party+' (contraparte ficticia)',center:true}
  ]
}

const xmlText = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
async function makeExampleWord(contract) {
  const {zipSync,strToU8} = await import('fflate')
  const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const paragraphs = exampleParagraphs(contract).map(({text,bold,italic,center,size=22}) =>
    '<w:p><w:pPr>'+ (bold && !center ? '<w:keepNext/>' : '') +'<w:spacing w:after="140" w:line="276" w:lineRule="auto"/><w:jc w:val="'+(center?'center':'both')+'"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>'+(bold?'<w:b/>':'')+(italic?'<w:i/>':'')+'<w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+xmlText(text)+'</w:t></w:r></w:p>'
  ).join('')
  const archive=zipSync({
    '[Content_Types].xml':strToU8(declaration+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels':strToU8(declaration+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml':strToU8(declaration+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+paragraphs+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>')
  })
  return new File([archive],contract.code+' - '+sampleTerms[contract.category][0]+'.docx',{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
}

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

  async function download() {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const downloadable = example ? await makeExampleWord(contract) : file
      if (!downloadable) throw new Error('Archivo no disponible')
      const url = URL.createObjectURL(downloadable)
      const link = document.createElement('a')
      link.href = url
      link.download = downloadable.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch {
      setError('No se pudo descargar el documento. Inténtalo nuevamente.')
    } finally { setBusy(false) }
  }

  async function erase() {
    setBusy(true)
    try { await onDelete(contract.id) }
    catch { setError('No se pudo eliminar el contrato. Vuelve a intentarlo.'); setBusy(false) }
  }

  const example = contract?.id.startsWith('demo-')
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); if (!busy) onClose() }} aria-labelledby="editor-title">
    <header className="dialog-header">
      <div><h2 id="editor-title">{example ? 'Contrato de ejemplo' : contract ? 'Editar contrato' : 'Subir contrato'}</h2>
        <p>{contract?.code ?? 'Adjunta un documento y revisa su clasificación.'}</p></div>
      <button className="icon-button" aria-label="Cerrar" onClick={onClose} disabled={busy}><X size={21} /></button>
    </header>
    <form onSubmit={submit}>
      <div className="dialog-body">
        {example && <button type="button" className="button secondary" onClick={download} disabled={busy}><ArrowDownToLine size={16} /> {busy ? "Generando Word…" : "Descargar contrato de ejemplo (.docx)"}</button>}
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

