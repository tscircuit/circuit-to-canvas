import type { PcbSolderPaste } from "circuit-json"
import type { Matrix } from "transformation-matrix"
import { applyToPoint } from "transformation-matrix"
import { drawCircle } from "../shapes/circle"
import { drawOval } from "../shapes/oval"
import { drawPill } from "../shapes/pill"
import { drawRect } from "../shapes/rect"
import type { CanvasContext } from "../types"
import { drawPolygonPath } from "./helper-functions/draw-polygon"

const SOLDER_PASTE_COLOR = "rgb(105, 105, 105)"

function toCanvasPoints(
  points: Array<{ x: number; y: number }>,
  realToCanvasMat: Matrix,
): Array<{ x: number; y: number }> {
  return points.map((point) => {
    const [x, y] = applyToPoint(realToCanvasMat, [point.x, point.y])
    return { x, y }
  })
}

export interface DrawPcbSolderPasteParams {
  ctx: CanvasContext
  solderPaste: PcbSolderPaste
  realToCanvasMat: Matrix
}

export function drawPcbSolderPaste(params: DrawPcbSolderPasteParams): void {
  const { ctx, solderPaste, realToCanvasMat } = params
  // Polygon apertures carry board-world points instead of a center, so they are
  // handled before the center-based shapes.
  if (solderPaste.shape === "polygon") {
    const outerPoints = toCanvasPoints(solderPaste.points ?? [], realToCanvasMat)
    if (outerPoints.length < 3) return
    const holeRings = (solderPaste.holes ?? [])
      .map((hole) => toCanvasPoints(hole, realToCanvasMat))
      .filter((hole) => hole.length >= 3)

    ctx.save()
    ctx.beginPath()
    drawPolygonPath({ ctx, points: outerPoints })
    for (const hole of holeRings) {
      drawPolygonPath({ ctx, points: hole })
    }
    ctx.fillStyle = SOLDER_PASTE_COLOR
    // Inner contours remove paste, so the rings are filled as one even-odd region.
    ctx.fill("evenodd")
    ctx.restore()
    return
  }

  const center = { x: solderPaste.x, y: solderPaste.y }

  if (solderPaste.shape === "rect") {
    drawRect({
      ctx,
      center,
      width: solderPaste.width,
      height: solderPaste.height,
      fill: SOLDER_PASTE_COLOR,
      realToCanvasMat,
      borderRadius: solderPaste.corner_radius,
    })
    return
  }

  if (solderPaste.shape === "rotated_rect") {
    drawRect({
      ctx,
      center,
      width: solderPaste.width,
      height: solderPaste.height,
      fill: SOLDER_PASTE_COLOR,
      realToCanvasMat,
      ccwRotationDegrees: solderPaste.ccw_rotation,
      borderRadius: solderPaste.corner_radius,
    })
    return
  }

  if (solderPaste.shape === "pill") {
    drawPill({
      ctx,
      center,
      width: solderPaste.width,
      height: solderPaste.height,
      fill: SOLDER_PASTE_COLOR,
      realToCanvasMat,
    })
    return
  }

  if (solderPaste.shape === "rotated_pill") {
    drawPill({
      ctx,
      center,
      width: solderPaste.width,
      height: solderPaste.height,
      fill: SOLDER_PASTE_COLOR,
      realToCanvasMat,
      rotation: solderPaste.ccw_rotation ?? 0,
    })
    return
  }

  if (solderPaste.shape === "oval") {
    drawOval({
      ctx,
      center,
      radius_x: solderPaste.width / 2,
      radius_y: solderPaste.height / 2,
      fill: SOLDER_PASTE_COLOR,
      realToCanvasMat,
    })
    return
  }

  if (solderPaste.shape === "circle") {
    drawCircle({
      ctx,
      center,
      radius: solderPaste.radius,
      fill: SOLDER_PASTE_COLOR,
      realToCanvasMat,
    })
  }
}
