import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement } from "circuit-json"
import { applyToPoint } from "transformation-matrix"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

function samplePixel(
  ctx: ReturnType<ReturnType<typeof createCanvas>["getContext"]>,
  drawer: CircuitToCanvasDrawer,
  x: number,
  y: number,
): [number, number, number, number] {
  const [cx, cy] = applyToPoint(drawer.realToCanvasMat, [x, y])
  const data = ctx.getImageData(Math.round(cx), Math.round(cy), 1, 1).data
  return [data[0]!, data[1]!, data[2]!, data[3]!]
}

function isBlack(rgba: [number, number, number, number]): boolean {
  return rgba[0] === 0 && rgba[1] === 0 && rgba[2] === 0
}

test("draws substrate material and outlines for every pcb_board in a multi-board panel", async () => {
  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_panel",
      pcb_panel_id: "panel_1",
      center: { x: 0, y: 0 },
      width: 90,
      height: 40,
      thickness: 1.6,
      covered_with_solder_mask: false,
    },
    {
      type: "pcb_board",
      pcb_board_id: "board_1",
      center: { x: -28, y: 0 },
      width: 20,
      height: 20,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
    },
    {
      type: "pcb_board",
      pcb_board_id: "board_2",
      center: { x: 0, y: 0 },
      width: 20,
      height: 20,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
    },
    {
      type: "pcb_board",
      pcb_board_id: "board_3",
      center: { x: 28, y: 0 },
      width: 20,
      height: 20,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
      outline: [
        { x: 18, y: -10 },
        { x: 38, y: -10 },
        { x: 38, y: 10 },
        { x: 18, y: 10 },
      ],
    },
  ]

  const canvas = createCanvas(600, 300)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#000000"
  ctx.fillRect(0, 0, 600, 300)

  drawer.setCameraBounds({
    minX: -50,
    maxX: 50,
    minY: -25,
    maxY: 25,
  })

  drawer.drawElements(elements, {
    drawBoardMaterial: true,
    drawSoldermask: false,
  })

  const board1Center = samplePixel(ctx, drawer, -28, 0)
  const board2Center = samplePixel(ctx, drawer, 0, 0)
  const board3Center = samplePixel(ctx, drawer, 28, 0)
  const gapBetween1And2 = samplePixel(ctx, drawer, -14, 0)

  expect(isBlack(board1Center)).toBe(false)
  expect(board2Center).toEqual(board1Center)
  expect(board3Center).toEqual(board1Center)
  expect(isBlack(gapBetween1And2)).toBe(true)

  await expect(canvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})

test("draws outlines for all standalone pcb_board elements when drawBoardMaterial is false", () => {
  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_board",
      pcb_board_id: "board_left",
      center: { x: -20, y: 0 },
      width: 20,
      height: 20,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
    },
    {
      type: "pcb_board",
      pcb_board_id: "board_right",
      center: { x: 20, y: 0 },
      width: 20,
      height: 20,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
    },
  ]

  const canvas = createCanvas(600, 300)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#000000"
  ctx.fillRect(0, 0, 600, 300)

  drawer.setCameraBounds({
    minX: -40,
    maxX: 40,
    minY: -20,
    maxY: 20,
  })

  drawer.drawElements(elements, {
    drawBoardMaterial: false,
    drawSoldermask: false,
    minBoardOutlineStrokePx: 2,
  })

  // Sample top edges of both boards (y = +10)
  const leftBoardTopEdge = samplePixel(ctx, drawer, -20, 10)
  const rightBoardTopEdge = samplePixel(ctx, drawer, 20, 10)
  const rightBoardCenter = samplePixel(ctx, drawer, 20, 0)

  expect(isBlack(leftBoardTopEdge)).toBe(false)
  expect(rightBoardTopEdge).toEqual(leftBoardTopEdge)
  expect(isBlack(rightBoardCenter)).toBe(true)
})

test("draws outlines and soldermask for multiple pcb_panel elements", () => {
  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_panel",
      pcb_panel_id: "panel_1",
      center: { x: -25, y: 0 },
      width: 30,
      height: 20,
      thickness: 1.6,
      covered_with_solder_mask: true,
    },
    {
      type: "pcb_panel",
      pcb_panel_id: "panel_2",
      center: { x: 25, y: 0 },
      width: 30,
      height: 20,
      thickness: 1.6,
      covered_with_solder_mask: true,
    },
  ]

  const canvas = createCanvas(600, 300)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#000000"
  ctx.fillRect(0, 0, 600, 300)

  drawer.setCameraBounds({
    minX: -50,
    maxX: 50,
    minY: -20,
    maxY: 20,
  })

  drawer.drawElements(elements, {
    drawBoardMaterial: false,
    drawSoldermask: true,
    drawSoldermaskTop: true,
  })

  const panel1Center = samplePixel(ctx, drawer, -25, 0)
  const panel2Center = samplePixel(ctx, drawer, 25, 0)
  const panel1TopEdge = samplePixel(ctx, drawer, -25, 10)
  const panel2TopEdge = samplePixel(ctx, drawer, 25, 10)
  const gapCenter = samplePixel(ctx, drawer, 0, 0)

  expect(isBlack(panel1Center)).toBe(false)
  expect(panel2Center).toEqual(panel1Center)
  expect(panel2TopEdge).toEqual(panel1TopEdge)
  expect(isBlack(gapCenter)).toBe(true)
})
