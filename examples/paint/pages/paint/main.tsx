import {
  useRef,
  useState,
  writeClipboard,
  type SceneEvent,
} from '@devansharora18/tardis-ts/scene'
import { createSurface, line, stamp, type Point } from '../../lib/engine'
import { encodePng } from '../../lib/png'
import { HEIGHT, SCALE, WIDTH, type Tool } from '../../lib/spec'
import { term } from '../../lib/theme'
import { TermFrame } from '../../../shared/terminal'
import { BrushPanel } from '../../components/BrushPanel'
import { PaintCanvas } from '../../components/PaintCanvas'
import { PaintToolbar } from '../../components/PaintToolbar'

const initialSurface = createSurface(WIDTH, HEIGHT)

export function PaintPage() {
  const surface = useRef(initialSurface)
  const undoStack = useRef<Uint8Array[]>([])
  const redoStack = useRef<Uint8Array[]>([])
  const last = useRef<Point | null>(null)
  const drawing = useRef(false)
  const [image, setImage] = useState(encodePng(WIDTH, HEIGHT, initialSurface))
  const [color, setColor] = useState('#201f1e')
  const [size, setSize] = useState(4)
  const [tool, setTool] = useState<Tool>('brush')
  const [status, setStatus] = useState('Ready')
  const [historyVersion, setHistoryVersion] = useState(0)

  const refresh = () => setImage(encodePng(WIDTH, HEIGHT, surface.current))

  const snapshot = () => {
    undoStack.current.push(surface.current.slice())
    if (undoStack.current.length > 20) undoStack.current.shift()
    redoStack.current.length = 0
    setHistoryVersion((value) => value + 1)
  }

  const paintColor = () => (tool() === 'eraser' ? '#ffffff' : color())

  const point = (event: SceneEvent): Point => ({
    x: Math.min(WIDTH, Math.max(0, (event.localX ?? event.x ?? 0) / SCALE)),
    y: Math.min(HEIGHT, Math.max(0, (event.localY ?? event.y ?? 0) / SCALE)),
  })

  const onDown = (event: SceneEvent) => {
    snapshot()
    const at = point(event)
    last.current = at
    drawing.current = true
    stamp(surface.current, WIDTH, HEIGHT, at, size() / 2, paintColor())
    refresh()
    setStatus(tool() === 'eraser' ? 'Erasing' : 'Drawing')
  }

  const onMove = (event: SceneEvent) => {
    if (!drawing.current) return
    const at = point(event)
    if (last.current) {
      line(surface.current, WIDTH, HEIGHT, last.current, at, size() / 2, paintColor())
    } else {
      stamp(surface.current, WIDTH, HEIGHT, at, size() / 2, paintColor())
    }
    last.current = at
    refresh()
  }

  const onUp = () => {
    if (!drawing.current) return
    drawing.current = false
    last.current = null
    setStatus('Stroke saved')
  }

  const undo = () => {
    const previous = undoStack.current.pop()
    if (!previous) {
      setStatus('Nothing to undo')
      return
    }
    redoStack.current.push(surface.current.slice())
    surface.current = previous
    setHistoryVersion((value) => value + 1)
    refresh()
    setStatus('Undone')
  }

  const redo = () => {
    const next = redoStack.current.pop()
    if (!next) {
      setStatus('Nothing to redo')
      return
    }
    undoStack.current.push(surface.current.slice())
    surface.current = next
    setHistoryVersion((value) => value + 1)
    refresh()
    setStatus('Redone')
  }

  const clear = () => {
    snapshot()
    surface.current = createSurface(WIDTH, HEIGHT)
    refresh()
    setStatus('Canvas cleared')
  }

  const save = () => {
    let downloaded = false
    if (typeof document !== 'undefined') {
      const anchor = document.createElement('a')
      anchor.href = image()
      anchor.download = 'tardis-paint.png'
      anchor.click()
      downloaded = true
    }
    writeClipboard(image())
    setStatus(downloaded ? 'PNG downloaded' : 'PNG copied to clipboard')
  }

  const history = () => {
    historyVersion()
    return `${undoStack.current.length} undo · ${redoStack.current.length} redo`
  }

  return (
    <TermFrame
      id="app-root"
      title="tardis://paint"
      meta="examples/paint"
      toolbarId="paint-toolbar"
      toolbar={[
        <PaintToolbar
          tool={tool}
          onTool={(value) => setTool(value)}
          onUndo={undo}
          onRedo={redo}
          onClear={clear}
          onSave={save}
        />,
      ]}
      footer={[
        <span key="status" id="status-text" style={{ color: term.ink, fontSize: 10.5 }}>
          {status}
        </span>,
        <div key="grow1" style={{ flexGrow: 1 }} />,
        <span key="size" id="canvas-size">
          {WIDTH} × {HEIGHT}
        </span>,
        <div key="grow2" style={{ flexGrow: 1 }} />,
        <span key="tool" id="tool-info">
          {tool() === 'eraser' ? 'Eraser' : 'Brush'} · {size()} px
        </span>,
      ]}
    >
      <PaintCanvas image={image} onDown={onDown} onMove={onMove} onUp={onUp} />
      <BrushPanel
        color={color}
        size={size}
        tool={tool}
        history={history}
        onColor={(value) => {
          setColor(value)
          setTool('brush')
        }}
        onSize={(value) => setSize(value)}
      />
    </TermFrame>
  )
}
