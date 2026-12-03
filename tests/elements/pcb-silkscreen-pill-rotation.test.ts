import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

// pcb_silkscreen_pill carries an optional ccw_rotation, but the drawer never
// passed it to drawPill, so rotated pills rendered axis-aligned.
test("silkscreen pills honour ccw_rotation", async () => {
  const canvas = createCanvas(360, 240)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#1a1a1a"
  ctx.fillRect(0, 0, 360, 240)

  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_silkscreen_pill",
      pcb_silkscreen_pill_id: "pill_unrotated",
      pcb_component_id: "component1",
      center: { x: 90, y: 120 },
      width: 120,
      height: 40,
      layer: "top",
    },
    {
      type: "pcb_silkscreen_pill",
      pcb_silkscreen_pill_id: "pill_rotated",
      pcb_component_id: "component2",
      center: { x: 250, y: 120 },
      width: 120,
      height: 40,
      layer: "top",
      ccw_rotation: 45,
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "title",
      font: "tscircuit2024",
      font_size: 10,
      text: "EXPECTED - right pill tilted 45 degrees",
      anchor_position: { x: 180, y: 210 },
      anchor_alignment: "center",
      layer: "top",
    },
  ]

  drawer.setCameraBounds({ minX: 0, maxX: 360, minY: 0, maxY: 240 })
  drawer.drawElements(elements, { showPcbNotes: true })

  await expect(canvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})
