export const WIDTH = 760
export const HEIGHT = 500
export const STAGE_W = 536
export const STAGE_H = 447
export const SCALE = Math.min((STAGE_W - 2) / WIDTH, (STAGE_H - 2) / HEIGHT)
export const VIEW_W = Math.round(WIDTH * SCALE)
export const VIEW_H = Math.round(HEIGHT * SCALE)

export type Tool = 'brush' | 'eraser'

export const COLORS = [
  '#201f1e',
  '#f85149',
  '#107c41',
  '#185abd',
  '#d29922',
  '#7030a0',
  '#0f7b8a',
  '#8a8886',
  '#ffffff',
]

export const SIZES = [2, 4, 8, 14, 22]

export const PREVIEW_W = 190
export const PREVIEW_H = 125
export const PREVIEW_SCALE = PREVIEW_W / WIDTH
