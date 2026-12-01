import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement } from "circuit-json"
import { applyToPoint } from "transformation-matrix"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

const BOTTOM_SILKSCREEN_RGBA = [93, 169, 233, 255]
const TOP_SILKSCREEN_RGBA = [242, 237, 161, 255]
const BOTTOM_SOLDERMASK_RGBA = [12, 55, 33, 255]
const DRILL_RGBA = [255, 38, 226, 255]

function samplePixel(
  ctx: ReturnType<ReturnType<typeof createCanvas>["getContext"]>,
  realToCanvasMat: CircuitToCanvasDrawer["realToCanvasMat"],
  x: number,
  y: number,
) {
  const [cx, cy] = applyToPoint(realToCanvasMat, [x, y])
  return Array.from(ctx.getImageData(Math.round(cx), Math.round(cy), 1, 1).data)
}

function countColorPixelsInBox(
  ctx: ReturnType<ReturnType<typeof createCanvas>["getContext"]>,
  realToCanvasMat: CircuitToCanvasDrawer["realToCanvasMat"],
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  targetRgb: readonly number[],
) {
  const [x1, y1] = applyToPoint(realToCanvasMat, [minX, maxY])
  const [x2, y2] = applyToPoint(realToCanvasMat, [maxX, minY])
  const left = Math.max(0, Math.floor(Math.min(x1, x2)))
  const top = Math.max(0, Math.floor(Math.min(y1, y2)))
  const width = Math.max(1, Math.ceil(Math.abs(x2 - x1)))
  const height = Math.max(1, Math.ceil(Math.abs(y2 - y1)))
  const data = ctx.getImageData(left, top, width, height).data
  let matches = 0
  for (let i = 0; i < data.length; i += 4) {
    if (
      data[i] === targetRgb[0] &&
      data[i + 1] === targetRgb[1] &&
      data[i + 2] === targetRgb[2]
    ) {
      matches++
    }
  }
  return matches
}

test("renders bottom silkscreen above bottom soldermask and bottom solder paste while cutouts punch through", () => {
  const canvas = createCanvas(600, 400)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#1a1a1a"
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const circuit: AnyCircuitElement[] = [
    {
      type: "pcb_board",
      pcb_board_id: "board_bottom_silkscreen",
      center: { x: 0, y: 0 },
      width: 12,
      height: 8,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
    },
    {
      type: "pcb_silkscreen_line",
      pcb_silkscreen_line_id: "bottom_silk_line_cutout",
      pcb_component_id: "comp1",
      layer: "bottom",
      x1: -4.5,
      y1: 2,
      x2: -1.5,
      y2: 2,
      stroke_width: 0.6,
    },
    {
      type: "pcb_cutout",
      pcb_cutout_id: "cutout_over_bottom_silk",
      shape: "circle",
      center: { x: -2.5, y: 2 },
      radius: 0.4,
    },
    {
      type: "pcb_silkscreen_text",
      pcb_silkscreen_text_id: "bottom_silk_text",
      pcb_component_id: "comp1",
      layer: "bottom",
      text: "BTM",
      anchor_position: { x: 2, y: 2 },
      anchor_alignment: "center",
      font: "tscircuit2024",
      font_size: 1.2,
    },
    {
      type: "pcb_silkscreen_graphic",
      pcb_silkscreen_graphic_id: "bottom_silk_graphic",
      pcb_component_id: "comp1",
      layer: "bottom",
      shape: "brep",
      brep_shape: {
        outer_ring: {
          vertices: [
            { x: -4, y: -3 },
            { x: -2, y: -3 },
            { x: -2, y: -1 },
            { x: -4, y: -1 },
          ],
        },
        inner_rings: [],
      },
    },
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "bottom_pad_under_silk",
      shape: "rect",
      layer: "bottom",
      x: 3,
      y: -2,
      width: 2.4,
      height: 1.6,
    },
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "bottom_paste_under_silk",
      shape: "rect",
      layer: "bottom",
      x: 3,
      y: -2,
      width: 2.0,
      height: 1.2,
    },
    {
      type: "pcb_silkscreen_line",
      pcb_silkscreen_line_id: "bottom_silk_line_over_paste",
      pcb_component_id: "comp1",
      layer: "bottom",
      x1: 2.2,
      y1: -2,
      x2: 3.8,
      y2: -2,
      stroke_width: 0.5,
    },
  ]

  drawer.setCameraBounds({ minX: -6, maxX: 6, minY: -4, maxY: 4 })
  drawer.drawElements(circuit, {
    layers: ["bottom_copper", "bottom_silkscreen"],
    drawBoardMaterial: true,
    drawSoldermask: true,
    drawSoldermaskTop: false,
    drawSoldermaskBottom: true,
    drawSolderPaste: true,
    drawSolderPasteTop: false,
    drawSolderPasteBottom: true,
  })

  // Plain board area stays dark green bottom soldermask
  expect(samplePixel(ctx, drawer.realToCanvasMat, 0, 0)).toEqual(
    BOTTOM_SOLDERMASK_RGBA,
  )
  // Bottom silkscreen line is visible above bottom soldermask
  expect(samplePixel(ctx, drawer.realToCanvasMat, -3.8, 2)).toEqual(
    BOTTOM_SILKSCREEN_RGBA,
  )
  // Cutouts still punch through bottom silkscreen
  expect(samplePixel(ctx, drawer.realToCanvasMat, -2.5, 2)).toEqual(DRILL_RGBA)
  // Bottom silkscreen graphic and text are visible above bottom soldermask
  expect(samplePixel(ctx, drawer.realToCanvasMat, -3, -2)).toEqual(
    BOTTOM_SILKSCREEN_RGBA,
  )
  expect(
    countColorPixelsInBox(
      ctx,
      drawer.realToCanvasMat,
      0.5,
      3.5,
      1.2,
      2.8,
      BOTTOM_SILKSCREEN_RGBA,
    ),
  ).toBeGreaterThan(20)
  // Bottom silkscreen stays visible above bottom solder paste
  expect(samplePixel(ctx, drawer.realToCanvasMat, 3, -2)).toEqual(
    BOTTOM_SILKSCREEN_RGBA,
  )
})

