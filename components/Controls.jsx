"use client";

const ALGORITHM_OPTIONS = [
  { value: "fcfs", label: "First Come First Serve (FCFS)" },
  { value: "sjf", label: "Shortest Job First (SJF)" },
  { value: "srtf", label: "Shortest Remaining Time First (SRTF)" },
  { value: "priority", label: "Priority Scheduling (Non-preemptive)" },
  { value: "round_robin", label: "Round Robin" }
];

export default function Controls({
  algorithm,
  timeQuantum,
  showPriorityColumn,
  showIoColumn,
  onAlgorithmChange,
  onTimeQuantumChange,
  onTogglePriorityColumn,
  onToggleIoColumn
}) {
  const isPriorityForced = algorithm === "priority";

  return (
    <div>
      <h2 className="sim-section-title">Configuration</h2>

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
              className="sim-input"
              min="1"
              type="number"
              value={timeQuantum}
              onChange={(event) => onTimeQuantumChange(event.target.value)}
            />
          </div>
        ) : null}
      </div>

      <div className="sim-row mt-3">
        <label className="inline-flex items-center gap-2 text-sm text-[#222]">
          <input
            checked={showPriorityColumn}
            className="h-4 w-4 accent-[#47a84b]"
            disabled={isPriorityForced}
            type="checkbox"
            onChange={(event) => onTogglePriorityColumn(event.target.checked)}
          />
          Add Priority Column
        </label>

        <label className="inline-flex items-center gap-2 text-sm text-[#222]">
          <input
            checked={showIoColumn}
            className="h-4 w-4 accent-[#47a84b]"
            type="checkbox"
            onChange={(event) => onToggleIoColumn(event.target.checked)}
          />
          Add Input/Output Column
        </label>
      </div>
    </div>
  );
}
