import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import { cju } from "@tscircuit/circuit-json-util"
import type { CircuitJson } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

test("draws rotated_pill and holed polygon pcb_solder_paste apertures", () => {
  const canvas = createCanvas(200, 100)
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = "rgb(0, 0, 0)"
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const circuitJson: CircuitJson = [
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "paste_rotated_pill",
      layer: "top",
      shape: "rotated_pill",
      x: 50,
      y: 50,
      width: 30,
      height: 10,
      radius: 5,
      ccw_rotation: 90,
    },
    {
      type: "pcb_solder_paste",
      pcb_solder_paste_id: "paste_polygon_ring",
      layer: "top",
      shape: "polygon",
      points: [
        { x: 120, y: 20 },
        { x: 180, y: 20 },
        { x: 180, y: 80 },
        { x: 120, y: 80 },
      ],
      holes: [
        [
          { x: 140, y: 40 },
          { x: 160, y: 40 },
          { x: 160, y: 60 },
          { x: 140, y: 60 },
        ],
      ],
    },
  ]

  const drawer = new CircuitToCanvasDrawer(ctx)
  drawer.drawElements(cju(circuitJson).pcb_solder_paste.list(), {
    drawSolderPaste: true,
  })

  const readRgb = (point: { x: number; y: number }): number[] =>
    Array.from(ctx.getImageData(point.x, point.y, 1, 1).data.slice(0, 3))

  expect(readRgb({ x: 50, y: 50 })).toEqual([105, 105, 105])
  expect(readRgb({ x: 50, y: 62 })).toEqual([105, 105, 105])
  expect(readRgb({ x: 62, y: 50 })).toEqual([0, 0, 0])
  expect(readRgb({ x: 130, y: 50 })).toEqual([105, 105, 105])
  expect(readRgb({ x: 150, y: 50 })).toEqual([0, 0, 0])
})
