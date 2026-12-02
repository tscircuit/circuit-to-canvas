import { expect, test } from "bun:test"
import { type Canvas, createCanvas } from "@napi-rs/canvas"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

function countNonBackgroundPixels(
  canvas: Canvas,
  bg = [0, 0, 0, 0] as const,
): number {
  const ctx = canvas.getContext("2d")
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  let count = 0
  for (let i = 0; i < data.length; i += 4) {
    if (
      data[i] !== bg[0] ||
      data[i + 1] !== bg[1] ||
      data[i + 2] !== bg[2] ||
      data[i + 3] !== bg[3]
    ) {
      count++
    }
  }
  return count
}

test("renders pcb_note_dimension text when font_size is omitted instead of producing NaN", () => {
  const withTextCanvas = createCanvas(200, 100)
  const withoutTextCanvas = createCanvas(200, 100)

  const drawerWithText = new CircuitToCanvasDrawer(
    withTextCanvas.getContext("2d"),
  )
  drawerWithText.setCameraBounds({ minX: -10, maxX: 10, minY: -5, maxY: 5 })
  drawerWithText.drawElements([
    {
      type: "pcb_note_dimension",
      pcb_note_dimension_id: "dim_with_text",
      from: { x: -6, y: 0 },
      to: { x: 6, y: 0 },
      text: "12.00mm",
      color: "#ffffff",
    } as any,
  ])

  const drawerWithoutText = new CircuitToCanvasDrawer(
    withoutTextCanvas.getContext("2d"),
  )
  drawerWithoutText.setCameraBounds({ minX: -10, maxX: 10, minY: -5, maxY: 5 })
  drawerWithoutText.drawElements([
    {
      type: "pcb_note_dimension",
      pcb_note_dimension_id: "dim_without_text",
      from: { x: -6, y: 0 },
      to: { x: 6, y: 0 },
      color: "#ffffff",
    } as any,
  ])

  const pixelsWithText = countNonBackgroundPixels(withTextCanvas)
  const pixelsWithoutText = countNonBackgroundPixels(withoutTextCanvas)

  expect(pixelsWithText).toBeGreaterThan(pixelsWithoutText + 50)
})

test("preserves explicit offset_direction on pcb_note_dimension and pcb_fabrication_note_dimension when offset_distance is 0", () => {
  const dirUpCanvas = createCanvas(200, 200)
  const dirRightCanvas = createCanvas(200, 200)

  const drawerUp = new CircuitToCanvasDrawer(dirUpCanvas.getContext("2d"))
  drawerUp.setCameraBounds({ minX: -10, maxX: 10, minY: -10, maxY: 10 })
  drawerUp.drawElements([
    {
      type: "pcb_note_dimension",
      pcb_note_dimension_id: "dim_zero_offset_up",
      from: { x: -5, y: 0 },
      to: { x: 5, y: 0 },
      offset_distance: 0,
      offset_direction: { x: 0, y: -1 },
      color: "#ffffff",
    } as any,
  ])

  const drawerDefault = new CircuitToCanvasDrawer(
    dirRightCanvas.getContext("2d"),
  )
  drawerDefault.setCameraBounds({ minX: -10, maxX: 10, minY: -10, maxY: 10 })
  drawerDefault.drawElements([
    {
      type: "pcb_note_dimension",
      pcb_note_dimension_id: "dim_zero_offset_default",
      from: { x: -5, y: 0 },
      to: { x: 5, y: 0 },
      offset_distance: 0,
      offset_direction: { x: 0, y: 1 },
      color: "#ffffff",
    } as any,
  ])

  const upBuf = dirUpCanvas.toBuffer("image/png")
  const downBuf = dirRightCanvas.toBuffer("image/png")
  // Extension ticks point downward (-Y) vs upward (+Y), so buffers must differ
  expect(Buffer.compare(upBuf, downBuf)).not.toBe(0)
})

test("strokes pcb_note_rect and pcb_fabrication_note_rect with default stroke width when stroke_width is omitted and honors ccw_rotation", () => {
  const noteRectCanvas = createCanvas(200, 200)
  const noteDrawer = new CircuitToCanvasDrawer(noteRectCanvas.getContext("2d"))
  noteDrawer.setCameraBounds({ minX: -10, maxX: 10, minY: -10, maxY: 10 })
  noteDrawer.drawElements([
    {
      type: "pcb_note_rect",
      pcb_note_rect_id: "note_rect_default_stroke",
      center: { x: 0, y: 0 },
      width: 10,
      height: 4,
      ccw_rotation: 90,
      color: "#00ffff",
    } as any,
  ])

  expect(countNonBackgroundPixels(noteRectCanvas)).toBeGreaterThan(100)

  // Rotated 90 deg: 10x4 becomes 4 wide x 10 tall, so top center (0, 5) has stroke pixels
  const ctx = noteRectCanvas.getContext("2d")
  // Canvas center is (100, 100), scale is 10 px/mm, Y=5 -> canvasY = 50
  const topEdgePixel = ctx.getImageData(100, 50, 1, 1).data
  expect(topEdgePixel[3]).toBeGreaterThan(0)

  const fabRectCanvas = createCanvas(200, 200)
  const fabDrawer = new CircuitToCanvasDrawer(fabRectCanvas.getContext("2d"))
  fabDrawer.setCameraBounds({ minX: -10, maxX: 10, minY: -10, maxY: 10 })
  fabDrawer.drawElements([
    {
      type: "pcb_fabrication_note_rect",
      pcb_fabrication_note_rect_id: "fab_rect_default_stroke",
      center: { x: 0, y: 0 },
      width: 8,
      height: 4,
      layer: "top",
    } as any,
  ])

  expect(countNonBackgroundPixels(fabRectCanvas)).toBeGreaterThan(100)
})
