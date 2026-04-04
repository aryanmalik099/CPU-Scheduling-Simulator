"use client";

import { ALGORITHM_OPTIONS } from "@/services/simulationService";

const CHART_COLORS = [
  "#8bc34a",
  "#64b5f6",
  "#ffb74d",
  "#ba68c8",
  "#4db6ac",
  "#e57373",
  "#7986cb",
  "#aed581",
  "#4fc3f7",
  "#ff8a65"
];

const formatNumber = (value, decimals = 2) => Number(value).toFixed(decimals);

const ALGORITHM_LABEL_MAP = ALGORITHM_OPTIONS.reduce((accumulator, option) => {
  accumulator[option.id] = option.label;
  return accumulator;
}, {});

const getAlgorithmLabel = (row) =>
  ALGORITHM_LABEL_MAP[row.algorithm] || row.label || row.algorithm;

const getAlgorithmTitle = (row) =>
  row.algorithm === "round_robin"
    ? `${getAlgorithmLabel(row)} (q=${row.timeQuantum})`
    : getAlgorithmLabel(row);

const getColorMap = (timeline) => {
  const processIds = [
    ...new Set((timeline || []).filter((segment) => !segment.isIdle).map((segment) => segment.pid))
  ];

  return processIds.reduce((accumulator, processId, index) => {
    accumulator[processId] = CHART_COLORS[index % CHART_COLORS.length];
    return accumulator;
  }, {});
};

function ComparisonGanttCard({ row, displayedTimeline, activeProcessId, isPairSimulating }) {
  const fullTimeline = row.timeline || [];

  if (!fullTimeline.length) {
    return <div className="sim-empty mt-3">No timeline data.</div>;
  }

  const totalDuration = fullTimeline[fullTimeline.length - 1].end || 1;
  const axisPadding = 12;
  const pxPerUnit = 32;
  const baseWidth = Math.max(680, totalDuration * pxPerUnit);
  const chartWidth = baseWidth + axisPadding * 2;
  const colorMap = getColorMap(fullTimeline);
  const timeMarks = [...new Set(fullTimeline.map((segment) => segment.start))];

  const currentTimeline = Array.isArray(displayedTimeline) ? displayedTimeline : [];
  const currentTime = currentTimeline.length
    ? currentTimeline[currentTimeline.length - 1].end
    : 0;
  const progressPercent = Math.min(100, (currentTime / totalDuration) * 100);

  return (
    <div className="sim-subpanel mt-3">
      <div className="flex items-center justify-between gap-2">
        <p className="sim-subpanel-title">{getAlgorithmTitle(row)}</p>
        {isPairSimulating ? (
          <span aria-atomic="true" aria-live="polite" className="sim-live-badge" role="status">
            Running: {activeProcessId || "Idle"}
          </span>
        ) : null}
      </div>

      <div className="sim-gantt-shell mt-2">
        <div className="sim-gantt-status">
          <span>
            Time: {currentTime} / {totalDuration}
          </span>
          <span>{Math.round(progressPercent)}%</span>
        </div>
        <div className="sim-gantt-progress">
          <div className="sim-gantt-progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>

        <div className="sim-gantt-scroll">
          <div className="sim-gantt-canvas" style={{ width: `${chartWidth}px` }}>
            <div className="sim-gantt-track">
              {currentTimeline.map((segment, index) => {
                const duration = segment.end - segment.start;
                const startPx = axisPadding + (segment.start / totalDuration) * baseWidth;
                const widthPx = (duration / totalDuration) * baseWidth;
                const isActive =
                  isPairSimulating &&
                  !segment.isIdle &&
                  activeProcessId === segment.pid &&
                  index === currentTimeline.length - 1;
                const color = colorMap[segment.pid];

                return (
                  <div
                    key={`${row.algorithm}-${segment.pid}-${segment.start}-${segment.end}-${index}`}
                    className={`sim-gantt-block sim-gantt-block-enter ${
                      isActive ? "sim-gantt-block-active" : ""
                    }`}
                    style={{
                      left: `${startPx}px`,
                      width: `${widthPx}px`,
                      background: segment.isIdle
                        ? "var(--gantt-idle-bg)"
                        : `linear-gradient(180deg, var(--gantt-block-highlight) 0%, ${color} 24%, ${color} 100%)`
                    }}
                    title={`${segment.pid} [${segment.start} - ${segment.end}]`}
                  >
                    {segment.isIdle ? "Idle" : segment.pid}
                  </div>
                );
              })}
            </div>

            <div className="sim-gantt-time">
              {timeMarks.map((time) => (
                <span
                  key={`${row.algorithm}-t-${time}`}
                  style={{ left: `${axisPadding + (time / totalDuration) * baseWidth}px` }}
                >
                  {time}
                </span>
              ))}
              <span className="sim-gantt-end" style={{ left: `${axisPadding + baseWidth}px` }}>
                {fullTimeline[fullTimeline.length - 1].end}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="sim-legend">
        {Object.keys(colorMap).map((processId) => (
          <span key={`${row.algorithm}-${processId}`} className="sim-legend-item">
            <span className="sim-legend-dot" style={{ backgroundColor: colorMap[processId] }} />
            {processId}
          </span>
        ))}
        {fullTimeline.some((segment) => segment.isIdle) ? (
          <span className="sim-legend-item">
            <span className="sim-legend-dot sim-legend-dot-idle" />
            Idle
          </span>
        ) : null}
      </div>
    </div>
  );
}

