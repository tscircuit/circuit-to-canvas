import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import { applyToPoint } from "transformation-matrix"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

const isNonBackground = (
  data: Uint8Array | Uint8ClampedArray,
  idx: number,
  bg: [number, number, number],
) =>
  Math.abs((data[idx] ?? 0) - bg[0]) > 12 ||
  Math.abs((data[idx + 1] ?? 0) - bg[1]) > 12 ||
  Math.abs((data[idx + 2] ?? 0) - bg[2]) > 12

function sampleBoardPixelNonBackground(
  drawer: CircuitToCanvasDrawer,
  data: Uint8ClampedArray,
  width: number,
  boardX: number,
  boardY: number,
  bg: [number, number, number],
): boolean {
  const [cx, cy] = applyToPoint(drawer.realToCanvasMat, [boardX, boardY])
  const px = Math.round(cx)
  const py = Math.round(cy)
  const idx = (py * width + px) * 4
  return isNonBackground(data, idx, bg)
}

test("BRep positive and negative bulge arcs bend outward/inward matching CCW convention", () => {
  const width = 240
  const height = 240
  const bg: [number, number, number] = [0, 0, 0]

  // 1. Positive minor-arc bulge (+0.5) on bottom edge (-3,-2) -> (3,-2) curves outward to y = -3.5
  {
    const canvas = createCanvas(width, height)
    const ctx = canvas.getContext("2d")
    ctx.fillStyle = "#000000"
    ctx.fillRect(0, 0, width, height)
    const drawer = new CircuitToCanvasDrawer(ctx)
    drawer.setCameraBounds({ minX: -8, maxX: 8, minY: -8, maxY: 8 })
    drawer.drawElements([
      {
        type: "pcb_copper_pour",
        pcb_copper_pour_id: "pour_pos_bulge",
        shape: "brep",
        layer: "top",
        covered_with_solder_mask: false,
        brep_shape: {
          outer_ring: {
            vertices: [
              { x: -3, y: -2, bulge: 0.5 },
              { x: 3, y: -2 },
              { x: 3, y: 2 },
              { x: -3, y: 2 },
            ],
          },
          inner_rings: [],
        },
      },
    ])
    const pixels = ctx.getImageData(0, 0, width, height).data
    expect(
      sampleBoardPixelNonBackground(drawer, pixels, width, 0, -3.1, bg),
    ).toBe(true)
    expect(
      sampleBoardPixelNonBackground(drawer, pixels, width, 0, -4.2, bg),
    ).toBe(false)
  }

  // 2. Negative minor-arc bulge (-0.5) on bottom edge curves inward into the rectangle (notch up to y = -0.5)
  {
    const canvas = createCanvas(width, height)
    const ctx = canvas.getContext("2d")
    ctx.fillStyle = "#000000"
    ctx.fillRect(0, 0, width, height)
    const drawer = new CircuitToCanvasDrawer(ctx)
    drawer.setCameraBounds({ minX: -8, maxX: 8, minY: -8, maxY: 8 })
    drawer.drawElements([
      {
        type: "pcb_copper_pour",
        pcb_copper_pour_id: "pour_neg_bulge",
        shape: "brep",
        layer: "top",
        covered_with_solder_mask: false,
        brep_shape: {
          outer_ring: {
            vertices: [
              { x: -3, y: -2, bulge: -0.5 },
              { x: 3, y: -2 },
              { x: 3, y: 2 },
              { x: -3, y: 2 },
            ],
          },
          inner_rings: [],
        },
      },
    ])
    const pixels = ctx.getImageData(0, 0, width, height).data
    expect(
      sampleBoardPixelNonBackground(drawer, pixels, width, 0, -1.0, bg),
    ).toBe(false)
    expect(
      sampleBoardPixelNonBackground(drawer, pixels, width, 0, 0.5, bg),
    ).toBe(true)
  }

  // 3. Major-arc positive bulge (+1.5) curves outward by sagitta 4.5mm down to y = -6.5
  {
    const canvas = createCanvas(width, height)
    const ctx = canvas.getContext("2d")
    ctx.fillStyle = "#000000"
    ctx.fillRect(0, 0, width, height)
    const drawer = new CircuitToCanvasDrawer(ctx)
    drawer.setCameraBounds({ minX: -8, maxX: 8, minY: -8, maxY: 8 })
    drawer.drawElements([
      {
        type: "pcb_copper_pour",
        pcb_copper_pour_id: "pour_major_bulge",
        shape: "brep",
        layer: "top",
        covered_with_solder_mask: false,
        brep_shape: {
          outer_ring: {
            vertices: [
              { x: -3, y: -2, bulge: 1.5 },
              { x: 3, y: -2 },
              { x: 3, y: 2 },
              { x: -3, y: 2 },
            ],
          },
          inner_rings: [],
        },
      },
    ])
    const pixels = ctx.getImageData(0, 0, width, height).data
    expect(
      sampleBoardPixelNonBackground(drawer, pixels, width, 0, -5.8, bg),
    ).toBe(true)
    expect(
      sampleBoardPixelNonBackground(drawer, pixels, width, 0, -7.2, bg),
    ).toBe(false)
  }

  // 4. Soldermask-covered BRep copper pour uses the same CCW bulge orientation
  {
    const canvas = createCanvas(width, height)
    const ctx = canvas.getContext("2d")
    ctx.fillStyle = "#000000"
    ctx.fillRect(0, 0, width, height)
    const drawer = new CircuitToCanvasDrawer(ctx)
    drawer.setCameraBounds({ minX: -8, maxX: 8, minY: -8, maxY: 8 })
    drawer.drawElements(
      [
        {
          type: "pcb_board",
          pcb_board_id: "b1",
          center: { x: 0, y: 0 },
          width: 14,
          height: 14,
          thickness: 1.6,
          num_layers: 2,
          material: "fr4",
        },
        {
          type: "pcb_copper_pour",
          pcb_copper_pour_id: "pour_covered_bulge",
          shape: "brep",
          layer: "top",
          covered_with_solder_mask: true,
          brep_shape: {
            outer_ring: {
              vertices: [
                { x: -3, y: -2, bulge: 0.5 },
                { x: 3, y: -2 },
                { x: 3, y: 2 },
                { x: -3, y: 2 },
              ],
            },
            inner_rings: [],
          },
        },
      ],
      { drawSoldermask: true },
    )
    const pixels = ctx.getImageData(0, 0, width, height).data
    const [outX, outY] = applyToPoint(drawer.realToCanvasMat, [0, -5.0])
    const boardBgIdx = (Math.round(outY) * width + Math.round(outX)) * 4
    const boardBg: [number, number, number] = [
      pixels[boardBgIdx] ?? 0,
      pixels[boardBgIdx + 1] ?? 0,
      pixels[boardBgIdx + 2] ?? 0,
    ]
    expect(
      sampleBoardPixelNonBackground(drawer, pixels, width, 0, -3.1, boardBg),
    ).toBe(true)
  }
})
