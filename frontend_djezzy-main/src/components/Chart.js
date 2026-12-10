import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

Chart.defaults.font.family = 'Inter, -apple-system, Segoe UI, sans-serif';
Chart.defaults.font.size = 12;
Chart.defaults.color = '#70707b';

/** Petit wrapper React autour de Chart.js. */
export default function ChartView({ type, data, options }) {
  const canvas = useRef(null);
  const chart = useRef(null);

  useEffect(() => {
    chart.current = new Chart(canvas.current, {
      type,
      data,
      options: { responsive: true, maintainAspectRatio: false, ...options },
    });
    return () => chart.current?.destroy();
  }, [type, data, options]);

  return <div className="chart-box"><canvas ref={canvas} /></div>;
}
