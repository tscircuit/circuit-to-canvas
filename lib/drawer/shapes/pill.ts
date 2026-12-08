import type { Matrix } from "transformation-matrix"
import { applyToPoint } from "transformation-matrix"
import type { CanvasContext } from "../types"

export interface DrawPillParams {
  ctx: CanvasContext
  center: { x: number; y: number }
  width: number
  height: number
  /**
   * Corner radius in real units. Defaults to half of the shorter side (a
   * stadium). A smaller radius gives a rounded rectangle, like circuit-to-svg.
   */
  radius?: number
  fill?: string
  realToCanvasMat: Matrix
  rotation?: number
  stroke?: string
  strokeWidth?: number
}

export function drawPill(params: DrawPillParams): void {
  const {
    ctx,
    center,
    width,
    height,
    radius,
    fill,
    realToCanvasMat,
    rotation = 0,
    stroke,
    strokeWidth,
  } = params

  const [cx, cy] = applyToPoint(realToCanvasMat, [center.x, center.y])
  const scaledWidth = width * Math.abs(realToCanvasMat.a)
  const scaledHeight = height * Math.abs(realToCanvasMat.a)
  const scaledStrokeWidth = strokeWidth
    ? strokeWidth * Math.abs(realToCanvasMat.a)
    : undefined

  ctx.save()
  ctx.translate(cx, cy)

  if (rotation !== 0) {
    ctx.rotate(-rotation * (Math.PI / 180))
  }

  ctx.beginPath()

  const stadiumRadius = Math.min(scaledWidth, scaledHeight) / 2
  const scaledRadius =
    radius === undefined
      ? stadiumRadius
      : Math.max(0, radius * Math.abs(realToCanvasMat.a))

  if (scaledRadius < stadiumRadius - 1e-6) {
    // The radius does not reach the full cap, so the ends keep a flat part
    const x = -scaledWidth / 2
    const y = -scaledHeight / 2
    const r = scaledRadius

    if (r > 0) {
      ctx.moveTo(x + r, y)
      ctx.lineTo(x + scaledWidth - r, y)
      ctx.arcTo(x + scaledWidth, y, x + scaledWidth, y + r, r)
      ctx.lineTo(x + scaledWidth, y + scaledHeight - r)
      ctx.arcTo(
        x + scaledWidth,
        y + scaledHeight,
        x + scaledWidth - r,
        y + scaledHeight,
        r,
      )
      ctx.lineTo(x + r, y + scaledHeight)
      ctx.arcTo(x, y + scaledHeight, x, y + scaledHeight - r, r)
      ctx.lineTo(x, y + r)
      ctx.arcTo(x, y, x + r, y, r)
    } else {
      ctx.rect(x, y, scaledWidth, scaledHeight)
    }
  } else if (scaledWidth > scaledHeight) {
    // Horizontal pill
    const radius = scaledHeight / 2
    const straightLength = scaledWidth - scaledHeight

    ctx.moveTo(-straightLength / 2, -radius)
    ctx.lineTo(straightLength / 2, -radius)
    ctx.arc(straightLength / 2, 0, radius, -Math.PI / 2, Math.PI / 2)
    ctx.lineTo(-straightLength / 2, radius)
    ctx.arc(-straightLength / 2, 0, radius, Math.PI / 2, -Math.PI / 2)
  } else if (scaledHeight > scaledWidth) {
    // Vertical pill
    const radius = scaledWidth / 2
    const straightLength = scaledHeight - scaledWidth

    ctx.moveTo(radius, -straightLength / 2)
    ctx.lineTo(radius, straightLength / 2)
    ctx.arc(0, straightLength / 2, radius, 0, Math.PI)
    ctx.lineTo(-radius, -straightLength / 2)
    ctx.arc(0, -straightLength / 2, radius, Math.PI, 0)
  } else {
    // Circle (width === height)
    ctx.arc(0, 0, scaledWidth / 2, 0, Math.PI * 2)
  }

  ctx.closePath()

  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }

  if (stroke && scaledStrokeWidth) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = scaledStrokeWidth
    ctx.stroke()
  }

  ctx.restore()
}
