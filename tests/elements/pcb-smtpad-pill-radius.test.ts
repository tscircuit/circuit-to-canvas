import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement, PcbSmtPad, PcbSolderPaste } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"
import { getStackedPngSvgComparison } from "../fixtures/getStackedPngSvgComparison"

const SIZE = 200
const BOUNDS = { minX: -5, maxX: 5, minY: -5, maxY: 5 }

// 5mm x 3mm pill pad whose corners are only rounded by 0.5mm
const pillPad: PcbSmtPad = {
  type: "pcb_smtpad",
  pcb_smtpad_id: "pad1",
  shape: "pill",
  x: 0,
  y: 0,
  width: 5,
  height: 3,
  radius: 0.5,
  layer: "top",
}

const board: AnyCircuitElement = {
  type: "pcb_board",
  pcb_board_id: "board1",
  center: { x: 0, y: 0 },
  width: 9,
  height: 9,
  thickness: 1.6,
  num_layers: 2,
  material: "fr4",
}

const render = (
  elements: AnyCircuitElement[],
  options: { drawSoldermask?: boolean; drawSolderPaste?: boolean } = {},
) => {
  const canvas = createCanvas(SIZE, SIZE)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#000000"
  ctx.fillRect(0, 0, SIZE, SIZE)
  drawer.setCameraBounds(BOUNDS)
  drawer.drawElements(elements, options)

  /** Color at a board coordinate (mm) */
  return (x: number, y: number) => {
    const px = Math.round(((x - BOUNDS.minX) / 10) * SIZE)
    const py = Math.round(((BOUNDS.maxY - y) / 10) * SIZE)
    const [r, g, b] = ctx.getImageData(px, py, 1, 1).data
    return { r: r!, g: g!, b: b! }
  }
}

const isCopper = (c: { r: number; g: number; b: number }) =>
  c.r > 150 && c.g < 100 && c.b < 100
const isPaste = (c: { r: number; g: number; b: number }) =>
  Math.abs(c.r - 105) < 12 && Math.abs(c.g - 105) < 12 && c.b > 90

const rotate = (x: number, y: number, ccwDegrees: number) => {
  const rad = (ccwDegrees * Math.PI) / 180
  return {
    x: x * Math.cos(rad) - y * Math.sin(rad),
    y: x * Math.sin(rad) + y * Math.cos(rad),
  }
}

// Inside a 5x3 rect with 0.5mm corners, outside a fully rounded 5x3 stadium
const NEAR_CORNER = { x: 2.2, y: 1.2 }
// Outside both shapes, the 0.5mm corner still has to be cut
const CORNER_TIP = { x: 2.45, y: 1.45 }

test("pill smt pad uses its radius for the copper corners", () => {
  const colorAt = render([pillPad])

  expect(isCopper(colorAt(0, 0))).toBe(true)
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      expect(isCopper(colorAt(sx * NEAR_CORNER.x, sy * NEAR_CORNER.y))).toBe(
        true,
      )
      expect(isCopper(colorAt(sx * CORNER_TIP.x, sy * CORNER_TIP.y))).toBe(
        false,
      )
    }
  }
})

test("rotated_pill smt pad uses its radius for the copper corners", () => {
  const colorAt = render([
    { ...pillPad, shape: "rotated_pill", ccw_rotation: 30 },
  ])

  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const near = rotate(sx * NEAR_CORNER.x, sy * NEAR_CORNER.y, 30)
      const tip = rotate(sx * CORNER_TIP.x, sy * CORNER_TIP.y, 30)
      expect(isCopper(colorAt(near.x, near.y))).toBe(true)
      expect(isCopper(colorAt(tip.x, tip.y))).toBe(false)
    }
  }
})

test("pill smt pad with radius of half its height is still a stadium", () => {
  const colorAt = render([{ ...pillPad, radius: 1.5 }])

  expect(isCopper(colorAt(0, 0))).toBe(true)
  expect(isCopper(colorAt(2.4, 0))).toBe(true)
  expect(isCopper(colorAt(NEAR_CORNER.x, NEAR_CORNER.y))).toBe(false)
})

test("soldermask opening of a pill smt pad follows the pad radius", () => {
  const colorAt = render([board, pillPad], { drawSoldermask: true })

  expect(isCopper(colorAt(0, 0))).toBe(true)
  expect(isCopper(colorAt(NEAR_CORNER.x, NEAR_CORNER.y))).toBe(true)
  expect(isCopper(colorAt(CORNER_TIP.x, CORNER_TIP.y))).toBe(false)
})

test("pill smt pad with a drill cutout keeps its radius", () => {
  const colorAt = render([
    pillPad,
    {
      type: "pcb_hole",
      pcb_hole_id: "hole1",
      hole_shape: "circle",
      hole_diameter: 1,
      x: 0,
      y: 0,
    },
  ])

  expect(isCopper(colorAt(0, 0))).toBe(false)
  expect(isCopper(colorAt(NEAR_CORNER.x, NEAR_CORNER.y))).toBe(true)
  expect(isCopper(colorAt(CORNER_TIP.x, CORNER_TIP.y))).toBe(false)
})

test("pill solder paste uses its radius", () => {
  const paste: PcbSolderPaste = {
    type: "pcb_solder_paste",
    pcb_solder_paste_id: "paste1",
    shape: "pill",
    x: 0,
    y: 0,
    width: 5,
    height: 3,
    radius: 0.5,
    layer: "top",
  }
  const colorAt = render([paste], { drawSolderPaste: true })

  expect(isPaste(colorAt(0, 0))).toBe(true)
  expect(isPaste(colorAt(NEAR_CORNER.x, NEAR_CORNER.y))).toBe(true)
  expect(isPaste(colorAt(CORNER_TIP.x, CORNER_TIP.y))).toBe(false)
})

test("draw pill smt pads with partial radius like circuit-to-svg", async () => {
  const circuitJson: AnyCircuitElement[] = [
    { ...board, width: 18, height: 12 },
    { ...pillPad, pcb_smtpad_id: "partial", x: -4.5, y: 3 },
    { ...pillPad, pcb_smtpad_id: "stadium", x: 4.5, y: 3, radius: 1.5 },
    {
      ...pillPad,
      pcb_smtpad_id: "rotated_partial",
      shape: "rotated_pill",
      ccw_rotation: 30,
      x: -4.5,
      y: -2.5,
    },
    {
      ...pillPad,
      pcb_smtpad_id: "tall_partial",
      x: 4.5,
      y: -2.5,
      width: 3,
      height: 5,
      radius: 1,
    },
  ]

  const stackedPng = await getStackedPngSvgComparison(circuitJson, {
    width: 400,
    height: 300,
    viewport: { minX: -10, maxX: 10, minY: -7.5, maxY: 7.5 },
  })

  await expect(stackedPng).toMatchPngSnapshot(import.meta.path)
})
