export function SectionHead(props: { index: string; title: string; note: string }) {
  return (
    <div className="section-head">
      <span className="section-index">{props.index}</span>
      <h2 className="section-title">{props.title}</h2>
      <span className="section-note">{props.note}</span>
    </div>
  )
}
