import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { PcbSilkscreenCircle } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

test("draw filled silkscreen circle fills interior pixels", async () => {
  const canvas = createCanvas(100, 100)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#1a1a1a"
  ctx.fillRect(0, 0, 100, 100)

  const filledCircle: PcbSilkscreenCircle = {
    type: "pcb_silkscreen_circle",
    pcb_silkscreen_circle_id: "pin1_dot",
    pcb_component_id: "component_1",
    layer: "top",
    center: { x: 0, y: 0 },
    radius: 6,
    stroke_width: 0.2,
    is_filled: true,
  }

  drawer.setCameraBounds({ minX: -12, maxX: 12, minY: -12, maxY: 12 })
  drawer.drawElements([filledCircle])

  const centerPixel = ctx.getImageData(50, 50, 1, 1).data
  expect(centerPixel[0]).toBeGreaterThan(200)
  expect(centerPixel[1]).toBeGreaterThan(200)

  await expect(canvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})
