import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

// Path cutouts are routed slots (route + slot_width). The drawer had no path
// branch, so they were dropped from the render entirely.
test("draw path cutouts as routed slots", async () => {
  const canvas = createCanvas(360, 200)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#1a1a1a"
  ctx.fillRect(0, 0, 360, 200)

  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_cutout",
      pcb_cutout_id: "cutout_slot_straight",
      shape: "path",
      route: [
        { x: 40, y: 60 },
        { x: 140, y: 60 },
      ],
      slot_width: 8,
    },
    {
      type: "pcb_cutout",
      pcb_cutout_id: "cutout_slot_bent",
      shape: "path",
      route: [
        { x: 210, y: 40 },
        { x: 280, y: 40 },
        { x: 280, y: 120 },
        { x: 210, y: 120 },
      ],
      slot_width: 10,
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "title",
      font: "tscircuit2024",
      font_size: 10,
      text: "EXPECTED - routed slot cutouts drawn in drill color",
      anchor_position: { x: 180, y: 170 },
      anchor_alignment: "center",
      layer: "top",
    },
  ]

  drawer.setCameraBounds({ minX: 0, maxX: 360, minY: 0, maxY: 200 })
  drawer.drawElements(elements)

  await expect(canvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})
