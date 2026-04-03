import fcfs from "@/lib/algorithms/fcfs";
import sjf from "@/lib/algorithms/sjf";
import srtf from "@/lib/algorithms/srtf";
import roundRobin from "@/lib/algorithms/roundRobin";
import priorityScheduling from "@/lib/algorithms/priority";

const SESSION_KEY = "scheduler_sim_current";
const SAVED_KEY = "scheduler_sim_saved";

const ALGORITHM_RUNNERS = {
  fcfs,
  sjf,
  srtf,
  priority: priorityScheduling,
  round_robin: roundRobin
};

export const ALGORITHM_OPTIONS = [
  { id: "fcfs", label: "FCFS" },
  { id: "sjf", label: "SJF" },
  { id: "srtf", label: "SRTF" },
  { id: "priority", label: "Priority" },
  { id: "round_robin", label: "Round Robin" }
];

const hasWindow = () => typeof window !== "undefined";

const isWholeNumber = (value) => Number.isInteger(value);

const readSavedSimulationMap = () => {
  if (!hasWindow()) {
    return {};
  }

  try {
    const rawValue = localStorage.getItem(SAVED_KEY);
    if (!rawValue) {
      return {};
    }
    const parsed = JSON.parse(rawValue);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
};

const writeSavedSimulationMap = (payload) => {
  if (!hasWindow()) {
    return;
  }
  localStorage.setItem(SAVED_KEY, JSON.stringify(payload));
};

const normalizeProcesses = (processes) =>
  processes.map((process) => {
    const priorityValue =
      process.priority === "" || process.priority === null
        ? 0
        : Number(process.priority);

    return {
      id: process.id,
      arrivalTime: Number(process.arrivalTime),
      burstTime: Number(process.burstTime),
      priority: Number.isFinite(priorityValue) ? priorityValue : 0
    };
  });

const validateSimulationInput = ({ processes, algorithm, timeQuantum }) => {
  if (!Array.isArray(processes) || !processes.length) {
    throw new Error("Add at least one process to run the simulation.");
  }

  if (!ALGORITHM_RUNNERS[algorithm]) {
    throw new Error("Please select a valid scheduling algorithm.");
  }

  for (const process of processes) {
    if (!isWholeNumber(process.arrivalTime) || process.arrivalTime < 0) {
      throw new Error(`Invalid arrival time for ${process.id}.`);
    }
    if (!isWholeNumber(process.burstTime) || process.burstTime <= 0) {
      throw new Error(`Invalid burst time for ${process.id}.`);
    }
    if (!isWholeNumber(process.priority) || process.priority < 0) {
      throw new Error(`Invalid priority for ${process.id}.`);
    }
  }

  if (algorithm === "round_robin") {
    if (!isWholeNumber(timeQuantum) || timeQuantum <= 0) {
      throw new Error("Round Robin requires a positive integer time quantum.");
    }
  }
};

const calculateAverages = (processes) => {
  const totalWaiting = processes.reduce(
    (sum, process) => sum + process.waitingTime,
    0
  );
  const totalTurnaround = processes.reduce(
    (sum, process) => sum + process.turnaroundTime,
    0
  );
  const count = processes.length || 1;

  return {
    averageWaitingTime: totalWaiting / count,
    averageTurnaroundTime: totalTurnaround / count
  };
};

const countContextSwitches = (timeline) => {
  if (!Array.isArray(timeline) || !timeline.length) {
    return 0;
  }

  let switches = 0;
  let previousPid = null;

  for (const segment of timeline) {
    if (segment.isIdle) {
      continue;
    }

    if (previousPid !== null && previousPid !== segment.pid) {
      switches += 1;
    }
    previousPid = segment.pid;
  }

  return switches;
};

const getMakespan = (timeline) => {
  if (!Array.isArray(timeline) || !timeline.length) {
    return 0;
  }
  return timeline[timeline.length - 1].end;
};

const executeAlgorithm = ({ processes, algorithm, timeQuantum }) => {
  const runner = ALGORITHM_RUNNERS[algorithm];
  const result =
    algorithm === "round_robin"
      ? runner(processes, timeQuantum)
      : runner(processes);
  const metrics = calculateAverages(result.processes);
  const makespan = getMakespan(result.timeline);
  const throughput = makespan > 0 ? result.processes.length / makespan : 0;

  return {
    processes: result.processes,
    timeline: result.timeline,
    metrics,
    makespan,
    throughput,
    contextSwitches: countContextSwitches(result.timeline)
  };
};

export const runSimulation = ({ processes, algorithm, timeQuantum }) => {
  const normalizedProcesses = normalizeProcesses(processes);
  const normalizedQuantum = Number(timeQuantum);

  validateSimulationInput({
    processes: normalizedProcesses,
    algorithm,
    timeQuantum: normalizedQuantum
  });

  const result = executeAlgorithm({
    processes: normalizedProcesses,
    algorithm,
    timeQuantum: normalizedQuantum
  });

  return {
    algorithm,
    timeQuantum: algorithm === "round_robin" ? normalizedQuantum : null,
    processes: result.processes,
    timeline: result.timeline,
    metrics: result.metrics,
    makespan: result.makespan,
    throughput: result.throughput,
    contextSwitches: result.contextSwitches,
    generatedAt: new Date().toISOString()
  };
};

export const runAlgorithmComparison = ({ processes, timeQuantum }) => {
  const normalizedProcesses = normalizeProcesses(processes);
  const normalizedQuantum = Number(timeQuantum);

  if (!Array.isArray(normalizedProcesses) || !normalizedProcesses.length) {
    throw new Error("Add at least one process to compare algorithms.");
  }

  validateSimulationInput({
    processes: normalizedProcesses,
    algorithm: "round_robin",
    timeQuantum: normalizedQuantum
  });

  const comparisons = ALGORITHM_OPTIONS.map((algorithmOption) => {
    const execution = executeAlgorithm({
      processes: normalizedProcesses,
      algorithm: algorithmOption.id,
      timeQuantum: normalizedQuantum
    });

    return {
      algorithm: algorithmOption.id,
      label: algorithmOption.label,
      timeQuantum:
        algorithmOption.id === "round_robin" ? normalizedQuantum : null,
      averageWaitingTime: execution.metrics.averageWaitingTime,
      averageTurnaroundTime: execution.metrics.averageTurnaroundTime,
      makespan: execution.makespan,
      throughput: execution.throughput,
      contextSwitches: execution.contextSwitches,
      processes: execution.processes,
      timeline: execution.timeline,
      metrics: execution.metrics
    };
  });

  return {
    mode: "all",
    generatedAt: new Date().toISOString(),
    processesCount: normalizedProcesses.length,
    rows: comparisons
  };
};

export const runAlgorithmComparisonBySelection = ({
  processes,
  timeQuantum,
  algorithmIds
}) => {
  const normalizedProcesses = normalizeProcesses(processes);
  const normalizedQuantum = Number(timeQuantum);

  if (!Array.isArray(normalizedProcesses) || !normalizedProcesses.length) {
    throw new Error("Add at least one process to compare algorithms.");
  }

  const uniqueAlgorithmIds = [...new Set(algorithmIds || [])].filter(Boolean);
  if (!uniqueAlgorithmIds.length) {
    throw new Error("Please select at least one algorithm for comparison.");
  }

  const isValidAlgorithm = (algorithmId) =>
    ALGORITHM_OPTIONS.some((option) => option.id === algorithmId);

  for (const algorithmId of uniqueAlgorithmIds) {
    if (!isValidAlgorithm(algorithmId)) {
      throw new Error("Invalid algorithm selected for comparison.");
    }
    validateSimulationInput({
      processes: normalizedProcesses,
      algorithm: algorithmId,
      timeQuantum: normalizedQuantum
    });
  }

  const comparisons = uniqueAlgorithmIds.map((algorithmId) => {
    const algorithmOption = ALGORITHM_OPTIONS.find((option) => option.id === algorithmId);
    const execution = executeAlgorithm({
      processes: normalizedProcesses,
      algorithm: algorithmId,
      timeQuantum: normalizedQuantum
    });

    return {
      algorithm: algorithmId,
      label: algorithmOption?.label || algorithmId,
      timeQuantum:
        algorithmId === "round_robin" ? normalizedQuantum : null,
      averageWaitingTime: execution.metrics.averageWaitingTime,
      averageTurnaroundTime: execution.metrics.averageTurnaroundTime,
      makespan: execution.makespan,
      throughput: execution.throughput,
      contextSwitches: execution.contextSwitches,
      processes: execution.processes,
      timeline: execution.timeline,
      metrics: execution.metrics
    };
  });

  return {
    mode: "selected",
    generatedAt: new Date().toISOString(),
    processesCount: normalizedProcesses.length,
    rows: comparisons
  };
};

export const saveCurrentSimulationToSession = (simulationState) => {
  if (!hasWindow()) {
    return;
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(simulationState));
};

export const loadCurrentSimulationFromSession = () => {
  if (!hasWindow()) {
    return null;
  }

  try {
    const rawValue = sessionStorage.getItem(SESSION_KEY);
    return rawValue ? JSON.parse(rawValue) : null;
  } catch {
    return null;
  }
};

export const clearCurrentSimulationSession = () => {
  if (!hasWindow()) {
    return;
  }
  sessionStorage.removeItem(SESSION_KEY);
};

export const saveNamedSimulation = (name, simulationPayload) => {
  if (!hasWindow()) {
    return;
  }

  const savedMap = readSavedSimulationMap();
  savedMap[name] = {
    ...simulationPayload,
    savedAt: new Date().toISOString()
  };
  writeSavedSimulationMap(savedMap);
};

export const listSavedSimulationNames = () => {
  const savedMap = readSavedSimulationMap();
  return Object.keys(savedMap).sort((a, b) => a.localeCompare(b));
};

export const loadNamedSimulation = (name) => {
  const savedMap = readSavedSimulationMap();
  return savedMap[name] || null;
};

export const removeNamedSimulation = (name) => {
  const savedMap = readSavedSimulationMap();
  if (!savedMap[name]) {
    return;
  }
  delete savedMap[name];
  writeSavedSimulationMap(savedMap);
};

// Future backend integration:
// Replace session/local storage methods above with API calls and keep component/hook signatures unchanged.
