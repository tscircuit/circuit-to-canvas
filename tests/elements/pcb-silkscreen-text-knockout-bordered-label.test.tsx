import { expect, test } from "bun:test"
import { Circuit } from "@tscircuit/core"
import { getStackedPngSvgComparison } from "../fixtures/getStackedPngSvgComparison"

// The "MEGA" label of the Arduino Mega 2560 board, at the positions and sizes
// kicad-to-circuit-json imports it with: a knockout text and four filled
// rectangles around it. In KiCad the knockout box fills the border, so the
// label is one solid block.
test("knockout silkscreen text inside a border - canvas vs SVG", async () => {
  const circuit = new Circuit()
  circuit.add(
    <board width="101.6mm" height="53.34mm">
      <silkscreentext
        text="MEGA"
        pcbX={24.4989}
        pcbY={-9.9964}
        anchorAlignment="bottom_left"
        fontSize={2.1}
        isKnockout
      />
      <silkscreenrect
        pcbX={24.5522}
        pcbY={-8.6214}
        width={0.8066}
        height={3.85}
        filled
      />
      <silkscreenrect
        pcbX={29.6489}
        pcbY={-10.2447}
        width={11}
        height={0.6034}
        filled
      />
      <silkscreenrect
        pcbX={34.7456}
        pcbY={-8.6214}
        width={0.8066}
        height={3.85}
        filled
      />
      <silkscreenrect
        pcbX={29.6489}
        pcbY={-7.0489}
        width={11}
        height={0.705}
        filled
      />
    </board>,
  )

  const stackedPng = await getStackedPngSvgComparison(
    circuit.getCircuitJson(),
    {
      width: 800,
      height: 320,
      viewport: {
        minX: 23.4,
        maxX: 35.9,
        minY: -11.1,
        maxY: -6.1,
      },
    },
  )

  await expect(stackedPng).toMatchPngSnapshot(import.meta.path)
})
