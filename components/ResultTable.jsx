"use client";

const formatMetric = (value) => value.toFixed(2);

export default function ResultTable({ simulationResult, activeProcessId, isSimulating }) {
  const showIoBreakdown = Boolean(
    simulationResult?.processes?.some(
      (process) =>
        typeof process.cpu1Time === "number" ||
        typeof process.ioTime === "number" ||
        typeof process.cpu2Time === "number"
    )
  );

  return (
    <section className="sim-panel">
      <h2 className="sim-section-title">Results</h2>

      {!simulationResult ? (
        <div className="sim-empty">Run calculation to see scheduling output.</div>
      ) : (
        <>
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
                {simulationResult.processes.map((process) => (
                  <tr
                    key={process.id}
                    className={
                      isSimulating && activeProcessId === process.id ? "sim-active-row" : ""
                    }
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
                ))}
              </tbody>
            </table>
          </div>

          <div className="sim-metrics sim-metrics-results">
            <div className="sim-metric-box">
              <p className="sim-metric-label">Average Waiting Time</p>
              <p className="sim-metric-value">
                {formatMetric(simulationResult.metrics.averageWaitingTime)}
              </p>
            </div>
            <div className="sim-metric-box">
              <p className="sim-metric-label">Average Turnaround Time</p>
              <p className="sim-metric-value">
                {formatMetric(simulationResult.metrics.averageTurnaroundTime)}
              </p>
            </div>
            <div className="sim-metric-box">
              <p className="sim-metric-label">Context Switches</p>
              <p className="sim-metric-value">{simulationResult.contextSwitches ?? 0}</p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
