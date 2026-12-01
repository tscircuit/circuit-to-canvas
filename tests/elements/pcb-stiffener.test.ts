import { expect, test } from "bun:test"
import { type Canvas, createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement, PcbBoard, PcbStiffener } from "circuit-json"
import { applyToPoint } from "transformation-matrix"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

const BOARD: PcbBoard = {
  type: "pcb_board",
  pcb_board_id: "pcb_board_0",
  center: { x: 10, y: -4 },
  width: 32,
  height: 20,
  thickness: 0.2,
  num_layers: 2,
  material: "flex",
}

const getPixelRgba = ({
  canvas,
  drawer,
  worldX,
  worldY,
}: {
  canvas: Canvas
  drawer: CircuitToCanvasDrawer
  worldX: number
  worldY: number
}) => {
  const [px, py] = applyToPoint(drawer.realToCanvasMat, [worldX, worldY])
  const ctx = canvas.getContext("2d")
  const pixel = ctx.getImageData(Math.round(px), Math.round(py), 1, 1).data
  return [pixel[0] ?? 0, pixel[1] ?? 0, pixel[2] ?? 0, pixel[3] ?? 0] as const
}

test("draw pcb_stiffener rect, rotated rect, and polygon overlays", async () => {
  const canvas = createCanvas(800, 600)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#1a1a1a"
  ctx.fillRect(0, 0, 800, 600)

  const elements: AnyCircuitElement[] = [
    BOARD,
    {
      type: "pcb_stiffener",
      pcb_stiffener_id: "stiffener_fr4",
      pcb_board_id: "pcb_board_0",
      name: "FR4_TOP",
      layer: "top",
      material: "fr4",
      thickness: 0.8,
      shape: "rect",
      center: { x: -9, y: 3 },
      width: 10,
      height: 8,
    },
    {
      type: "pcb_stiffener",
      pcb_stiffener_id: "stiffener_pi",
      pcb_board_id: "pcb_board_0",
      name: "PI_ROTATED",
      layer: "bottom",
      material: "polyimide",
      thickness: 0.25,
      adhesive_thickness: 0.05,
      shape: "rect",
      center: { x: 0, y: -3 },
      width: 9,
      height: 5,
      rotation: 30,
    },
    {
      type: "pcb_stiffener",
      pcb_stiffener_id: "stiffener_ss",
      pcb_board_id: "pcb_board_0",
      name: "SS_POLY",
      layer: "top",
      material: "stainless_steel",
      thickness: 0.3,
      shape: "polygon",
      outline: [
        { x: 5, y: 1 },
        { x: 14, y: 1 },
        { x: 14, y: 8 },
        { x: 9, y: 8 },
        { x: 9, y: 4 },
        { x: 5, y: 4 },
      ],
    },
    {
      type: "pcb_stiffener",
      pcb_stiffener_id: "stiffener_al",
      pcb_board_id: "pcb_board_0",
      name: "AL_BOT",
      layer: "bottom",
      material: "aluminum",
      thickness: 1.0,
      shape: "rect",
      center: { x: 10, y: -5 },
      width: 8,
      height: 5,
    },
  ]

  drawer.setCameraBounds({
    minX: -10,
    maxX: 30,
    minY: -18,
    maxY: 10,
  })

  drawer.drawElements(elements, {
    drawBoardMaterial: true,
    showStiffeners: true,
  })

  await expect(canvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})

test("pcb_stiffener is hidden unless showStiffeners is true", () => {
  const stiffener: PcbStiffener = {
    type: "pcb_stiffener",
    pcb_stiffener_id: "stiffener_hidden",
    pcb_board_id: "pcb_board_0",
    layer: "top",
    material: "polyimide",
    thickness: 0.2,
    shape: "rect",
    center: { x: 0, y: 0 },
    width: 10,
    height: 10,
  }

  const canvasHidden = createCanvas(200, 200)
  const ctxHidden = canvasHidden.getContext("2d")
  ctxHidden.fillStyle = "#000000"
  ctxHidden.fillRect(0, 0, 200, 200)
  const drawerHidden = new CircuitToCanvasDrawer(ctxHidden)
  drawerHidden.setCameraBounds({ minX: 0, maxX: 20, minY: -14, maxY: 6 })
  drawerHidden.drawElements([BOARD, stiffener])

  expect(
    getPixelRgba({
      canvas: canvasHidden,
      drawer: drawerHidden,
      worldX: 10,
      worldY: -4,
    }),
  ).toEqual([0, 0, 0, 255])

  const canvasShown = createCanvas(200, 200)
  const ctxShown = canvasShown.getContext("2d")
  ctxShown.fillStyle = "#000000"
  ctxShown.fillRect(0, 0, 200, 200)
  const drawerShown = new CircuitToCanvasDrawer(ctxShown)
  drawerShown.setCameraBounds({ minX: 0, maxX: 20, minY: -14, maxY: 6 })
  drawerShown.drawElements([BOARD, stiffener], { showStiffeners: true })

  const [r, g, b] = getPixelRgba({
    canvas: canvasShown,
    drawer: drawerShown,
    worldX: 10,
    worldY: -4,
  })
  expect(r).toBeGreaterThan(50)
  expect(g).toBeGreaterThan(30)
  expect(b).toBeLessThan(30)
})

test("pcb_stiffener respects layer filtering, clipContextElements, and color overrides", () => {
  const topStiffener: PcbStiffener = {
    type: "pcb_stiffener",
    pcb_stiffener_id: "stiffener_top",
    pcb_board_id: "pcb_board_0",
    layer: "top",
    material: "fr4",
    thickness: 0.5,
    shape: "rect",
    center: { x: -6, y: 0 },
    width: 6,
    height: 6,
  }
  const bottomStiffener: PcbStiffener = {
    type: "pcb_stiffener",
    pcb_stiffener_id: "stiffener_bottom",
    pcb_board_id: "pcb_board_0",
    layer: "bottom",
    material: "polyimide",
    thickness: 0.5,
    shape: "rect",
    center: { x: 6, y: 0 },
    width: 6,
    height: 6,
  }

  const canvas = createCanvas(300, 200)
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = "#000000"
  ctx.fillRect(0, 0, 300, 200)

  const drawer = new CircuitToCanvasDrawer(ctx)
  drawer.configure({
    colorOverrides: {
      stiffener: {
        fr4: "#ff00ff",
      },
    },
  })
  drawer.setCameraBounds({ minX: -5, maxX: 25, minY: -14, maxY: 6 })

  // Pass board only via clipContextElements and restrict to top_copper.
  drawer.drawElements([topStiffener, bottomStiffener], {
    clipContextElements: [BOARD],
    layers: ["top_copper"],
    showStiffeners: true,
    stiffenerOpacity: 1,
  })

  // Top stiffener center is at board.center + (-6, 0) = (4, -4) with #ff00ff override
  expect(getPixelRgba({ canvas, drawer, worldX: 4, worldY: -4 })).toEqual([
    255, 0, 255, 255,
  ])
  // Bottom stiffener center is at (16, -4) and must be filtered out
  expect(getPixelRgba({ canvas, drawer, worldX: 16, worldY: -4 })).toEqual([
    0, 0, 0, 255,
  ])
})

test("pcb_stiffener safely skips orphaned or malformed geometry", () => {
  const invalidElements: AnyCircuitElement[] = [
    BOARD,
    {
      type: "pcb_stiffener",
      pcb_stiffener_id: "stiffener_missing_board",
      pcb_board_id: "nonexistent_board",
      layer: "top",
      material: "fr4",
      thickness: 0.5,
      shape: "rect",
      center: { x: 0, y: 0 },
      width: 8,
      height: 8,
    },
    {
      type: "pcb_stiffener",
      pcb_stiffener_id: "stiffener_zero_width",
      pcb_board_id: "pcb_board_0",
      layer: "top",
      material: "fr4",
      thickness: 0.5,
      shape: "rect",
      center: { x: 0, y: 0 },
      width: 0,
      height: 8,
    },
    {
      type: "pcb_stiffener",
      pcb_stiffener_id: "stiffener_bad_poly",
      pcb_board_id: "pcb_board_0",
      layer: "top",
      material: "stainless_steel",
      thickness: 0.3,
      shape: "polygon",
      outline: [
        { x: 0, y: 0 },
        { x: 2, y: 2 },
      ],
    },
  ]

  const canvas = createCanvas(200, 200)
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = "#000000"
  ctx.fillRect(0, 0, 200, 200)

  const drawer = new CircuitToCanvasDrawer(ctx)
  drawer.setCameraBounds({ minX: 0, maxX: 20, minY: -14, maxY: 6 })

  expect(() =>
    drawer.drawElements(invalidElements, { showStiffeners: true }),
  ).not.toThrow()
  expect(getPixelRgba({ canvas, drawer, worldX: 10, worldY: -4 })).toEqual([
    0, 0, 0, 255,
  ])
})
