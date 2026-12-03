import { expect, test } from "bun:test"
import { createCanvas } from "@napi-rs/canvas"
import type { PcbPlatedHole, PcbTrace, PcbVia } from "circuit-json"
import { identity } from "transformation-matrix"
import { processTraceSoldermask } from "../../lib/drawer/elements/pcb-soldermask/trace"
import { drawPcbTrace } from "../../lib/drawer/elements/pcb-trace/pcb-trace"
import { DEFAULT_PCB_COLOR_MAP } from "../../lib/drawer/types"

test("cut copper trace at via destination drill", () => {
  const canvas = createCanvas(120, 100)
  const ctx = canvas.getContext("2d")

  ctx.fillStyle = "rgb(16, 16, 16)"
  ctx.fillRect(0, 0, 120, 100)

  const trace: PcbTrace = {
    type: "pcb_trace",
    pcb_trace_id: "trace_with_via_destination",
    route: [
      { route_type: "wire", x: 20, y: 50, width: 18, layer: "top" },
      { route_type: "wire", x: 90, y: 50, width: 18, layer: "top" },
    ],
  }

  const via: PcbVia = {
    type: "pcb_via",
    pcb_via_id: "via_destination",
    x: 90,
    y: 50,
    outer_diameter: 24,
    hole_diameter: 10,
    layers: ["top", "bottom"],
  }

  drawPcbTrace({
    ctx,
    trace,
    realToCanvasMat: identity(),
    colorMap: DEFAULT_PCB_COLOR_MAP,
    vias: [via],
    platedHoles: [],
  })

  const [r, g, b, a] = ctx.getImageData(90, 50, 1, 1).data
  expect(r).toBe(0)
  expect(g).toBe(0)
  expect(b).toBe(0)
  expect(a).toBe(0)
})

test("cut soldermask trace at plated-hole destination drill", () => {
  const canvas = createCanvas(120, 100)
  const ctx = canvas.getContext("2d")

  ctx.fillStyle = "rgb(16, 16, 16)"
  ctx.fillRect(0, 0, 120, 100)

  const trace: PcbTrace = {
    type: "pcb_trace",
    pcb_trace_id: "trace_with_plated_destination",
    route: [
      { route_type: "wire", x: 20, y: 50, width: 18, layer: "top" },
      { route_type: "wire", x: 90, y: 50, width: 18, layer: "top" },
    ],
  }

  const platedHole: PcbPlatedHole = {
    type: "pcb_plated_hole",
    pcb_plated_hole_id: "plated_destination",
    shape: "circle",
    x: 90,
    y: 50,
    outer_diameter: 24,
    hole_diameter: 10,
    layers: ["top", "bottom"],
  }

  processTraceSoldermask({
    ctx,
    trace,
    realToCanvasMat: identity(),
    soldermaskOverCopperColor: "rgb(52, 135, 73)",
    layer: "top",
    vias: [],
    platedHoles: [platedHole],
  })

  const [r, g, b, a] = ctx.getImageData(90, 50, 1, 1).data
  expect(r).toBe(0)
  expect(g).toBe(0)
  expect(b).toBe(0)
  expect(a).toBe(0)
})

test("cut copper and soldermask trace starting at a via or leaving a layer-change via", () => {
  const copperCanvas = createCanvas(140, 100)
  const copperCtx = copperCanvas.getContext("2d")
  copperCtx.fillStyle = "rgb(16, 16, 16)"
  copperCtx.fillRect(0, 0, 140, 100)

  const trace: PcbTrace = {
    type: "pcb_trace",
    pcb_trace_id: "trace_leaving_via_on_bottom",
    route: [
      { route_type: "wire", x: 20, y: 50, width: 18, layer: "top" },
      { route_type: "wire", x: 60, y: 50, width: 18, layer: "top" },
      {
        route_type: "via",
        x: 60,
        y: 50,
        from_layer: "top",
        to_layer: "bottom",
      },
      { route_type: "wire", x: 60, y: 50, width: 18, layer: "bottom" },
      { route_type: "wire", x: 120, y: 50, width: 18, layer: "bottom" },
    ],
  }

  const via: PcbVia = {
    type: "pcb_via",
    pcb_via_id: "via_transition",
    x: 60,
    y: 50,
    outer_diameter: 24,
    hole_diameter: 10,
    layers: ["top", "bottom"],
  }

  drawPcbTrace({
    ctx: copperCtx,
    trace,
    realToCanvasMat: identity(),
    colorMap: DEFAULT_PCB_COLOR_MAP,
    vias: [via],
    platedHoles: [],
    layer: "bottom",
  })

  const [cr, cg, cb, ca] = copperCtx.getImageData(60, 50, 1, 1).data
  expect([cr, cg, cb, ca]).toEqual([0, 0, 0, 0])

  const maskCanvas = createCanvas(140, 100)
  const maskCtx = maskCanvas.getContext("2d")
  maskCtx.fillStyle = "rgb(16, 16, 16)"
  maskCtx.fillRect(0, 0, 140, 100)

  processTraceSoldermask({
    ctx: maskCtx,
    trace,
    realToCanvasMat: identity(),
    soldermaskOverCopperColor: "rgb(52, 135, 73)",
    layer: "bottom",
    vias: [via],
    platedHoles: [],
  })

  const [mr, mg, mb, ma] = maskCtx.getImageData(60, 50, 1, 1).data
  expect([mr, mg, mb, ma]).toEqual([0, 0, 0, 0])
})

test("cut copper and soldermask trace at offset-drill plated hole", () => {
  const canvas = createCanvas(140, 100)
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = "rgb(16, 16, 16)"
  ctx.fillRect(0, 0, 140, 100)

  // Trace terminates at the plated-hole pad center (90, 50), while the drill is offset to (96, 50)
  const trace: PcbTrace = {
    type: "pcb_trace",
    pcb_trace_id: "trace_to_offset_plated_hole",
    route: [
      { route_type: "wire", x: 90, y: 50, width: 20, layer: "top" },
      { route_type: "wire", x: 20, y: 50, width: 20, layer: "top" },
    ],
  }

  const offsetPlatedHole: PcbPlatedHole = {
    type: "pcb_plated_hole",
    pcb_plated_hole_id: "plated_offset",
    shape: "circular_hole_with_rect_pad",
    hole_shape: "circle",
    pad_shape: "rect",
    x: 90,
    y: 50,
    rect_pad_width: 30,
    rect_pad_height: 24,
    hole_diameter: 10,
    hole_offset_x: 6,
    hole_offset_y: 0,
    layers: ["top", "bottom"],
  }

  processTraceSoldermask({
    ctx,
    trace,
    realToCanvasMat: identity(),
    soldermaskOverCopperColor: "rgb(52, 135, 73)",
    layer: "top",
    vias: [],
    platedHoles: [offsetPlatedHole],
  })

  // Offset drill center at (96, 50) must be punched out cleanly
  const [r, g, b, a] = ctx.getImageData(96, 50, 1, 1).data
  expect([r, g, b, a]).toEqual([0, 0, 0, 0])
})
