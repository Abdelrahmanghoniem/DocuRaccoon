"use client";

import dynamic from "next/dynamic";

/** The chart library is large, so only this page loads it, after everything else. The table below it has every number. */
export const PlantedChart = dynamic(() => import("./PlantedBars"), { ssr: false, loading: () => <div className="planted-chart" /> });