test("preserves side-specific silkscreen visibility across top soldermask, bottom soldermask, and bottom paste-only renders", () => {
  const circuit: AnyCircuitElement[] = [
    {
      type: "pcb_board",
      pcb_board_id: "board_side_modes",
      center: { x: 0, y: 0 },
      width: 10,
      height: 6,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
    },
    {
      type: "pcb_silkscreen_rect",
      pcb_silkscreen_rect_id: "top_rect",
      pcb_component_id: "comp1",
      layer: "top",
      center: { x: -2, y: 0 },
      width: 2,
      height: 2,
      stroke_width: 0.1,
      is_filled: true,
    },
    {
      type: "pcb_silkscreen_rect",
      pcb_silkscreen_rect_id: "bottom_rect",
      pcb_component_id: "comp1",
      layer: "bottom",
      center: { x: 2, y: 0 },
      width: 2,
      height: 2,
      stroke_width: 0.1,
      is_filled: true,
    },
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "bottom_paste_only",
      shape: "rect",
      layer: "bottom",
      x: 2,
      y: 0,
      width: 2.4,
      height: 2.4,
    },
  ]

  // Top soldermask mode keeps top silkscreen visible above top soldermask
  const topCanvas = createCanvas(400, 300)
  const topCtx = topCanvas.getContext("2d")
  const topDrawer = new CircuitToCanvasDrawer(topCtx)
  topCtx.fillStyle = "#1a1a1a"
  topCtx.fillRect(0, 0, topCanvas.width, topCanvas.height)
  topDrawer.setCameraBounds({ minX: -5, maxX: 5, minY: -3, maxY: 3 })
  topDrawer.drawElements(circuit, {
    drawBoardMaterial: true,
    drawSoldermask: true,
    drawSoldermaskTop: true,
    drawSoldermaskBottom: false,
  })
  expect(samplePixel(topCtx, topDrawer.realToCanvasMat, -2, 0)).toEqual(
    TOP_SILKSCREEN_RGBA,
  )

  // Bottom soldermask mode keeps bottom silkscreen visible even without layers filter
  const bottomMaskCanvas = createCanvas(400, 300)
  const bottomMaskCtx = bottomMaskCanvas.getContext("2d")
  const bottomMaskDrawer = new CircuitToCanvasDrawer(bottomMaskCtx)
  bottomMaskCtx.fillStyle = "#1a1a1a"
  bottomMaskCtx.fillRect(0, 0, bottomMaskCanvas.width, bottomMaskCanvas.height)
  bottomMaskDrawer.setCameraBounds({ minX: -5, maxX: 5, minY: -3, maxY: 3 })
  bottomMaskDrawer.drawElements(circuit, {
    drawBoardMaterial: true,
    drawSoldermask: true,
    drawSoldermaskTop: false,
    drawSoldermaskBottom: true,
  })
  expect(
    samplePixel(bottomMaskCtx, bottomMaskDrawer.realToCanvasMat, 2, 0),
  ).toEqual(BOTTOM_SILKSCREEN_RGBA)

  // Bottom solder paste without soldermask still keeps bottom silkscreen on top
  const bottomPasteCanvas = createCanvas(400, 300)
  const bottomPasteCtx = bottomPasteCanvas.getContext("2d")
  const bottomPasteDrawer = new CircuitToCanvasDrawer(bottomPasteCtx)
  bottomPasteCtx.fillStyle = "#1a1a1a"
  bottomPasteCtx.fillRect(
    0,
    0,
    bottomPasteCanvas.width,
    bottomPasteCanvas.height,
  )
  bottomPasteDrawer.setCameraBounds({ minX: -5, maxX: 5, minY: -3, maxY: 3 })
  bottomPasteDrawer.drawElements(circuit, {
    drawBoardMaterial: false,
    drawSoldermask: false,
    drawSolderPaste: true,
    drawSolderPasteTop: false,
    drawSolderPasteBottom: true,
  })
  expect(
    samplePixel(bottomPasteCtx, bottomPasteDrawer.realToCanvasMat, 2, 0),
  ).toEqual(BOTTOM_SILKSCREEN_RGBA)
})
