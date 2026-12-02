import { expect, test } from "bun:test"
import { Circuit } from "@tscircuit/core"
import { Fragment } from "react"
import { getStackedPngSvgComparison } from "../fixtures/getStackedPngSvgComparison"

test("rotated and bottom-layer knockout silkscreen text - canvas vs SVG", async () => {
  const circuit = new Circuit()
  circuit.add(
    <board width="18mm" height="16mm">
      {/* Each anchor is where a horizontal and a vertical line cross */}
      {[-3, 3].map((y) => (
        <Fragment key={`anchor-row-${y}`}>
          <pcbnoteline
            x1={-8}
            y1={y}
            x2={8}
            y2={y}
            strokeWidth={0.05}
            color="#5ed6ff"
          />
        </Fragment>
      ))}
      {[-3, 3].map((x) => (
        <Fragment key={`anchor-column-${x}`}>
          <pcbnoteline
            x1={x}
            y1={-7}
            x2={x}
            y2={7}
            strokeWidth={0.05}
            color="#5ed6ff"
          />
        </Fragment>
      ))}
      <silkscreentext
        text="GND"
        pcbX={-3}
        pcbY={3}
        anchorAlignment="bottom_left"
        fontSize={1}
        pcbRotation={90}
        isKnockout
      />
      <silkscreentext
        text="R45"
        pcbX={3}
        pcbY={3}
        anchorAlignment="top_right"
        fontSize={1}
        pcbRotation={45}
        isKnockout
      />
      <silkscreentext
        text="BOT"
        pcbX={-3}
        pcbY={-3}
        anchorAlignment="bottom_left"
        fontSize={1}
        layer="bottom"
        isKnockout
      />
      <silkscreentext
        text="B90"
        pcbX={3}
        pcbY={-3}
        anchorAlignment="top_right"
        fontSize={1}
        pcbRotation={90}
        layer="bottom"
        isKnockout
      />
    </board>,
  )

  const stackedPng = await getStackedPngSvgComparison(
    circuit.getCircuitJson(),
    {
      width: 640,
      height: 560,
      viewport: { minX: -8, maxX: 8, minY: -7, maxY: 7 },
    },
  )

  await expect(stackedPng).toMatchPngSnapshot(import.meta.path)
})
