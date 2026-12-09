import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement, PcbCopperPour } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"
import { getStackedPngSvgComparison } from "../fixtures/getStackedPngSvgComparison"

const board: AnyCircuitElement = {
  type: "pcb_board",
  pcb_board_id: "board",
  center: { x: 0, y: 0 },
  width: 20,
  height: 12,
  thickness: 1.6,
  num_layers: 2,
  material: "fr4",
}

// Both outer rings are counterclockwise. A positive bulge is a
// counterclockwise arc, so it pushes the bottom edge outward (convex) and a
// negative bulge pulls it inward (concave), matching circuit-to-svg.
const pours: PcbCopperPour[] = [
  {
    type: "pcb_copper_pour",
    pcb_copper_pour_id: "positive_bulge",
    shape: "brep",
    layer: "top",
    source_net_id: "net1",
    covered_with_solder_mask: true,
    brep_shape: {
      outer_ring: {
        vertices: [
          { x: -8, y: 0, bulge: 0.5 },
          { x: -2, y: 0 },
          { x: -2, y: 4 },
          { x: -8, y: 4 },
        ],
      },
      inner_rings: [],
    },
  },
  {
    type: "pcb_copper_pour",
    pcb_copper_pour_id: "negative_bulge",
    shape: "brep",
    layer: "top",
    source_net_id: "net1",
    covered_with_solder_mask: true,
    brep_shape: {
      outer_ring: {
        vertices: [
          { x: 2, y: 0, bulge: -0.5 },
          { x: 8, y: 0 },
          { x: 8, y: 4 },
          { x: 2, y: 4 },
        ],
      },
      inner_rings: [],
    },
  },
]

const renderPixels = (
  elements: AnyCircuitElement[],
  drawSoldermask: boolean,
) => {
  const canvas = createCanvas(200, 120)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)
  drawer.setCameraBounds({ minX: -10, maxX: 10, minY: -6, maxY: 6 })
  drawer.drawElements(elements, { drawSoldermask })
  return (x: number, y: number) => {
    // Real coordinates to canvas pixels (10 px per mm, y up).
    const px = Math.round((x + 10) * 10)
    const py = Math.round((6 - y) * 10)
    return Array.from(ctx.getImageData(px, py, 1, 1).data)
  }
}

test("brep copper pour bulges follow the counterclockwise arc convention", async () => {
  for (const drawSoldermask of [false, true]) {
    const boardOnly = renderPixels([board], drawSoldermask)
    const withPours = renderPixels([board, ...pours], drawSoldermask)

    // Positive bulge: the arc dips 1.5mm below the chord at y=0.
    expect(withPours(-5, -1)).not.toEqual(boardOnly(-5, -1))
    expect(withPours(-5, 0.5)).not.toEqual(boardOnly(-5, 0.5))
    // Negative bulge: the arc rises 1.5mm above the chord, leaving a notch.
    expect(withPours(5, 1)).toEqual(boardOnly(5, 1))
    expect(withPours(5, -1)).toEqual(boardOnly(5, -1))
    expect(withPours(5, 3)).not.toEqual(boardOnly(5, 3))
  }

  const stackedPng = await getStackedPngSvgComparison([board, ...pours], {
    width: 400,
    height: 500,
    drawSoldermask: true,
  })
  await expect(stackedPng).toMatchPngSnapshot(import.meta.path)
})
