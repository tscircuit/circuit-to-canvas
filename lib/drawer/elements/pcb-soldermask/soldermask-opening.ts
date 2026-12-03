import type { PcbSoldermaskOpening } from "circuit-json"
import type { Matrix } from "transformation-matrix"
import { applyToPoint } from "transformation-matrix"
import type { CanvasContext } from "../../types"
import { drawPolygonPath } from "../helper-functions/draw-polygon"
import { drawRoundedRectPath } from "../helper-functions/draw-rounded-rect"

/**
 * Standalone solder-mask openings are authored independently of pads and vias:
 * they remove mask material where they are drawn and add none. Subtract the
 * opening shape from the soldermask layer, the same way pad openings are cut.
 */
export function processSoldermaskOpeningSoldermask(params: {
  ctx: CanvasContext
  opening: PcbSoldermaskOpening
  realToCanvasMat: Matrix
  layer: "top" | "bottom"
}): void {
  const { ctx, opening, realToCanvasMat, layer } = params
  if (opening.layer !== layer) return

  const scale = Math.abs(realToCanvasMat.a)

  ctx.save()
  ctx.globalCompositeOperation = "destination-out"
  ctx.beginPath()

  if (opening.shape === "circle") {
    const [cx, cy] = applyToPoint(realToCanvasMat, [opening.x, opening.y])
    ctx.arc(cx, cy, opening.radius * scale, 0, Math.PI * 2)
  } else if (opening.shape === "rect" || opening.shape === "rotated_rect") {
    const [cx, cy] = applyToPoint(realToCanvasMat, [opening.x, opening.y])
    drawRoundedRectPath({
      ctx,
      cx,
      cy,
      width: opening.width * scale,
      height: opening.height * scale,
      radius: 0,
      ccwRotationDegrees:
        opening.shape === "rotated_rect" ? (opening.ccw_rotation ?? 0) : 0,
    })
  } else {
    const points = (opening.points ?? []).map((point) => {
      const [x, y] = applyToPoint(realToCanvasMat, [point.x, point.y])
      return { x, y }
    })
    if (points.length < 3) {
      ctx.restore()
      return
    }
    drawPolygonPath({ ctx, points })
  }

  ctx.fill()
  ctx.restore()
}
