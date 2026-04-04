"use client";

export default function ProcessTable({
  processes,
  showPriorityColumn,
  showIoColumn,
  activeProcessId,
  onFieldChange,
  onDeleteProcess
}) {
  return (
    <div className="mt-4">
      <h2 className="sim-section-title">Processes</h2>

      <div className="sim-table-wrap">
        <table className="sim-table">
          <thead>
            <tr>
              <th>Process ID</th>
              <th>Arrival Time</th>
              <th>{showIoColumn ? "CPU1 Time" : "Burst Time"}</th>
              {showIoColumn ? <th>I/O Time</th> : null}
              {showIoColumn ? <th>CPU2 Time</th> : null}
              {showPriorityColumn ? <th>Priority</th> : null}
              <th className="sim-action-col" />
            </tr>
          </thead>
          <tbody>
            {processes.map((process) => {
              const isActive = activeProcessId === process.id;

              return (
                <tr
                  key={process.id}
                  className={isActive ? "sim-active-row" : ""}
                >
                  <td>{process.id}</td>
                  <td>
                    <input
                      className="sim-input"
                      min="0"
                      placeholder="0"
                      type="number"
                      value={process.arrivalTime}
                      onChange={(event) =>
                        onFieldChange(process.id, "arrivalTime", event.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      className="sim-input"
                      min="1"
                      placeholder={showIoColumn ? "CPU1" : "1"}
                      type="number"
                      value={process.burstTime}
                      onChange={(event) =>
                        onFieldChange(process.id, "burstTime", event.target.value)
                      }
                    />
                  </td>
                  {showIoColumn ? (
                    <td>
                      <input
                        className="sim-input"
                        min="0"
                        placeholder="0"
                        type="number"
                        value={process.ioTime}
                        onChange={(event) =>
                          onFieldChange(process.id, "ioTime", event.target.value)
                        }
                      />
                    </td>
                  ) : null}
                  {showIoColumn ? (
                    <td>
                      <input
                        className="sim-input"
                        min="1"
                        placeholder="CPU2"
                        type="number"
                        value={process.cpu2Time}
                        onChange={(event) =>
                          onFieldChange(process.id, "cpu2Time", event.target.value)
                        }
                      />
                    </td>
                  ) : null}
                  {showPriorityColumn ? (
                    <td>
                      <input
                        className="sim-input"
                        min="0"
                        placeholder="0"
                        type="number"
                        value={process.priority}
                        onChange={(event) =>
                          onFieldChange(process.id, "priority", event.target.value)
                        }
                      />
                    </td>
                  ) : null}
                  <td className="sim-action-col">
                    <button
                      aria-label={`Delete ${process.id}`}
                      className="sim-icon-btn sim-icon-btn-delete"
                      disabled={processes.length === 1}
                      title={`Delete ${process.id}`}
                      type="button"
                      onClick={() => onDeleteProcess(process.id)}
                    >
                      <svg
                        fill="none"
                        height="16"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                        width="16"
                      >
                        <path d="M3 6h18" />
                        <path d="M8 6V4h8v2" />
                        <path d="M19 6l-1 14H6L5 6" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                      </svg>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
