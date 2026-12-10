import type { PcbFabricationNoteText } from "circuit-json"
import type { Matrix } from "transformation-matrix"
import { drawText } from "../shapes/text"
import type { CanvasContext, PcbColorMap } from "../types"

export interface DrawPcbFabricationNoteTextParams {
  ctx: CanvasContext
  text: PcbFabricationNoteText
  realToCanvasMat: Matrix
  colorMap: PcbColorMap
}

export function drawPcbFabricationNoteText(
  params: DrawPcbFabricationNoteTextParams,
): void {
  const { ctx, text, realToCanvasMat, colorMap } = params
  if (!text.text) return

  const color = text.color ?? colorMap.fabricationNote
  const fontSize = text.font_size ?? 1

  drawText({
    ctx,
    text: text.text,
    x: text.anchor_position.x,
    y: text.anchor_position.y,
    fontSize,
    color,
    realToCanvasMat,
    anchorAlignment: text.anchor_alignment ?? "center",
    rotation: text.ccw_rotation ?? 0,
    mirrorX: text.layer === "bottom",
  })
}
