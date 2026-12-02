import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

// tscircuit/circuit-to-canvas#362: solder paste apertures that are polygons
// (with optional inner contours) or rotated pills were dropped entirely, so the
// paste layer showed holes where those pads are.
test("draw polygon and rotated_pill solder paste", async () => {
  const canvas = createCanvas(480, 260)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#1a1a1a"
  ctx.fillRect(0, 0, 480, 260)

  const polygonPoints = [
    { x: 70, y: 90 },
    { x: 170, y: 90 },
    { x: 170, y: 170 },
    { x: 70, y: 170 },
  ]

  const holePoints = [
    { x: 105, y: 115 },
    { x: 135, y: 115 },
    { x: 135, y: 145 },
    { x: 105, y: 145 },
  ]

  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "paste_polygon",
      shape: "polygon",
      layer: "top",
      points: polygonPoints,
      holes: [holePoints],
    },
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "paste_rotated_pill",
      shape: "rotated_pill",
      layer: "top",
      x: 350,
      y: 130,
      width: 100,
      height: 44,
      radius: 22,
      ccw_rotation: 30,
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "title",
      font: "tscircuit2024",
      font_size: 11,
      text: "EXPECTED - gray paste for polygon (with hole) and rotated pill",
      anchor_position: { x: 240, y: 26 },
      anchor_alignment: "center",
      layer: "top",
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "polygon_label",
      font: "tscircuit2024",
      font_size: 10,
      text: "polygon + hole",
      anchor_position: { x: 120, y: 200 },
      anchor_alignment: "center",
      layer: "top",
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "rotated_pill_label",
      font: "tscircuit2024",
      font_size: 10,
      text: "rotated_pill 30deg",
      anchor_position: { x: 350, y: 200 },
      anchor_alignment: "center",
      layer: "top",
    },
  ]

  drawer.drawElements(elements, { drawSolderPaste: true })

  await expect(canvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})
