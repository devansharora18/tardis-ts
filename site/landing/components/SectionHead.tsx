export function SectionHead(props: { index: string; title: string; note: string }) {
  return (
    <div className="sec-head">
      <span className="sec-index">{props.index}</span>
      <h2 className="sec-title">{props.title}</h2>
      <span className="sec-note">{props.note}</span>
    </div>
  )
}
