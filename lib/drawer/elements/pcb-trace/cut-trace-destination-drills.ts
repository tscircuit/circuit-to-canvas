import { getWireTaperSegments } from "./get-wire-taper-polygon"
import type { LayerRef, PcbPlatedHole, PcbTrace, PcbVia } from "circuit-json"
import type { Matrix } from "transformation-matrix"
import { drawCircle } from "../../shapes/circle"
import { drawOval } from "../../shapes/oval"
import { drawPill } from "../../shapes/pill"
import type { CanvasContext } from "../../types"
import { collectTraceSegments } from "./collect-trace-segments"
import { getPlatedHoleDrillCutout } from "../helper-functions/pcb-smtpad-drill-cutouts"

const COORD_EPSILON = 1e-6

interface TraceDrillCutoutCircle {
  shape: "circle"
  x: number
  y: number
  radius: number
}

interface TraceDrillCutoutOval {
  shape: "oval"
  x: number
  y: number
  radiusX: number
  radiusY: number
  rotation?: number
}

interface TraceDrillCutoutPill {
  shape: "pill"
  x: number
  y: number
  width: number
  height: number
  rotation?: number
}

type TraceDrillCutout =
  | TraceDrillCutoutCircle
  | TraceDrillCutoutOval
  | TraceDrillCutoutPill

export function cutTraceDestinationsAtDrills(params: {
  ctx: CanvasContext
  trace: PcbTrace
  realToCanvasMat: Matrix
  vias: PcbVia[]
  platedHoles: PcbPlatedHole[]
  layer?: LayerRef
}): void {
  const { ctx, trace, realToCanvasMat, vias, platedHoles, layer } = params
  if (!trace.route || trace.route.length === 0) return

  const segments = collectTraceSegments(trace.route)
  for (const point of getWireTaperSegments(trace.route)) {
    for (const end of [point.start, point.end]) {
      segments.push([
        {
          route_type: "wire",
          ...end,
          layer: point.layer,
          width: point.end_width,
        },
      ])
    }
  }
  if (segments.length === 0) return

  const cutouts = new Map<string, TraceDrillCutout>()

  for (const segment of segments) {
    const segmentLayer = segment[0]?.layer
    if (!segmentLayer) continue
    if (layer && segmentLayer !== layer) continue

    for (const point of segment) {
      for (const via of vias) {
        if (
          via.layers &&
          Array.isArray(via.layers) &&
          !via.layers.includes(segmentLayer)
        ) {
          continue
        }
        if (!isSamePoint(point.x, point.y, via.x, via.y)) continue

        const radius = via.hole_diameter / 2
        if (radius <= 0) continue

        const cutout: TraceDrillCutoutCircle = {
          shape: "circle",
          x: via.x,
          y: via.y,
          radius,
        }
        cutouts.set(getCutoutKey(cutout), cutout)
      }

      for (const platedHole of platedHoles) {
        if (
          platedHole.layers &&
          Array.isArray(platedHole.layers) &&
          !platedHole.layers.includes(segmentLayer)
        ) {
          continue
        }

        const cutout = getPlatedHoleDrillCutout(platedHole)
        if (!cutout) continue
        if (
          !isSamePoint(point.x, point.y, cutout.x, cutout.y) &&
          !isSamePoint(point.x, point.y, platedHole.x, platedHole.y)
        ) {
          continue
        }

        cutouts.set(getCutoutKey(cutout), cutout)
      }
    }
  }

  if (cutouts.size === 0) return

  ctx.save()
  ctx.globalCompositeOperation = "destination-out"

  for (const cutout of cutouts.values()) {
    if (cutout.shape === "circle") {
      drawCircle({
        ctx,
        center: { x: cutout.x, y: cutout.y },
        radius: cutout.radius,
        fill: "#000",
        realToCanvasMat,
      })
      continue
    }

    if (cutout.shape === "oval") {
      drawOval({
        ctx,
        center: { x: cutout.x, y: cutout.y },
        radius_x: cutout.radiusX,
        radius_y: cutout.radiusY,
        fill: "#000",
        realToCanvasMat,
        rotation: cutout.rotation,
      })
      continue
    }

    drawPill({
      ctx,
      center: { x: cutout.x, y: cutout.y },
      width: cutout.width,
      height: cutout.height,
      fill: "#000",
      realToCanvasMat,
      rotation: cutout.rotation,
    })
  }

  ctx.restore()
}

function isSamePoint(x1: number, y1: number, x2: number, y2: number): boolean {
  return (
    Math.abs(x1 - x2) <= COORD_EPSILON && Math.abs(y1 - y2) <= COORD_EPSILON
  )
}

function getCutoutKey(cutout: TraceDrillCutout): string {
  if (cutout.shape === "circle") {
    return `circle:${cutout.x}:${cutout.y}:${cutout.radius}`
  }
  if (cutout.shape === "oval") {
    return `oval:${cutout.x}:${cutout.y}:${cutout.radiusX}:${cutout.radiusY}:${cutout.rotation ?? 0}`
  }
  return `pill:${cutout.x}:${cutout.y}:${cutout.width}:${cutout.height}:${cutout.rotation ?? 0}`
}
