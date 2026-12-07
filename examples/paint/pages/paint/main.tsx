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
const WEB = typeof document !== 'undefined'
const PREVIEW_W = WEB ? 380 : 190
const PREVIEW_H = WEB ? 250 : 125
const PREVIEW_SCALE = PREVIEW_W / WIDTH
const PREVIEW_STRIDE = WIDTH / PREVIEW_W

export function PaintPage() {
  const surface = useRef(initialSurface)
  const preview = useRef(createSurface(PREVIEW_W, PREVIEW_H))
  const lastPreview = useRef(0)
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

  const refreshFull = () => setImage(encodePng(WIDTH, HEIGHT, surface.current))
  const refreshPreview = () =>
    setImage(encodePng(PREVIEW_W, PREVIEW_H, preview.current))
  const maybePreview = () => {
    const now = Date.now()
    if (now - lastPreview.current < (WEB ? 50 : 200)) return
    lastPreview.current = now
    refreshPreview()
  }

  const syncPreview = () => {
    const src = surface.current
    const dst = preview.current
    for (let y = 0; y < PREVIEW_H; y += 1) {
      for (let x = 0; x < PREVIEW_W; x += 1) {
        const from = ((y * PREVIEW_STRIDE) * WIDTH + x * PREVIEW_STRIDE) * 4
        const to = (y * PREVIEW_W + x) * 4
        dst[to] = src[from]!
        dst[to + 1] = src[from + 1]!
        dst[to + 2] = src[from + 2]!
        dst[to + 3] = src[from + 3]!
      }
    }
  }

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
    const radius = size() / 2
    last.current = at
    drawing.current = true
    stamp(surface.current, WIDTH, HEIGHT, at, radius, paintColor())
    syncPreview()
    stamp(
      preview.current,
      PREVIEW_W,
      PREVIEW_H,
      { x: at.x * PREVIEW_SCALE, y: at.y * PREVIEW_SCALE },
      Math.max(radius * PREVIEW_SCALE, 1),
      paintColor()
    )
    refreshPreview()
    lastPreview.current = Date.now()
    setStatus(tool() === 'eraser' ? 'Erasing' : 'Drawing')
  }

  const onMove = (event: SceneEvent) => {
    if (!drawing.current) return
    const at = point(event)
    const radius = size() / 2
    if (last.current) {
      line(surface.current, WIDTH, HEIGHT, last.current, at, radius, paintColor())
    } else {
      stamp(surface.current, WIDTH, HEIGHT, at, radius, paintColor())
    }
    const from = last.current ?? at
    line(
      preview.current,
      PREVIEW_W,
      PREVIEW_H,
      { x: from.x * PREVIEW_SCALE, y: from.y * PREVIEW_SCALE },
      { x: at.x * PREVIEW_SCALE, y: at.y * PREVIEW_SCALE },
      Math.max(radius * PREVIEW_SCALE, 1),
      paintColor()
    )
    maybePreview()
    last.current = at
  }

  const onUp = () => {
    if (!drawing.current) return
    drawing.current = false
    last.current = null
    refreshFull()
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
    refreshFull()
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
    refreshFull()
    setStatus('Redone')
  }

  const clear = () => {
    snapshot()
    surface.current = createSurface(WIDTH, HEIGHT)
    refreshFull()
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
