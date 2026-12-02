import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

const PAD_CORNER_RADIUS = 16
const PASTE_CORNER_RADIUS = 11

// tscircuit/core#4800: paste under rounded pads carries corner_radius, so it
// should be drawn with rounded corners like the pads around it.
test("draw rect and rotated_rect solder paste with corner radius", async () => {
  const canvas = createCanvas(480, 240)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#1a1a1a"
  ctx.fillRect(0, 0, 480, 240)

  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "pad_rect",
      shape: "rect",
      layer: "top",
      x: 120,
      y: 120,
      width: 80,
      height: 60,
      corner_radius: PAD_CORNER_RADIUS,
    },
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "paste_rect",
      shape: "rect",
      layer: "top",
      x: 120,
      y: 120,
      width: 56,
      height: 42,
      corner_radius: PASTE_CORNER_RADIUS,
    },
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "pad_rotated_rect",
      shape: "rotated_rect",
      layer: "top",
      x: 360,
      y: 120,
      width: 80,
      height: 60,
      corner_radius: PAD_CORNER_RADIUS,
      ccw_rotation: 30,
    },
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "paste_rotated_rect",
      shape: "rotated_rect",
      layer: "top",
      x: 360,
      y: 120,
      width: 56,
      height: 42,
      corner_radius: PASTE_CORNER_RADIUS,
      ccw_rotation: 30,
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "title",
      font: "tscircuit2024",
      font_size: 11,
      text: "EXPECTED - gray paste rounded like its red pad",
      anchor_position: { x: 240, y: 28 },
      anchor_alignment: "center",
      layer: "top",
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "rect_label",
      font: "tscircuit2024",
      font_size: 10,
      text: "rect",
      anchor_position: { x: 120, y: 188 },
      anchor_alignment: "center",
      layer: "top",
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "rect_radii",
      font: "tscircuit2024",
      font_size: 9,
      text: "pad r16 - paste r11",
      anchor_position: { x: 120, y: 206 },
      anchor_alignment: "center",
      layer: "top",
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "rotated_rect_label",
      font: "tscircuit2024",
      font_size: 10,
      text: "rotated_rect 30deg",
      anchor_position: { x: 360, y: 188 },
      anchor_alignment: "center",
      layer: "top",
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "rotated_rect_radii",
      font: "tscircuit2024",
      font_size: 9,
      text: "pad r16 - paste r11",
      anchor_position: { x: 360, y: 206 },
      anchor_alignment: "center",
      layer: "top",
    },
  ]

  drawer.drawElements(elements, { drawSolderPaste: true })

  await expect(canvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})
