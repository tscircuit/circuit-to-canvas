import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

const PAD_CORNER_RADIUS = 16
const PASTE_CORNER_RADIUS = 11.2

// tscircuit/core#4800: paste under rounded pads carries corner_radius, so it
// should be drawn with rounded corners like the pads around it.
test("draw rect and rotated_rect solder paste with corner radius", async () => {
  const canvas = createCanvas(400, 200)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#1a1a1a"
  ctx.fillRect(0, 0, 400, 200)

  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "pad_rect",
      shape: "rect",
      layer: "top",
      x: 100,
      y: 100,
      width: 80,
      height: 60,
      corner_radius: PAD_CORNER_RADIUS,
    },
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "paste_rect",
      shape: "rect",
      layer: "top",
      x: 100,
      y: 100,
      width: 56,
      height: 42,
      corner_radius: PASTE_CORNER_RADIUS,
    },
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "pad_rotated_rect",
      shape: "rotated_rect",
      layer: "top",
      x: 300,
      y: 100,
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
      x: 300,
      y: 100,
      width: 56,
      height: 42,
      corner_radius: PASTE_CORNER_RADIUS,
      ccw_rotation: 30,
    },
  ]

  drawer.drawElements(elements, { drawSolderPaste: true })

  await expect(canvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})
