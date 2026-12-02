import type { PcbFabricationNoteRect } from "circuit-json"
import type { Matrix } from "transformation-matrix"
import type { PcbColorMap, CanvasContext } from "../types"
import { drawRect } from "../shapes/rect"

export interface DrawPcbFabricationNoteRectParams {
  ctx: CanvasContext
  rect: PcbFabricationNoteRect
  realToCanvasMat: Matrix
  colorMap: PcbColorMap
}

const DEFAULT_STROKE_WIDTH = 0.1

export function drawPcbFabricationNoteRect(
  params: DrawPcbFabricationNoteRectParams,
): void {
  const { ctx, rect, realToCanvasMat, colorMap } = params

  const defaultColor = colorMap.fabricationNote
  const color = rect.color ?? defaultColor

  const isFilled = rect.is_filled ?? false
  const hasStroke = rect.has_stroke ?? true
  const isStrokeDashed = rect.is_stroke_dashed ?? false
  const ccwRotationDegrees =
    (rect as { ccw_rotation?: number }).ccw_rotation ?? 0

  drawRect({
    ctx,
    center: rect.center,
    width: rect.width,
    height: rect.height,
    fill: isFilled ? color : undefined,
    stroke: hasStroke ? color : undefined,
    strokeWidth: hasStroke
      ? (rect.stroke_width ?? DEFAULT_STROKE_WIDTH)
      : undefined,
    borderRadius: rect.corner_radius,
    ccwRotationDegrees,
    realToCanvasMat,
    isStrokeDashed,
  })
}
