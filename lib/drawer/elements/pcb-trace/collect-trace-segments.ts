import { hasWireTaper } from "./get-wire-taper-polygon"
import type { LayerRef, PcbTrace, PcbTraceRoutePointWire } from "circuit-json"

// Splits a trace route into contiguous wire segments by layer.
export function collectTraceSegments(
  route: PcbTrace["route"],
): PcbTraceRoutePointWire[][] {
  const segments: PcbTraceRoutePointWire[][] = []
  let current: PcbTraceRoutePointWire[] = []
  let currentLayer: LayerRef | null = null

  for (const routePoint of route ?? []) {
    if (!routePoint || routePoint.route_type !== "wire") {
      if (current.length >= 2) segments.push(current)
      current = []
      currentLayer = null
      continue
    }

    const layer: LayerRef | null = routePoint.layer ?? currentLayer

    const x = routePoint.x
    const y = routePoint.y
    if (
      !layer ||
      typeof x !== "number" ||
      typeof y !== "number" ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      typeof routePoint.width !== "number" ||
      !Number.isFinite(routePoint.width)
    ) {
      if (current.length >= 2) segments.push(current)
      current = []
      currentLayer = null
      continue
    }

    if (currentLayer && layer !== currentLayer) {
      if (current.length >= 2) segments.push(current)
      current = []
    }

    currentLayer = layer
    current.push(routePoint)
    if (hasWireTaper(routePoint)) {
      // Keep the incoming ordinary segment, but split before the tapered one.
      if (current.length >= 2) segments.push(current)
      current = []
      currentLayer = null
    }
  }

  if (current.length >= 2) segments.push(current)
  return segments
}
