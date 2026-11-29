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

  if (cutout.shape === "path") {
    if (!cutout.route || cutout.route.length < 2 || !(cutout.slot_width > 0)) {
      return
    }
    const firstRoutePoint = cutout.route[0]
    if (!firstRoutePoint) return
    const scaledSlotWidth = cutout.slot_width * Math.abs(realToCanvasMat.a)
    const [startX, startY] = applyToPoint(realToCanvasMat, [
      firstRoutePoint.x,
      firstRoutePoint.y,
    ])
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(startX, startY)
    for (let i = 1; i < cutout.route.length; i++) {
      const routePoint = cutout.route[i]
      if (!routePoint) continue
      const [px, py] = applyToPoint(realToCanvasMat, [
        routePoint.x,
        routePoint.y,
      ])
      ctx.lineTo(px, py)
    }
    ctx.strokeStyle = colorMap.drill
    ctx.lineWidth = scaledSlotWidth
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.stroke()
    ctx.restore()
  }
}
