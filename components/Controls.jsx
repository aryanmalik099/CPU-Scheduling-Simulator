"use client";

const ALGORITHM_OPTIONS = [
  { value: "fcfs", label: "First Come First Serve (FCFS)" },
  { value: "sjf", label: "Shortest Job First (SJF)" },
  { value: "srtf", label: "Shortest Remaining Time First (SRTF)" },
  { value: "priority", label: "Priority Scheduling (Non-preemptive)" },
  { value: "priority_preemptive", label: "Priority Scheduling (Preemptive)" },
  { value: "round_robin", label: "Round Robin" }
];

export default function Controls({
  algorithm,
  timeQuantum,
  showValidationErrors,
  timeQuantumError,
  timeQuantumMax,
  showPriorityColumn,
  showIoColumn,
  onLoadCsv,
  onSaveCsv,
  onAlgorithmChange,
  onTimeQuantumChange,
  onTogglePriorityColumn,
  onToggleIoColumn
}) {
  const isPriorityForced =
    algorithm === "priority" || algorithm === "priority_preemptive";

  return (
    <div>
      <div className="sim-section-head">
        <h2 className="sim-section-title">Configuration</h2>
        <div className="sim-config-actions">
          <button
            aria-label="Load CSV"
            className="sim-toolbar-btn sim-toolbar-btn-secondary"
            title="Load CSV"
            type="button"
            onClick={onLoadCsv}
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
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <path d="M7 10l5 5 5-5" />
              <path d="M12 15V3" />
            </svg>
            <span>Load</span>
          </button>
          <button
            aria-label="Save CSV"
            className="sim-toolbar-btn"
            title="Save CSV"
            type="button"
            onClick={onSaveCsv}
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
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <path d="M17 21v-8H7v8" />
              <path d="M7 3v5h8" />
            </svg>
            <span>Save</span>
          </button>
        </div>
      </div>

      <div className="sim-row">
        <div className="sim-field">
          <label className="sim-label" htmlFor="algorithm-select">
            Scheduling Algorithm
          </label>
          <select
            id="algorithm-select"
            className="sim-input"
            value={algorithm}
            onChange={(event) => onAlgorithmChange(event.target.value)}
          >
            {ALGORITHM_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {algorithm === "round_robin" ? (
          <div className="sim-field">
            <label className="sim-label" htmlFor="time-quantum">
              Time Quantum
            </label>
            <input
              id="time-quantum"
              aria-describedby={timeQuantumError ? "time-quantum-error" : undefined}
              aria-invalid={Boolean(timeQuantumError)}
              className={`sim-input ${timeQuantumError ? "sim-input-invalid" : ""}`}
              inputMode="numeric"
              max={timeQuantumMax}
              min="1"
              placeholder={timeQuantumError ? timeQuantumError : "e.g. 2"}
              title={timeQuantumError || undefined}
              type="number"
              value={timeQuantum}
              onChange={(event) => onTimeQuantumChange(event.target.value)}
            />
            {showValidationErrors ? (
              <span id="time-quantum-error" className="sim-sr-only">
                {timeQuantumError}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="sim-row sim-check-row mt-3">
        <label className="sim-check-label">
          <input
            checked={showPriorityColumn}
            className="sim-check-input"
            disabled={isPriorityForced}
            type="checkbox"
            onChange={(event) => onTogglePriorityColumn(event.target.checked)}
          />
          Add Priority Column
        </label>

        <label className="sim-check-label">
          <input
            checked={showIoColumn}
            className="sim-check-input"
            type="checkbox"
            onChange={(event) => onToggleIoColumn(event.target.checked)}
          />
          Enable I/O Mode (CPU1-I/O-CPU2)
        </label>
      </div>
    </div>
  );
}
