import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { PcbFabricationNoteText, PcbSilkscreenText } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

function measureLitPixels(element: PcbFabricationNoteText | PcbSilkscreenText) {
  const canvas = createCanvas(200, 200)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)
  drawer.setCameraBounds({ minX: -20, maxX: 20, minY: -20, maxY: 20 })
  drawer.drawElements([element])
  const { data, width, height } = ctx.getImageData(0, 0, 200, 200)
  let minX = width
  let maxX = -1
  let minY = height
  let maxY = -1
  let weightedX = 0
  let count = 0
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const alpha = data[(py * width + px) * 4 + 3] ?? 0
      if (alpha > 0) {
        minX = Math.min(minX, px)
        maxX = Math.max(maxX, px)
        minY = Math.min(minY, py)
        maxY = Math.max(maxY, py)
        weightedX += px
        count++
      }
    }
  }
  return {
    spanX: maxX - minX,
    spanY: maxY - minY,
    centroidX: weightedX / count,
  }
}

test("drawPcbFabricationNoteText honors ccw_rotation and bottom-layer mirroring", async () => {
  const baseFab: PcbFabricationNoteText = {
    type: "pcb_fabrication_note_text",
    pcb_fabrication_note_text_id: "fab_rot",
    layer: "top",
    text: "MMMMMM",
    anchor_position: { x: 0, y: 0 },
    anchor_alignment: "center",
    font: "tscircuit2024",
    font_size: 4,
  }

  const unrotated = measureLitPixels(baseFab)
  const rotated90 = measureLitPixels({ ...baseFab, ccw_rotation: 90 })
  expect(unrotated.spanX).toBeGreaterThan(unrotated.spanY * 2)
  expect(rotated90.spanY).toBeGreaterThan(rotated90.spanX * 2)

  const topAsym = measureLitPixels({
    ...baseFab,
    text: "L     ",
    layer: "top",
  })
  const botAsym = measureLitPixels({
    ...baseFab,
    text: "L     ",
    layer: "bottom",
  })
  expect(topAsym.centroidX).toBeLessThan(98)
  expect(botAsym.centroidX).toBeGreaterThan(102)
  expect(topAsym.centroidX + botAsym.centroidX).toBeCloseTo(199, -1)

  const topMirroredSilk: PcbSilkscreenText = {
    type: "pcb_silkscreen_text",
    pcb_silkscreen_text_id: "silk_mir",
    pcb_component_id: "comp_1",
    layer: "top",
    text: "L     ",
    anchor_position: { x: 0, y: 0 },
    anchor_alignment: "center",
    font: "tscircuit2024",
    font_size: 4,
    is_mirrored: true,
  }
  expect(measureLitPixels(topMirroredSilk).centroidX).toBeGreaterThan(102)

  const snapCanvas = createCanvas(300, 200)
  const snapCtx = snapCanvas.getContext("2d")
  snapCtx.fillStyle = "#1a1a1a"
  snapCtx.fillRect(0, 0, 300, 200)
  const snapDrawer = new CircuitToCanvasDrawer(snapCtx)
  snapDrawer.setCameraBounds({ minX: -18, maxX: 18, minY: -12, maxY: 12 })
  snapDrawer.drawElements([
    {
      ...baseFab,
      text: "U1-ROT90",
      anchor_position: { x: -8, y: 0 },
      ccw_rotation: 90,
      font_size: 2.5,
    },
    {
      ...baseFab,
      pcb_fabrication_note_text_id: "fab_bot",
      text: "BOT-FAB",
      layer: "bottom",
      anchor_position: { x: 6, y: 0 },
      font_size: 2.5,
    },
  ])
  await expect(snapCanvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})
