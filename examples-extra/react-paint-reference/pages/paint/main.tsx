import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createSurface, line, stamp, type Point } from '../../../../examples/paint/lib/engine'
import { encodePng } from '../../../../examples/paint/lib/png'
import { HEIGHT, WIDTH, type Tool } from '../../../../examples/paint/lib/spec'
import { BrushPanel } from '../../components/BrushPanel'
import { PaintCanvas } from '../../components/PaintCanvas'
import { PaintFrame } from '../../components/PaintFrame'
import { PaintToolbar } from '../../components/PaintToolbar'

const initialSurface = createSurface(WIDTH, HEIGHT)
const blankImage = encodePng(1, 1, createSurface(1, 1))

function useWindowViewport() {
  const [size, setSize] = useState(() => ({
    width: window.innerWidth || 800,
    height: window.innerHeight || 600,
  }))
  useEffect(() => {
    const resize = () =>
      setSize({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  return size
}

export function PaintPage() {
  const viewport = useWindowViewport()
  const scale = Math.max(
    0.1,
    Math.min((viewport.width - 266) / WIDTH, (viewport.height - 155) / HEIGHT)
  )
  const surface = useRef(initialSurface)
  const undo = useRef<Uint8Array[]>([])
  const redo = useRef<Uint8Array[]>([])
  const last = useRef<Point | null>(null)
  const drawing = useRef(false)
  const [image, setImage] = useState(blankImage)
  const [color, setColor] = useState('#201f1e')
  const [size, setSize] = useState(4)
  const [tool, setTool] = useState<Tool>('brush')
  const [status, setStatus] = useState('Ready')
  const [, setHistoryVersion] = useState(0)

  const refresh = () => setImage(encodePng(WIDTH, HEIGHT, surface.current))

  const snapshot = () => {
    undo.current.push(surface.current.slice())
    if (undo.current.length > 20) undo.current.shift()
    redo.current.length = 0
    setHistoryVersion((value) => value + 1)
  }

  const paintColor = tool === 'eraser' ? '#ffffff' : color

  const point = (event: ReactPointerEvent<HTMLImageElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: Math.min(WIDTH, Math.max(0, (event.clientX - rect.left) / scale)),
      y: Math.min(HEIGHT, Math.max(0, (event.clientY - rect.top) / scale)),
    }
  }

  const onDown = (event: ReactPointerEvent<HTMLImageElement>) => {
    snapshot()
    const at = point(event)
    last.current = at
    drawing.current = true
    stamp(surface.current, WIDTH, HEIGHT, at, size / 2, paintColor)
    refresh()
    setStatus(tool === 'eraser' ? 'Erasing' : 'Drawing')
  }

  const onMove = (event: ReactPointerEvent<HTMLImageElement>) => {
    if (!drawing.current) return
    const at = point(event)
    if (last.current) {
      line(surface.current, WIDTH, HEIGHT, last.current, at, size / 2, paintColor)
    } else {
      stamp(surface.current, WIDTH, HEIGHT, at, size / 2, paintColor)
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

  const undoStroke = () => {
    const previous = undo.current.pop()
    if (!previous) {
      setStatus('Nothing to undo')
      return
    }
    redo.current.push(surface.current.slice())
    surface.current = previous
    setHistoryVersion((value) => value + 1)
    refresh()
    setStatus('Undone')
  }

  const redoStroke = () => {
    const next = redo.current.pop()
    if (!next) {
      setStatus('Nothing to redo')
      return
    }
    undo.current.push(surface.current.slice())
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
      anchor.href = image
      anchor.download = 'tardis-paint.png'
      anchor.click()
      downloaded = true
    }
    void navigator.clipboard?.writeText(image).catch(() => undefined)
    setStatus(downloaded ? 'PNG downloaded' : 'PNG copied to clipboard')
  }

  const history = `${undo.current.length} undo · ${redo.current.length} redo`

  return (
    <PaintFrame
      width={viewport.width}
      height={viewport.height}
      status={status}
      canvasSize={`${WIDTH} × ${HEIGHT}`}
      toolInfo={`${tool === 'eraser' ? 'Eraser' : 'Brush'} · ${size} px`}
      toolbar={
        <PaintToolbar
          tool={tool}
          onTool={setTool}
          onUndo={undoStroke}
          onRedo={redoStroke}
          onClear={clear}
          onSave={save}
        />
      }
    >
      <PaintCanvas image={image} scale={scale} onDown={onDown} onMove={onMove} onUp={onUp} />
      <BrushPanel
        color={color}
        size={size}
        tool={tool}
        history={history}
        onColor={(value) => {
          setColor(value)
          setTool('brush')
        }}
        onSize={setSize}
      />
    </PaintFrame>
  )
}
