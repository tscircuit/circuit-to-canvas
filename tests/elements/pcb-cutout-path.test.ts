import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { PcbBoard, PcbCutout } from "circuit-json"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

test("draws path cutout slots with round caps and clears drill holes", () => {
  const canvas = createCanvas(200, 200)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#000000"
  ctx.fillRect(0, 0, 200, 200)

  const slotCutout: PcbCutout = {
    type: "pcb_cutout",
    pcb_cutout_id: "cutout_slot_0",
    shape: "path",
    slot_width: 2,
    route: [
      { x: -4, y: 0 },
      { x: 4, y: 0 },
    ],
  }

  drawer.setCameraBounds({ minX: -10, maxX: 10, minY: -10, maxY: 10 })
  drawer.drawElements([slotCutout])

  const centerPixel = ctx.getImageData(100, 100, 1, 1).data
  const capPixel = ctx.getImageData(55, 100, 1, 1).data
  const outsidePixel = ctx.getImageData(100, 80, 1, 1).data

  expect(centerPixel[0]).toBeGreaterThan(0)
  expect(capPixel[0]).toBeGreaterThan(0)
  expect(Array.from(outsidePixel.slice(0, 3))).toEqual([0, 0, 0])

  const board: PcbBoard = {
    type: "pcb_board",
    pcb_board_id: "board_0",
    center: { x: 0, y: 0 },
    width: 16,
    height: 16,
    thickness: 1.6,
    num_layers: 2,
    material: "fr4",
  }

  ctx.clearRect(0, 0, 200, 200)
  drawer.drawElements([board, slotCutout], {
    drawBoardMaterial: true,
    clearDrillHoles: true,
  })

  const clearedPixel = ctx.getImageData(100, 100, 1, 1).data
  const boardPixel = ctx.getImageData(100, 50, 1, 1).data
  expect(clearedPixel[3]).toBe(0)
  expect(boardPixel[3]).toBeGreaterThan(0)
})
