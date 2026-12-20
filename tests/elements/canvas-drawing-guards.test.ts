import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { PcbTrace } from "circuit-json"
import { identity } from "transformation-matrix"
import { drawRing } from "../../lib/drawer/elements/pcb-soldermask/copper-pour/draw-ring"
import { collectTraceSegments } from "../../lib/drawer/elements/pcb-trace/collect-trace-segments"
import {
  drawSoldermaskRingForPolygon,
  offsetPolygonPoints,
} from "../../lib/drawer/elements/soldermask-margin"
import { drawCircle } from "../../lib/drawer/shapes/circle"
import { drawOval } from "../../lib/drawer/shapes/oval"
import { getPolygonBounds } from "../../lib/drawer/shapes/text/getPolygonBounds"
import type { CanvasContext } from "../../lib/drawer/types"

test("drawSoldermaskRingForPolygon balances save/restore and does not invert inner polygon on large negative margin", () => {
  let saveDepth = 0
  const fillCalls: string[] = []
  const mockCtx = {
    globalCompositeOperation: "source-over",
    fillStyle: "",
    save: () => {
      saveDepth++
    },
    restore: () => {
      saveDepth--
    },
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    fill: () => {
      fillCalls.push(String(mockCtx.fillStyle))
    },
  } as unknown as CanvasContext

  const square = [
    { x: -1, y: -1 },
    { x: 1, y: -1 },
    { x: 1, y: 1 },
    { x: -1, y: 1 },
  ]

  // Small negative margin: balanced save/restore and both outer + inner fills
  drawSoldermaskRingForPolygon(
    mockCtx,
    square,
    -0.2,
    identity(),
    "green",
    "copper",
  )
  expect(saveDepth).toBe(0)
  expect(fillCalls).toEqual(["green", "copper"])

  // Margin larger than distance from centroid (sqrt(2) ~= 1.414): pad fully covered, no inverted inner fill
  fillCalls.length = 0
  drawSoldermaskRingForPolygon(
    mockCtx,
    square,
    -5,
    identity(),
    "green",
    "copper",
  )
  expect(saveDepth).toBe(0)
  expect(fillCalls).toEqual(["green"])

  // offsetPolygonPoints clamps inward offset to centroid instead of flipping past it
  const clamped = offsetPolygonPoints(square, -5)
  for (const pt of clamped) {
    expect(pt.x).toBeCloseTo(0)
    expect(pt.y).toBeCloseTo(0)
  }
})

test("drawCircle preserves caller lineDash state and guards negative/non-finite radius", () => {
  const canvas = createCanvas(100, 100)
  const ctx = canvas.getContext("2d") as unknown as CanvasContext
  ctx.setLineDash([])

  drawCircle({
    ctx,
    center: { x: 50, y: 50 },
    radius: 10,
    stroke: "red",
    strokeWidth: 2,
    isStrokeDashed: true,
    realToCanvasMat: identity(),
  })
  expect(
    (ctx as unknown as { getLineDash: () => number[] }).getLineDash(),
  ).toEqual([])

  expect(() =>
    drawCircle({
      ctx,
      center: { x: 50, y: 50 },
      radius: -5,
      fill: "red",
      realToCanvasMat: identity(),
    }),
  ).not.toThrow()
})

test("drawOval skips drawing when radii are negative or non-finite", () => {
  let ellipseCalls = 0
  const mockCtx = {
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    beginPath: () => {},
    ellipse: () => {
      ellipseCalls++
    },
    fill: () => {},
    stroke: () => {},
  } as unknown as CanvasContext

  drawOval({
    ctx: mockCtx,
    center: { x: 50, y: 50 },
    radius_x: -5,
    radius_y: 10,
    fill: "blue",
    realToCanvasMat: identity(),
  })
  drawOval({
    ctx: mockCtx,
    center: { x: 50, y: 50 },
    radius_x: Number.NaN,
    radius_y: 10,
    fill: "blue",
    realToCanvasMat: identity(),
  })
  expect(ellipseCalls).toBe(0)
})

test("getPolygonBounds ignores non-finite points and returns null when none are finite", () => {
  expect(
    getPolygonBounds([
      [
        { x: Number.NaN, y: 0 },
        { x: 1, y: 2 },
        { x: 5, y: 8 },
      ],
    ]),
  ).toEqual({ minX: 1, minY: 2, maxX: 5, maxY: 8 })

  expect(
    getPolygonBounds([
      [
        { x: Number.NaN, y: Number.POSITIVE_INFINITY },
        { x: Number.NEGATIVE_INFINITY, y: Number.NaN },
      ],
    ]),
  ).toBeNull()
})

test("drawRing falls back to straight line segment on non-finite bulge", () => {
  const calls: Array<{ op: string; args: number[] }> = []
  const mockCtx = {
    moveTo: (x: number, y: number) =>
      calls.push({ op: "moveTo", args: [x, y] }),
    lineTo: (x: number, y: number) =>
      calls.push({ op: "lineTo", args: [x, y] }),
    arc: (...args: number[]) => calls.push({ op: "arc", args }),
  } as unknown as CanvasContext

  drawRing(
    mockCtx,
    {
      vertices: [
        { x: 0, y: 0, bulge: Number.NaN },
        { x: 10, y: 0, bulge: Number.POSITIVE_INFINITY },
        { x: 10, y: 10 },
      ],
    },
    identity(),
  )

  expect(calls.filter((c) => c.op === "arc")).toHaveLength(0)
  expect(calls.filter((c) => c.op === "lineTo")).toHaveLength(3)
  expect(calls.every((c) => c.args.every(Number.isFinite))).toBe(true)
})

test("collectTraceSegments rejects non-finite wire points and splits segments across invalid points", () => {
  const route = [
    { route_type: "wire", x: 0, y: 0, width: 0.2, layer: "top" },
    { route_type: "wire", x: 5, y: 0, width: 0.2, layer: "top" },
    { route_type: "wire", x: Number.NaN, y: 0, width: 0.2, layer: "top" },
    { route_type: "wire", x: 10, y: 0, width: 0.2, layer: "top" },
    { route_type: "wire", x: 15, y: 0, width: 0.2, layer: "top" },
  ] as unknown as PcbTrace["route"]

  const segments = collectTraceSegments(route)
  expect(segments.map((s) => s.map((p) => p.x))).toEqual([
    [0, 5],
    [10, 15],
  ])
})
