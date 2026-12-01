import type { PcbBoard, PcbStiffener } from "circuit-json"
import type { Matrix } from "transformation-matrix"
import { applyToPoint } from "transformation-matrix"
import type { CanvasContext, PcbColorMap } from "../types"

const DEFAULT_STIFFENER_MATERIAL_COLORS: Record<
  PcbStiffener["material"],
  string
> = {
  fr4: "#879568",
  polyimide: "#bd7f27",
  stainless_steel: "#b8bdc4",
  aluminum: "#b8bdc4",
}

const DEFAULT_STIFFENER_FILL_OPACITY = 0.35
const DEFAULT_STIFFENER_STROKE_WIDTH_MM = 0.12
const DEFAULT_STIFFENER_DASH_MM = 0.6
const DEFAULT_STIFFENER_GAP_MM = 0.3

export interface DrawPcbStiffenerParams {
  ctx: CanvasContext
  stiffener: PcbStiffener
  board?: PcbBoard
  realToCanvasMat: Matrix
  colorMap: PcbColorMap
  /** Stiffener fill opacity from 0 to 1. Defaults to 0.35. */
  opacity?: number
}

export function drawPcbStiffener(params: DrawPcbStiffenerParams): void {
  const {
    ctx,
    stiffener,
    realToCanvasMat,
    colorMap,
    opacity = DEFAULT_STIFFENER_FILL_OPACITY,
  } = params

  const board = params.board ?? ctx.boardOwnerMap?.get(stiffener.pcb_board_id)
  if (
    !board ||
    !Number.isFinite(board.center?.x) ||
    !Number.isFinite(board.center?.y)
  ) {
    return
  }

  const scale = Math.abs(realToCanvasMat.a)
  if (!Number.isFinite(scale) || scale <= 0) return

  const color =
    colorMap.stiffener?.[stiffener.material] ??
    DEFAULT_STIFFENER_MATERIAL_COLORS[stiffener.material] ??
    "#b8bdc4"
  const fillOpacity = Math.max(0, Math.min(1, opacity))
  const scaledStrokeWidth = DEFAULT_STIFFENER_STROKE_WIDTH_MM * scale
  const dashPattern = [
    DEFAULT_STIFFENER_DASH_MM * scale,
    DEFAULT_STIFFENER_GAP_MM * scale,
  ]

  if (stiffener.shape === "rect") {
    const rotation = stiffener.rotation ?? 0
    if (
      !Number.isFinite(stiffener.center?.x) ||
      !Number.isFinite(stiffener.center?.y) ||
      !Number.isFinite(stiffener.width) ||
      !Number.isFinite(stiffener.height) ||
      stiffener.width <= 0 ||
      stiffener.height <= 0 ||
      !Number.isFinite(rotation)
    ) {
      return
    }

    const [cx, cy] = applyToPoint(realToCanvasMat, [
      board.center.x + stiffener.center.x,
      board.center.y + stiffener.center.y,
    ])
    const scaledWidth = stiffener.width * scale
    const scaledHeight = stiffener.height * scale

    ctx.save()
    ctx.translate(cx, cy)
    if (rotation !== 0) {
      ctx.rotate(-rotation * (Math.PI / 180))
    }

    ctx.beginPath()
    ctx.rect(-scaledWidth / 2, -scaledHeight / 2, scaledWidth, scaledHeight)

    ctx.globalAlpha = fillOpacity
    ctx.fillStyle = color
    ctx.fill()

    ctx.globalAlpha = 1
    ctx.setLineDash(dashPattern)
    ctx.lineJoin = "round"
    ctx.strokeStyle = color
    ctx.lineWidth = scaledStrokeWidth
    ctx.stroke()

    ctx.restore()
    return
  }

  if (stiffener.shape === "polygon") {
    if (!Array.isArray(stiffener.outline) || stiffener.outline.length < 3) {
      return
    }

    const canvasPoints: Array<[number, number]> = []
    for (const point of stiffener.outline) {
      if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) {
        return
      }
      canvasPoints.push(
        applyToPoint(realToCanvasMat, [
          board.center.x + point.x,
          board.center.y + point.y,
        ]),
      )
    }

    const firstPoint = canvasPoints[0]
    if (!firstPoint) return

    ctx.save()
    ctx.beginPath()
    ctx.moveTo(firstPoint[0], firstPoint[1])
    for (let i = 1; i < canvasPoints.length; i++) {
      const point = canvasPoints[i]
      if (point) ctx.lineTo(point[0], point[1])
    }
    ctx.closePath()

    ctx.globalAlpha = fillOpacity
    ctx.fillStyle = color
    ctx.fill()

    ctx.globalAlpha = 1
    ctx.setLineDash(dashPattern)
    ctx.lineJoin = "round"
    ctx.strokeStyle = color
    ctx.lineWidth = scaledStrokeWidth
    ctx.stroke()

    ctx.restore()
  }
}
