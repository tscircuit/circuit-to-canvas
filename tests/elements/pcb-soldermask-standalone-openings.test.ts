import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

// Standalone pcb_soldermask_opening elements remove mask material on their own,
// without a pad underneath. The drawer ignored the element type entirely, so
// authored openings never appeared.
test("standalone solder mask openings cut the mask", async () => {
  const canvas = createCanvas(360, 220)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_board",
      pcb_board_id: "board1",
      center: { x: 0, y: 0 },
      width: 34,
      height: 20,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
    },
    {
      type: "pcb_soldermask_opening",
      pcb_soldermask_opening_id: "opening_circle",
      shape: "circle",
      layer: "top",
      x: -10,
      y: 0,
      radius: 2,
    },
    {
      type: "pcb_soldermask_opening",
      pcb_soldermask_opening_id: "opening_rotated_rect",
      shape: "rotated_rect",
      layer: "top",
      x: 0,
      y: 0,
      width: 6,
      height: 2.5,
      ccw_rotation: 30,
    },
    {
      type: "pcb_soldermask_opening",
      pcb_soldermask_opening_id: "opening_polygon",
      shape: "polygon",
      layer: "top",
      points: [
        { x: 8, y: -3 },
        { x: 13, y: 0 },
        { x: 8, y: 3 },
      ],
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "title",
      font: "tscircuit2024",
      font_size: 10,
      text: "EXPECTED - three openings cut out of the green mask",
      anchor_position: { x: 0, y: -13 },
      anchor_alignment: "center",
      layer: "top",
    },
  ]

  drawer.setCameraBounds({ minX: -18, maxX: 18, minY: -14, maxY: 14 })
  drawer.drawElements(elements, { drawSoldermask: true, showPcbNotes: true })

  await expect(canvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})
