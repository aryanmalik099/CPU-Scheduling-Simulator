"use client";

const COLOR_PALETTE = [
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

const getColorMap = (timeline) => {
  const processIds = [
    ...new Set(timeline.filter((segment) => !segment.isIdle).map((segment) => segment.pid))
  ];

  return processIds.reduce((map, processId, index) => {
    map[processId] = COLOR_PALETTE[index % COLOR_PALETTE.length];
    return map;
  }, {});
};

export default function GanttChart({
  timeline,
  fullTimeline,
  activeProcessId,
  isSimulating
}) {
  const hasTimeline = Array.isArray(fullTimeline) && fullTimeline.length > 0;

  return (
    <section className="sim-panel">
      <div className="flex items-center justify-between gap-2">
        <h2 className="sim-section-title !mb-0">Gantt Chart</h2>
        {isSimulating ? (
          <span className="sim-live-badge">
            Running: {activeProcessId || "Idle"}
          </span>
        ) : null}
      </div>

      {!hasTimeline ? (
        <div className="sim-empty mt-3">Timeline will appear after calculation.</div>
      ) : (
        <Chart
          activeProcessId={activeProcessId}
          fullTimeline={fullTimeline}
          isSimulating={isSimulating}
          timeline={timeline}
        />
      )}
    </section>
  );
}

function Chart({ timeline, fullTimeline, activeProcessId, isSimulating }) {
  const totalDuration = fullTimeline[fullTimeline.length - 1].end || 1;
  const displayedTimeline = Array.isArray(timeline) ? timeline : [];
  const colorMap = getColorMap(fullTimeline);
  const timeMarks = [...new Set(fullTimeline.map((segment) => segment.start))];
  const currentTime = displayedTimeline.reduce(
    (sum, segment) => sum + (segment.end - segment.start),
    0
  );
  const progressPercent = Math.min(100, (currentTime / totalDuration) * 100);

  const pxPerTimeUnit = 32;
  const axisPadding = 12;
  const baseChartWidth = Math.max(680, totalDuration * pxPerTimeUnit);
  const chartWidth = baseChartWidth + axisPadding * 2;

  return (
    <>
      <div className="sim-gantt-shell mt-3">
        <div className="sim-gantt-status">
          <span>
            Time: {currentTime} / {totalDuration}
          </span>
          <span>{Math.round(progressPercent)}%</span>
        </div>
        <div className="sim-gantt-progress">
          <div
            className="sim-gantt-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="sim-gantt-scroll">
          <div className="sim-gantt-canvas" style={{ width: `${chartWidth}px` }}>
            <div className="sim-gantt-track">
              {displayedTimeline.map((segment, index) => {
                const duration = segment.end - segment.start;
                const isIdle = segment.isIdle;
                const isActive =
                  isSimulating &&
                  !isIdle &&
                  activeProcessId === segment.pid &&
                  index === displayedTimeline.length - 1;
                const color = colorMap[segment.pid];
                const startPx =
                  axisPadding + (segment.start / totalDuration) * baseChartWidth;
                const widthPx = (duration / totalDuration) * baseChartWidth;
                const keyBase = `${segment.pid}-${segment.start}-${segment.end}-${index}`;

                return (
                  <div
                    key={keyBase}
                    className={`sim-gantt-block sim-gantt-block-enter ${isActive ? "sim-gantt-block-active" : ""}`}
                    style={{
                      left: `${startPx}px`,
                      width: `${widthPx}px`,
                      background: isIdle
                        ? "#d8d8d8"
                        : `linear-gradient(180deg, #ffffff99 0%, ${color} 24%, ${color} 100%)`
                    }}
                    title={`${segment.pid} [${segment.start} - ${segment.end}]`}
                  >
                    {isIdle ? "Idle" : segment.pid}
                  </div>
                );
              })}
            </div>

            <div className="sim-gantt-time">
              {timeMarks.map((time) => (
                <span
                  key={`t-${time}`}
                  style={{
                    left: `${axisPadding + (time / totalDuration) * baseChartWidth}px`
                  }}
                >
                  {time}
                </span>
              ))}
              <span
                className="sim-gantt-end"
                style={{ left: `${axisPadding + baseChartWidth}px` }}
              >
                {fullTimeline[fullTimeline.length - 1].end}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="sim-legend">
        {Object.keys(colorMap).map((processId) => (
          <span key={processId} className="sim-legend-item">
            <span
              className="h-2.5 w-2.5 rounded-full border border-[#a9a9a9]"
              style={{ backgroundColor: colorMap[processId] }}
            />
            {processId}
          </span>
        ))}
        {fullTimeline.some((segment) => segment.isIdle) ? (
          <span className="sim-legend-item">
            <span className="h-2.5 w-2.5 rounded-full border border-[#a9a9a9] bg-[#d8d8d8]" />
            Idle
          </span>
        ) : null}
      </div>
    </>
  );
}
