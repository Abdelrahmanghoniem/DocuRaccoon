"use client";

import { PLANTED } from "@/accuracy/results";
import { EvilBarChart } from "@/vendor/evilcharts/bar-chart";

const CONFIG = {
  found: { label: "Found it", colors: { light: ["#14724f"] } },
  unsure: { label: "Said “can’t tell”", colors: { light: ["#5b7fc4"] } },
};

/** Every bar is 100% of one kind, because there are thousands of file names and few version numbers. */
export default function PlantedBars() {
  return (
    <div className="planted-chart" aria-hidden="true">
      <EvilBarChart data={PLANTED} config={CONFIG} layout="horizontal" stackType="percent" barRadius={4} className="planted-canvas" chartProps={{ accessibilityLayer: false }}>
        <EvilBarChart.XAxis tickFormatter={(share: number) => `${Math.round(share * 100)}%`} />
        <EvilBarChart.YAxis dataKey="kind" />
        <EvilBarChart.Tooltip />
        <EvilBarChart.Legend />
        <EvilBarChart.Bar dataKey="found" />
        <EvilBarChart.Bar dataKey="unsure" variant="hatched" />
      </EvilBarChart>
    </div>
  );
}
