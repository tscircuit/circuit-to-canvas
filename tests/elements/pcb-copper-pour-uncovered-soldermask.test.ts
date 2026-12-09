import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { AnyCircuitElement, PcbCopperPour } from "circuit-json"
import { applyToPoint, type Matrix } from "transformation-matrix"
import { CircuitToCanvasDrawer } from "../../lib/drawer"

function samplePixel(
  ctx: ReturnType<ReturnType<typeof createCanvas>["getContext"]>,
  realToCanvasMat: Matrix,
  x: number,
  y: number,
): [number, number, number, number] {
  const [cx, cy] = applyToPoint(realToCanvasMat, [x, y])
  const data = ctx.getImageData(Math.round(cx), Math.round(cy), 1, 1).data
  return [data[0] ?? 0, data[1] ?? 0, data[2] ?? 0, data[3] ?? 0]
}

test("uncovered copper pours cut openings in top soldermask for rect, polygon, and brep shapes", async () => {
  const canvas = createCanvas(900, 460)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#1a1a1a"
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_board",
      pcb_board_id: "board_uncovered_pours",
      center: { x: 0, y: 0 },
      width: 28,
      height: 13,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
    },
    {
      type: "pcb_copper_pour",
      pcb_copper_pour_id: "pour_uncovered_rect",
      shape: "rect",
      layer: "top",
      center: { x: -9.5, y: 1 },
      width: 4.4,
      height: 3.6,
      rotation: 20,
      covered_with_solder_mask: false,
    },
    {
      type: "pcb_copper_pour",
      pcb_copper_pour_id: "pour_uncovered_polygon",
      shape: "polygon",
      layer: "top",
      points: [
        { x: -5.4, y: -1.0 },
        { x: -1.0, y: -1.0 },
        { x: -1.4, y: 2.8 },
        { x: -3.2, y: 3.4 },
        { x: -5.0, y: 2.6 },
      ],
      covered_with_solder_mask: false,
    },
    {
      type: "pcb_copper_pour",
      pcb_copper_pour_id: "pour_uncovered_brep",
      shape: "brep",
      layer: "top",
      brep_shape: {
        outer_ring: {
          vertices: [
            { x: 1.0, y: -1.2 },
            { x: 5.4, y: -1.2 },
            { x: 5.4, y: 3.2 },
            { x: 1.0, y: 3.2 },
          ],
        },
        inner_rings: [
          {
            vertices: [
              { x: 2.4, y: 1.0, bulge: 1 },
              { x: 4.0, y: 1.0, bulge: 1 },
            ],
          },
        ],
      },
      covered_with_solder_mask: false,
    },
    {
      type: "pcb_copper_pour",
      pcb_copper_pour_id: "pour_covered_control",
      shape: "rect",
      layer: "top",
      center: { x: 9.5, y: 1 },
      width: 4.4,
      height: 3.6,
      covered_with_solder_mask: true,
    },
    {
      type: "pcb_trace",
      pcb_trace_id: "trace_entering_uncovered_pour",
      route: [
        { route_type: "wire", x: -13.0, y: 1.0, width: 0.7, layer: "top" },
        { route_type: "wire", x: -9.5, y: 1.0, width: 0.7, layer: "top" },
      ],
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "label_rect",
      font: "tscircuit2024",
      font_size: 0.55,
      text: "rect uncovered",
      anchor_position: { x: -9.5, y: -3.6 },
      anchor_alignment: "center",
      layer: "top",
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "label_polygon",
      font: "tscircuit2024",
      font_size: 0.55,
      text: "polygon uncovered",
      anchor_position: { x: -3.2, y: -3.6 },
      anchor_alignment: "center",
      layer: "top",
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "label_brep",
      font: "tscircuit2024",
      font_size: 0.55,
      text: "brep uncovered",
      anchor_position: { x: 3.2, y: -3.6 },
      anchor_alignment: "center",
      layer: "top",
    },
    {
      type: "pcb_note_text",
      pcb_note_text_id: "label_covered",
      font: "tscircuit2024",
      font_size: 0.55,
      text: "rect covered",
      anchor_position: { x: 9.5, y: -3.6 },
      anchor_alignment: "center",
      layer: "top",
    },
  ]

  drawer.setCameraBounds({ minX: -15, maxX: 15, minY: -7.5, maxY: 7.5 })
  drawer.drawElements(elements, {
    drawBoardMaterial: true,
    drawSoldermask: true,
    drawSoldermaskTop: true,
  })

  const rectCenter = samplePixel(ctx, drawer.realToCanvasMat, -9.5, 1.0)
  const rectRotatedCornerInside = samplePixel(
    ctx,
    drawer.realToCanvasMat,
    -8.1,
    3.0,
  )
  const rectUnrotatedCornerOutside = samplePixel(
    ctx,
    drawer.realToCanvasMat,
    -7.5,
    2.6,
  )
  const traceOutsidePour = samplePixel(ctx, drawer.realToCanvasMat, -12.6, 1.0)
  const polygonInside = samplePixel(ctx, drawer.realToCanvasMat, -3.2, 1.0)
  const brepCopper = samplePixel(ctx, drawer.realToCanvasMat, 1.6, 1.0)
  const brepInnerHole = samplePixel(ctx, drawer.realToCanvasMat, 3.2, 1.0)
  const coveredControl = samplePixel(ctx, drawer.realToCanvasMat, 9.5, 1.0)
  const bareBoard = samplePixel(ctx, drawer.realToCanvasMat, 0.0, 4.8)

  // Uncovered top copper pours expose top copper blended over substrate (~rgb(200, 107, 81)).
  expect(rectCenter[0]).toBeGreaterThanOrEqual(195)
  expect(rectCenter[1]).toBeGreaterThanOrEqual(100)
  expect(rectCenter[1]).toBeLessThanOrEqual(115)
  expect(rectCenter[2]).toBeLessThanOrEqual(90)

  // Rotated rect opening honors ccw rotation: inside rotated corner is exposed,
  // while a point only inside the unrotated bounding box remains masked.
  expect(rectRotatedCornerInside[0]).toBeGreaterThanOrEqual(195)
  expect(rectRotatedCornerInside[1]).toBeGreaterThanOrEqual(100)
  expect(rectRotatedCornerInside[1]).toBeLessThanOrEqual(115)
  expect(rectRotatedCornerInside[2]).toBeLessThanOrEqual(90)
  expect(rectUnrotatedCornerOutside).toEqual([12, 55, 33, 255])

  expect(polygonInside[0]).toBeGreaterThanOrEqual(195)
  expect(polygonInside[1]).toBeGreaterThanOrEqual(100)
  expect(polygonInside[1]).toBeLessThanOrEqual(115)
  expect(polygonInside[2]).toBeLessThanOrEqual(90)

  expect(brepCopper[0]).toBeGreaterThanOrEqual(195)
  expect(brepCopper[1]).toBeGreaterThanOrEqual(100)
  expect(brepCopper[1]).toBeLessThanOrEqual(115)
  expect(brepCopper[2]).toBeLessThanOrEqual(90)

  // The inner_ring void of the uncovered brep pour stays covered by board soldermask.
  expect(brepInnerHole).toEqual([12, 55, 33, 255])

  // Trace outside the uncovered pour and the covered control pour stay soldermask-over-copper.
  expect(traceOutsidePour).toEqual([52, 135, 73, 255])
  expect(coveredControl).toEqual([52, 135, 73, 255])

  // Bare board outside pours stays board soldermask.
  expect(bareBoard).toEqual([12, 55, 33, 255])

  await expect(canvas.toBuffer("image/png")).toMatchPngSnapshot(
    import.meta.path,
  )
})

