"use client";

export default function ProcessTable({
  processes,
  showPriorityColumn,
  showIoColumn,
  activeProcessId,
  fieldErrors,
  showValidationErrors,
  processMax,
  onFieldChange,
  onDeleteProcess
}) {
  const getFieldError = (processId, field) => fieldErrors?.[`${processId}.${field}`] || "";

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
              const arrivalError = showValidationErrors
                ? getFieldError(process.id, "arrivalTime")
                : "";
              const burstError = showValidationErrors
                ? getFieldError(process.id, "burstTime")
                : "";
              const ioError = showValidationErrors ? getFieldError(process.id, "ioTime") : "";
              const cpu2Error = showValidationErrors
                ? getFieldError(process.id, "cpu2Time")
                : "";
              const priorityError = showValidationErrors
                ? getFieldError(process.id, "priority")
                : "";

              return (
                <tr
                  key={process.id}
                  className={isActive ? "sim-active-row" : ""}
                >
                  <td>{process.id}</td>
                  <td>
                    <input
                      aria-invalid={Boolean(arrivalError)}
                      className={`sim-input ${arrivalError ? "sim-input-invalid" : ""}`}
                      inputMode="numeric"
                      max={processMax}
                      min="0"
                      placeholder={arrivalError || "0"}
                      title={arrivalError || undefined}
                      type="number"
                      value={process.arrivalTime}
                      onChange={(event) =>
                        onFieldChange(process.id, "arrivalTime", event.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      aria-invalid={Boolean(burstError)}
                      className={`sim-input ${burstError ? "sim-input-invalid" : ""}`}
                      inputMode="numeric"
                      max={processMax}
                      min="1"
                      placeholder={burstError || (showIoColumn ? "CPU1" : "1")}
                      title={burstError || undefined}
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
                        aria-invalid={Boolean(ioError)}
                        className={`sim-input ${ioError ? "sim-input-invalid" : ""}`}
                        inputMode="numeric"
                        max={processMax}
                        min="0"
                        placeholder={ioError || "0"}
                        title={ioError || undefined}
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
                        aria-invalid={Boolean(cpu2Error)}
                        className={`sim-input ${cpu2Error ? "sim-input-invalid" : ""}`}
                        inputMode="numeric"
                        max={processMax}
                        min="1"
                        placeholder={cpu2Error || "CPU2"}
                        title={cpu2Error || undefined}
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
                        aria-invalid={Boolean(priorityError)}
                        className={`sim-input ${priorityError ? "sim-input-invalid" : ""}`}
                        inputMode="numeric"
                        max={processMax}
                        min="0"
                        placeholder={priorityError || "0"}
                        title={priorityError || undefined}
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
