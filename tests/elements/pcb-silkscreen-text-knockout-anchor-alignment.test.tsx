import { expect, test } from "bun:test"
import { Circuit } from "@tscircuit/core"
import type { NinePointAnchor } from "circuit-json"
import { Fragment } from "react"
import { getStackedPngSvgComparison } from "../fixtures/getStackedPngSvgComparison"

const ALIGNMENT_LABELS: Array<{
  alignment: NinePointAnchor
  text: string
  x: number
  y: number
}> = [
  { alignment: "top_left", text: "TL", x: -6, y: 3 },
  { alignment: "top_center", text: "TC", x: 0, y: 3 },
  { alignment: "top_right", text: "TR", x: 6, y: 3 },
  { alignment: "center_left", text: "CL", x: -6, y: 0 },
  { alignment: "center", text: "C", x: 0, y: 0 },
  { alignment: "center_right", text: "CR", x: 6, y: 0 },
  { alignment: "bottom_left", text: "BL", x: -6, y: -3 },
  { alignment: "bottom_center", text: "BC", x: 0, y: -3 },
  { alignment: "bottom_right", text: "BR", x: 6, y: -3 },
]

test("knockout silkscreen text anchor alignments - canvas vs SVG", async () => {
  const circuit = new Circuit()
  circuit.add(
    <board width="20mm" height="12mm">
      {/* Each anchor is where a horizontal and a vertical line cross */}
      {[-3, 0, 3].map((y) => (
        <Fragment key={`anchor-row-${y}`}>
          <pcbnoteline
            x1={-9}
            y1={y}
            x2={9}
            y2={y}
            strokeWidth={0.05}
            color="#5ed6ff"
          />
        </Fragment>
      ))}
      {[-6, 0, 6].map((x) => (
        <Fragment key={`anchor-column-${x}`}>
          <pcbnoteline
            x1={x}
            y1={-5}
            x2={x}
            y2={5}
            strokeWidth={0.05}
            color="#5ed6ff"
          />
        </Fragment>
      ))}
      {ALIGNMENT_LABELS.map(({ alignment, text, x, y }) => (
        <Fragment key={alignment}>
          <silkscreentext
            text={text}
            pcbX={x}
            pcbY={y}
            anchorAlignment={alignment}
            fontSize={1}
            isKnockout
          />
        </Fragment>
      ))}
    </board>,
  )

  const stackedPng = await getStackedPngSvgComparison(
    circuit.getCircuitJson(),
    {
      width: 760,
      height: 440,
      viewport: { minX: -9.5, maxX: 9.5, minY: -5.5, maxY: 5.5 },
    },
  )

  await expect(stackedPng).toMatchPngSnapshot(import.meta.path)
})