test("uncovered bottom copper pours cut bottom soldermask and omitted flag defaults to covered", () => {
  const canvas = createCanvas(600, 300)
  const ctx = canvas.getContext("2d")
  const drawer = new CircuitToCanvasDrawer(ctx)

  ctx.fillStyle = "#1a1a1a"
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const omittedFlagPour = {
    type: "pcb_copper_pour",
    pcb_copper_pour_id: "pour_bottom_omitted_flag",
    shape: "rect",
    layer: "bottom",
    center: { x: 5, y: 0 },
    width: 4,
    height: 4,
  } as unknown as PcbCopperPour

  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_board",
      pcb_board_id: "board_bottom_uncovered",
      center: { x: 0, y: 0 },
      width: 22,
      height: 10,
      thickness: 1.6,
      num_layers: 2,
      material: "fr4",
    },
    {
      type: "pcb_copper_pour",
      pcb_copper_pour_id: "pour_bottom_uncovered_brep",
      shape: "brep",
      layer: "bottom",
      brep_shape: {
        outer_ring: {
          vertices: [
            { x: -8, y: -2.5 },
            { x: -3, y: -2.5 },
            { x: -3, y: 2.5 },
            { x: -8, y: 2.5 },
          ],
        },
        inner_rings: [
          {
            vertices: [
              { x: -6.3, y: -0.8 },
              { x: -4.7, y: -0.8 },
              { x: -4.7, y: 0.8 },
              { x: -6.3, y: 0.8 },
            ],
          },
        ],
      },
      covered_with_solder_mask: false,
    },
    {
      type: "pcb_copper_pour",
      pcb_copper_pour_id: "pour_top_uncovered_ignored_on_bottom",
      shape: "rect",
      layer: "top",
      center: { x: 0, y: 0 },
      width: 3,
      height: 3,
      covered_with_solder_mask: false,
    },
    omittedFlagPour,
  ]

  drawer.setCameraBounds({ minX: -11, maxX: 11, minY: -5.5, maxY: 5.5 })
  drawer.drawElements(elements, {
    layers: ["bottom_copper"],
    drawBoardMaterial: false,
    copperPourOpacity: 1,
    drawSoldermask: true,
    drawSoldermaskTop: false,
    drawSoldermaskBottom: true,
  })

  const bottomCopperRing = samplePixel(ctx, drawer.realToCanvasMat, -7.2, 0)
  const bottomInnerHole = samplePixel(ctx, drawer.realToCanvasMat, -5.5, 0)
  const topIgnoredOnBottom = samplePixel(ctx, drawer.realToCanvasMat, 0, 0)
  const bottomOmittedFlag = samplePixel(ctx, drawer.realToCanvasMat, 5, 0)

  // Uncovered bottom brep pour exposes bottom copper (rgb(77, 127, 196)) while keeping inner_ring masked.
  expect(bottomCopperRing).toEqual([77, 127, 196, 255])
  expect(bottomInnerHole).toEqual([12, 55, 33, 255])

  // Top uncovered pour must not cut an opening in the bottom soldermask.
  expect(topIgnoredOnBottom).toEqual([12, 55, 33, 255])

  // Omitted covered_with_solder_mask defaults to covered (matching circuit-json & circuit-to-svg).
  expect(bottomOmittedFlag).toEqual([52, 135, 73, 255])
})
