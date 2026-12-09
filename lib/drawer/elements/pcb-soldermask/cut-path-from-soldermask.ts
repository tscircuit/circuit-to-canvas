import type { CanvasContext } from "../../types"

export function cutPathFromSoldermask(
  ctx: CanvasContext,
  fillRule?: "nonzero" | "evenodd",
): void {
  ctx.save()
  ctx.globalCompositeOperation = "destination-out"
  if (fillRule) {
    ctx.fill(fillRule)
  } else {
    ctx.fill()
  }
  ctx.restore()
}