function ResultCard({ row, activeProcessId, isPairSimulating }) {
  const showIoBreakdown = Boolean(
    row?.useIoBursts ??
      row?.processes?.some(
        (process) => Number(process.ioTime) > 0 || Number(process.cpu2Time) > 0
      )
  );

  return (
    <section className="sim-panel">
      <h3 className="sim-section-title">{getAlgorithmTitle(row)}</h3>

      <div className="sim-table-wrap">
        <table className="sim-table">
          <thead>
            <tr>
              <th>Process ID</th>
              <th>AT</th>
              {showIoBreakdown ? <th>CPU1</th> : null}
              {showIoBreakdown ? <th>I/O</th> : null}
              {showIoBreakdown ? <th>CPU2</th> : null}
              <th>{showIoBreakdown ? "Total BT" : "BT"}</th>
              <th>CT</th>
              <th>TAT</th>
              <th>WT</th>
            </tr>
          </thead>
          <tbody>
            {(row.processes || []).map((process) => {
              const isActive = isPairSimulating && activeProcessId === process.id;
              return (
                <tr
                  key={`${row.algorithm}-${process.id}`}
                  className={isActive ? "sim-active-row" : ""}
                >
                  <td>{process.id}</td>
                  <td>{process.arrivalTime}</td>
                  {showIoBreakdown ? <td>{process.cpu1Time ?? "-"}</td> : null}
                  {showIoBreakdown ? <td>{process.ioTime ?? "-"}</td> : null}
                  {showIoBreakdown ? <td>{process.cpu2Time ?? "-"}</td> : null}
                  <td>{process.burstTime}</td>
                  <td>{process.completionTime}</td>
                  <td>{process.turnaroundTime}</td>
                  <td>{process.waitingTime}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="sim-compare-metrics-line mt-3">
        <span className="sim-compare-metric-item">
          <svg
            aria-hidden="true"
            className="sim-compare-metric-icon"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v6l4 2" />
          </svg>
          Avg WT: <strong>{formatNumber(row.averageWaitingTime)}</strong>
        </span>
        <span className="sim-compare-metric-item">
          <svg
            aria-hidden="true"
            className="sim-compare-metric-icon"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path d="M3 12a9 9 0 0 1 15.3-6.36" />
            <path d="M18 3v4h-4" />
            <path d="M21 12a9 9 0 0 1-15.3 6.36" />
            <path d="M6 21v-4h4" />
          </svg>
          Avg TAT: <strong>{formatNumber(row.averageTurnaroundTime)}</strong>
        </span>
        <span className="sim-compare-metric-item">
          <svg
            aria-hidden="true"
            className="sim-compare-metric-icon"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path d="M4 16l5-5 4 3 7-7" />
            <path d="M14 7h6v6" />
          </svg>
          Throughput: <strong>{formatNumber(row.throughput, 3)}</strong>
        </span>
        <span className="sim-compare-metric-item">
          <svg
            aria-hidden="true"
            className="sim-compare-metric-icon"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path d="M7 7h12" />
            <path d="M15 3l4 4-4 4" />
            <path d="M17 17H5" />
            <path d="M9 13l-4 4 4 4" />
          </svg>
          Context Switches: <strong>{row.contextSwitches}</strong>
        </span>
      </div>
    </section>
  );
}

export default function PairComparisonView({
  comparisonResult,
  pairPlaybackMap,
  isPairSimulating
}) {
  const rows = comparisonResult?.rows || [];

  if (rows.length < 2) {
    return null;
  }

  const firstRow = rows[0];
  const secondRow = rows[1];
  const firstPlayback = pairPlaybackMap?.[firstRow.algorithm];
  const secondPlayback = pairPlaybackMap?.[secondRow.algorithm];

  return (
    <section className="space-y-5">
      <section className="sim-panel">
        <h2 className="sim-section-title">Detailed Comparison</h2>
        <ComparisonGanttCard
          activeProcessId={
            isPairSimulating ? firstPlayback?.activeProcessId || null : null
          }
          displayedTimeline={isPairSimulating ? firstPlayback?.timeline || [] : firstRow.timeline}
          isPairSimulating={isPairSimulating}
          row={firstRow}
        />
        <ComparisonGanttCard
          activeProcessId={
            isPairSimulating ? secondPlayback?.activeProcessId || null : null
          }
          displayedTimeline={
            isPairSimulating ? secondPlayback?.timeline || [] : secondRow.timeline
          }
          isPairSimulating={isPairSimulating}
          row={secondRow}
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <ResultCard
          activeProcessId={isPairSimulating ? firstPlayback?.activeProcessId || null : null}
          isPairSimulating={isPairSimulating}
          row={firstRow}
        />
        <ResultCard
          activeProcessId={isPairSimulating ? secondPlayback?.activeProcessId || null : null}
          isPairSimulating={isPairSimulating}
          row={secondRow}
        />
      </section>
    </section>
  );
}
