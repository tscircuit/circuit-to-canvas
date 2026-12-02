import type { PcbCutout } from "circuit-json"
import type { Matrix } from "transformation-matrix"
import { applyToPoint } from "transformation-matrix"
import type { PcbColorMap, CanvasContext } from "../types"
import { drawRect } from "../shapes/rect"
import { drawCircle } from "../shapes/circle"
import { drawPolygon } from "../shapes/polygon"

export interface DrawPcbCutoutParams {
  ctx: CanvasContext
  cutout: PcbCutout
  realToCanvasMat: Matrix
  colorMap: PcbColorMap
}

export function drawPcbCutout(params: DrawPcbCutoutParams): void {
  const { ctx, cutout, realToCanvasMat, colorMap } = params

  if (cutout.shape === "rect") {
    drawRect({
      ctx,
      center: cutout.center,
      width: cutout.width,
      height: cutout.height,
      fill: colorMap.drill,
      realToCanvasMat,
      ccwRotationDegrees: cutout.rotation ?? 0,
      borderRadius: cutout.corner_radius ?? 0,
    })
    return
  }

  if (cutout.shape === "circle") {
    drawCircle({
      ctx,
      center: cutout.center,
      radius: cutout.radius,
      fill: colorMap.drill,
      realToCanvasMat,
    })
    return
  }

  // Path cutouts are routed slots: a stroked polyline whose width is slot_width.
  if (cutout.shape === "path") {
    const route = (cutout.route ?? []).map((point) => {
      const [x, y] = applyToPoint(realToCanvasMat, [point.x, point.y])
      return { x, y }
    })
    const firstPoint = route[0]
    if (!firstPoint || route.length < 2) return

    ctx.save()
    ctx.beginPath()
    ctx.moveTo(firstPoint.x, firstPoint.y)
    for (const point of route.slice(1)) {
      ctx.lineTo(point.x, point.y)
    }
    ctx.strokeStyle = colorMap.drill
    ctx.lineWidth = Math.max(
      1,
      (cutout.slot_width ?? 0) * Math.abs(realToCanvasMat.a),
    )
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.stroke()
    ctx.restore()
    return
  }

  if (cutout.shape === "polygon") {
    if (cutout.points && cutout.points.length >= 3) {
      drawPolygon({
        ctx,
        points: cutout.points,
        fill: colorMap.drill,
        realToCanvasMat,
      })
    }
    return
  }
}
