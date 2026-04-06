"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ALGORITHM_OPTIONS,
  clearCurrentSimulationSession,
  loadCurrentSimulationFromSession,
  runAlgorithmComparison,
  runAlgorithmComparisonBySelection,
  runSimulation,
  saveCurrentSimulationToSession,
  saveNamedSimulation
} from "@/services/simulationService";
import {
  buildProcessTableCsv,
  parseProcessTableCsv
} from "@/services/processCsv";

const DEFAULT_ALGORITHM = "fcfs";
const DEFAULT_QUANTUM = "2";
const isPriorityAlgorithm = (algorithmId) =>
  algorithmId === "priority" || algorithmId === "priority_preemptive";

const getProcessNumber = (id) => Number(String(id).replace(/\D/g, "")) || 0;

const getNextProcessId = (processes) => {
  const maxValue = processes.reduce((max, process) => {
    return Math.max(max, getProcessNumber(process.id));
  }, 0);
  return `P${maxValue + 1}`;
};

const createEmptyProcess = (id) => ({
  id,
  arrivalTime: "",
  burstTime: "",
  priority: "",
  ioTime: "",
  cpu2Time: ""
});

const normalizeLoadedProcesses = (processes) => {
  if (!Array.isArray(processes) || !processes.length) {
    return [createEmptyProcess("P1")];
  }

  return processes.map((process, index) => ({
    id: process.id || `P${index + 1}`,
    arrivalTime:
      process.arrivalTime === null || process.arrivalTime === undefined
        ? ""
        : String(process.arrivalTime),
    burstTime:
      process.burstTime === null || process.burstTime === undefined
        ? ""
        : String(process.burstTime),
    priority:
      process.priority === null || process.priority === undefined
        ? ""
        : String(process.priority),
    ioTime:
      process.ioTime === null || process.ioTime === undefined
        ? ""
        : String(process.ioTime),
    cpu2Time:
      process.cpu2Time === null || process.cpu2Time === undefined
        ? ""
        : String(process.cpu2Time)
  }));
};

const getActiveProcessRows = (processes, { showPriorityColumn, showIoColumn }) => {
  const activeRows = processes.filter((process) => {
    const baseColumnsHaveData =
      String(process.arrivalTime).trim() !== "" || String(process.burstTime).trim() !== "";
    const priorityHasData =
      showPriorityColumn && String(process.priority).trim() !== "";
    const ioModeHasData =
      showIoColumn &&
      (String(process.ioTime).trim() !== "" || String(process.cpu2Time).trim() !== "");

    return (
      baseColumnsHaveData ||
      priorityHasData ||
      ioModeHasData
    );
  });

  return activeRows.map((process) => ({
    id: process.id,
    arrivalTime: String(process.arrivalTime).trim(),
    burstTime: String(process.burstTime).trim(),
    priority: String(process.priority).trim(),
    ioTime: String(process.ioTime).trim(),
    cpu2Time: String(process.cpu2Time).trim()
  }));
};

const MAX_FIELD_VALUE = 9999;
const MAX_TIME_QUANTUM = 999;

const FIELD_LIMITS = {
  arrivalTime: { min: 0, max: MAX_FIELD_VALUE, label: "Arrival Time" },
  burstTime: { min: 1, max: MAX_FIELD_VALUE, label: "Burst Time" },
  priority: { min: 0, max: MAX_FIELD_VALUE, label: "Priority" },
  ioTime: { min: 0, max: MAX_FIELD_VALUE, label: "I/O Time" },
  cpu2Time: { min: 1, max: MAX_FIELD_VALUE, label: "CPU2 Time" },
  timeQuantum: { min: 1, max: MAX_TIME_QUANTUM, label: "Time Quantum" }
};

const NUMERIC_PROCESS_FIELDS = new Set([
  "arrivalTime",
  "burstTime",
  "priority",
  "ioTime",
  "cpu2Time"
]);

const isNonNegativeIntegerString = (value) => /^\d+$/.test(value);

const sanitizeNumericInput = (value, maxValue) => {
  const raw = String(value ?? "");
  const trimmed = raw.trim();

  if (!trimmed) {
    return "";
  }

  const onlyDigits = trimmed.replace(/[^\d]/g, "");
  if (!onlyDigits) {
    return "";
  }

  const parsed = Number(onlyDigits);
  if (!Number.isFinite(parsed)) {
    return "";
  }

  return String(Math.min(parsed, maxValue));
};

const getIntegerFieldError = ({
  value,
  label,
  min,
  max,
  required
}) => {
  const normalized = String(value ?? "").trim();
  if (!normalized) {
    return required ? `${label} is required.` : "";
  }

  if (!isNonNegativeIntegerString(normalized)) {
    return `${label} must be a whole number.`;
  }

  const numericValue = Number(normalized);
  if (numericValue < min || numericValue > max) {
    return `${label} must be between ${min} and ${max}.`;
  }

  return "";
};

const sanitizeCsvFileName = (value) => {
  const fallbackName = "process-table.csv";
  const trimmed = String(value ?? "").trim();
  if (!trimmed) {
    return fallbackName;
  }

  const sanitizedBase = trimmed
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .replace(/\s+/g, " ")
    .trim();

  if (!sanitizedBase) {
    return fallbackName;
  }

  return sanitizedBase.toLowerCase().endsWith(".csv")
    ? sanitizedBase
    : `${sanitizedBase}.csv`;
};

const buildValidationState = ({
  processes,
  showPriorityColumn,
  showIoColumn,
  algorithm,
  timeQuantum
}) => {
  const activeRows = getActiveProcessRows(processes, {
    showPriorityColumn,
    showIoColumn
  });

  const fieldErrors = {};
  const runnableProcesses = [];

  const addFieldError = (processId, field, message) => {
    if (!message) {
      return;
    }
    fieldErrors[`${processId}.${field}`] = message;
  };

  for (const process of activeRows) {
    const arrivalError = getIntegerFieldError({
      value: process.arrivalTime,
      required: true,
      ...FIELD_LIMITS.arrivalTime
    });
    const burstError = getIntegerFieldError({
      value: process.burstTime,
      required: true,
      ...FIELD_LIMITS.burstTime
    });
    const priorityError = showPriorityColumn
      ? getIntegerFieldError({
          value: process.priority,
          required: false,
          ...FIELD_LIMITS.priority
        })
      : "";
    const ioError = showIoColumn
      ? getIntegerFieldError({
          value: process.ioTime,
          required: true,
          ...FIELD_LIMITS.ioTime
        })
      : "";
    const cpu2Error = showIoColumn
      ? getIntegerFieldError({
          value: process.cpu2Time,
          required: true,
          ...FIELD_LIMITS.cpu2Time
        })
      : "";

    addFieldError(process.id, "arrivalTime", arrivalError);
    addFieldError(process.id, "burstTime", burstError);
    addFieldError(process.id, "priority", priorityError);
    addFieldError(process.id, "ioTime", ioError);
    addFieldError(process.id, "cpu2Time", cpu2Error);

    if (arrivalError || burstError || priorityError || ioError || cpu2Error) {
      continue;
    }

    runnableProcesses.push({
      id: process.id,
      arrivalTime: process.arrivalTime,
      burstTime: process.burstTime,
      ioTime: showIoColumn ? process.ioTime : "0",
      cpu2Time: showIoColumn ? process.cpu2Time : "0",
      priority:
        showPriorityColumn && process.priority !== "" ? process.priority : "0"
    });
  }

  const timeQuantumError =
    algorithm === "round_robin"
      ? getIntegerFieldError({
          value: timeQuantum,
          required: true,
          ...FIELD_LIMITS.timeQuantum
        })
      : "";

  const firstFieldError = Object.values(fieldErrors)[0] || "";
  const hasNoProcessRows = activeRows.length === 0;
  const formError = hasNoProcessRows
    ? "Please enter process values in the table before running the simulation."
    : firstFieldError || timeQuantumError || "";

  return {
    fieldErrors,
    timeQuantumError,
    formError,
    runnableProcesses,
    canRunSimulation:
      !hasNoProcessRows &&
      !timeQuantumError &&
      Object.keys(fieldErrors).length === 0
  };
};

const getPlaybackDelayMs = (segment) => {
  const duration = segment.end - segment.start;
  return Math.min(1150, Math.max(260, duration * 230));
};

const getComparisonAlgorithmIds = (comparisonResult, currentAlgorithm) => {
  const knownIds = (comparisonResult?.rows || [])
    .map((row) => row.algorithm)
    .filter(Boolean);

  const counterpartId = knownIds.find((algorithmId) => algorithmId !== currentAlgorithm);
  if (counterpartId) {
    return [currentAlgorithm, counterpartId];
  }

  const fallbackId = ALGORITHM_OPTIONS.find(
    (option) => option.id !== currentAlgorithm
  )?.id;

  return fallbackId ? [currentAlgorithm, fallbackId] : [currentAlgorithm];
};

export default function useSimulation() {
  const [processes, setProcesses] = useState([createEmptyProcess("P1")]);
  const [algorithm, setAlgorithm] = useState(DEFAULT_ALGORITHM);
  const [timeQuantum, setTimeQuantum] = useState(DEFAULT_QUANTUM);
  const [showPriorityColumn, setShowPriorityColumn] = useState(false);
  const [showIoColumn, setShowIoColumn] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);
  const [comparisonResult, setComparisonResult] = useState(null);
  const [pairPlaybackMap, setPairPlaybackMap] = useState({});
  const [isPairSimulating, setIsPairSimulating] = useState(false);
  const [playbackTimeline, setPlaybackTimeline] = useState([]);
  const [activeProcessId, setActiveProcessId] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [error, setError] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);

  const playbackTimerRef = useRef(null);
  const pairPlaybackTimersRef = useRef({});

  const nextProcessId = useMemo(() => getNextProcessId(processes), [processes]);
  const validationState = useMemo(
    () =>
      buildValidationState({
        processes,
        showPriorityColumn,
        showIoColumn,
        algorithm,
        timeQuantum
      }),
    [algorithm, processes, showIoColumn, showPriorityColumn, timeQuantum]
  );

  const clearPlaybackTimer = () => {
    if (playbackTimerRef.current) {
      clearTimeout(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
  };

  const clearPairPlaybackTimers = () => {
    const timers = pairPlaybackTimersRef.current || {};
    Object.keys(timers).forEach((key) => {
      clearTimeout(timers[key]);
    });
    pairPlaybackTimersRef.current = {};
  };

  const clearSimulationOutput = () => {
    clearPlaybackTimer();
    clearPairPlaybackTimers();
    setSimulationResult(null);
    setComparisonResult(null);
    setPairPlaybackMap({});
    setIsPairSimulating(false);
    setPlaybackTimeline([]);
    setActiveProcessId(null);
    setIsSimulating(false);
  };

  const importProcessesFromCsv = (csvText) => {
    try {
      const parsedCsv = parseProcessTableCsv(csvText);

      setProcesses(normalizeLoadedProcesses(parsedCsv.processes));
      setShowPriorityColumn(parsedCsv.showPriorityColumn);
      setShowIoColumn(parsedCsv.showIoColumn);
      clearSimulationOutput();
      setError("");
      return true;
    } catch (csvError) {
      setError(csvError.message || "Failed to import CSV.");
      return false;
    }
  };

  const downloadProcessesCsv = (fileName = "process-table.csv") => {
    try {
      const csvText = buildProcessTableCsv({
        processes,
        showPriorityColumn,
        showIoColumn
      });

      if (typeof document === "undefined") {
        return false;
      }

      const fileBlob = new Blob([csvText], {
        type: "text/csv;charset=utf-8"
      });
      const downloadUrl = URL.createObjectURL(fileBlob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = sanitizeCsvFileName(fileName);
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
      return true;
    } catch (csvError) {
      setError(csvError.message || "Failed to export CSV.");
      return false;
    }
  };

  const runPlayback = (fullTimeline) => {
    clearPlaybackTimer();
    clearPairPlaybackTimers();
    setPairPlaybackMap({});
    setIsPairSimulating(false);
    setPlaybackTimeline([]);
    setActiveProcessId(null);
    setIsSimulating(true);

    let index = 0;

    const tick = () => {
      if (index >= fullTimeline.length) {
        setIsSimulating(false);
        setActiveProcessId(null);
        clearPlaybackTimer();
        return;
      }

      const segment = fullTimeline[index];
      setPlaybackTimeline((previous) => [...previous, segment]);
      setActiveProcessId(segment.isIdle ? null : segment.pid);
      index += 1;

      playbackTimerRef.current = setTimeout(tick, getPlaybackDelayMs(segment));
    };

    tick();
  };

  const runPairPlayback = (rows) => {
    clearPlaybackTimer();
    clearPairPlaybackTimers();
    setPlaybackTimeline([]);
    setActiveProcessId(null);
    setIsSimulating(false);

    const initialMap = rows.reduce((accumulator, row) => {
      accumulator[row.algorithm] = {
        timeline: [],
        activeProcessId: null
      };
      return accumulator;
    }, {});

    setPairPlaybackMap(initialMap);
    setIsPairSimulating(true);

    let completedAnimations = 0;

    rows.forEach((row) => {
      const timeline = row.timeline || [];
      let index = 0;

      const tick = () => {
        if (index >= timeline.length) {
          completedAnimations += 1;
          setPairPlaybackMap((previous) => ({
            ...previous,
            [row.algorithm]: {
              ...(previous[row.algorithm] || {}),
              activeProcessId: null
            }
          }));

          if (completedAnimations >= rows.length) {
            setIsPairSimulating(false);
          }
          delete pairPlaybackTimersRef.current[row.algorithm];
          return;
        }

        const segment = timeline[index];
        setPairPlaybackMap((previous) => ({
          ...previous,
          [row.algorithm]: {
            timeline: [...(previous[row.algorithm]?.timeline || []), segment],
            activeProcessId: segment.isIdle ? null : segment.pid
          }
        }));
        index += 1;

        pairPlaybackTimersRef.current[row.algorithm] = setTimeout(
          tick,
          getPlaybackDelayMs(segment)
        );
      };

      tick();
    });
  };

  useEffect(() => {
    const currentSession = loadCurrentSimulationFromSession();
    if (currentSession) {
      setProcesses(normalizeLoadedProcesses(currentSession.processes));
      setAlgorithm(currentSession.algorithm || DEFAULT_ALGORITHM);
      setTimeQuantum(String(currentSession.timeQuantum || DEFAULT_QUANTUM));
      setSimulationResult(currentSession.simulationResult || null);
      setComparisonResult(currentSession.comparisonResult || null);
      setShowPriorityColumn(
        Boolean(currentSession.showPriorityColumn) ||
          isPriorityAlgorithm(currentSession.algorithm)
      );
      setShowIoColumn(Boolean(currentSession.showIoColumn));

      if (currentSession.simulationResult?.timeline?.length) {
        setPlaybackTimeline(currentSession.simulationResult.timeline);
      }
      setPairPlaybackMap({});
      setIsPairSimulating(false);
    }
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    saveCurrentSimulationToSession({
      processes,
      algorithm,
      timeQuantum,
      showPriorityColumn,
      showIoColumn,
      simulationResult,
      comparisonResult
    });
  }, [
    algorithm,
    comparisonResult,
    isHydrated,
    processes,
    showIoColumn,
    showPriorityColumn,
    simulationResult,
    timeQuantum
  ]);

  useEffect(() => {
    return () => {
      clearPlaybackTimer();
      clearPairPlaybackTimers();
    };
  }, []);

  const updateAlgorithm = (value) => {
    setAlgorithm(value);
    if (isPriorityAlgorithm(value)) {
      setShowPriorityColumn(true);
    }

    clearPlaybackTimer();
    clearPairPlaybackTimers();
    setSimulationResult(null);
    setPairPlaybackMap({});
    setIsPairSimulating(false);
    setPlaybackTimeline([]);
    setActiveProcessId(null);
    setIsSimulating(false);
    if (comparisonResult?.mode === "selected") {
      setComparisonResult(null);
    }

    setError("");
  };

  const updateTimeQuantum = (value) => {
    setTimeQuantum(sanitizeNumericInput(value, FIELD_LIMITS.timeQuantum.max));
    clearSimulationOutput();
    setError("");
  };

  const togglePriorityColumn = (checked) => {
    setShowPriorityColumn(checked || isPriorityAlgorithm(algorithm));
    clearSimulationOutput();
    setError("");
  };

  const toggleIoColumn = (checked) => {
    setShowIoColumn(checked);
    clearSimulationOutput();
    setError("");
  };

  const addProcessRow = () => {
    setProcesses((previous) => [...previous, createEmptyProcess(getNextProcessId(previous))]);
    clearSimulationOutput();
    setError("");
  };

  const updateProcessField = (id, field, value) => {
    const normalizedValue = NUMERIC_PROCESS_FIELDS.has(field)
      ? sanitizeNumericInput(value, FIELD_LIMITS[field].max)
      : value;

    setProcesses((previous) =>
      previous.map((process) =>
        process.id === id ? { ...process, [field]: normalizedValue } : process
      )
    );
    clearSimulationOutput();
    setError("");
  };

  const deleteProcessRow = (id) => {
    setProcesses((previous) => {
      const remaining = previous.filter((process) => process.id !== id);
      if (remaining.length) {
        return remaining;
      }
      return [createEmptyProcess("P1")];
    });
    clearSimulationOutput();
    setError("");
  };

  const runCurrentSimulation = () => {
    if (!validationState.canRunSimulation) {
      setError(validationState.formError || "Please fix the highlighted fields.");
      return false;
    }

    const { runnableProcesses } = validationState;

    try {
      const result = runSimulation({
        processes: runnableProcesses,
        algorithm,
        timeQuantum,
        useIoBursts: showIoColumn,
        prioritizeRoundRobin: showPriorityColumn
      });

      if (comparisonResult?.mode === "selected" && comparisonResult.rows?.length === 2) {
        const selectedAlgorithmIds = getComparisonAlgorithmIds(
          comparisonResult,
          algorithm
        );
        if (selectedAlgorithmIds.length < 2) {
          setSimulationResult(result);
          setComparisonResult(null);
          setPairPlaybackMap({});
          setIsPairSimulating(false);
          setError("");
          runPlayback(result.timeline || []);
          return true;
        }

        const pairComparison = runAlgorithmComparisonBySelection({
          processes: runnableProcesses,
          timeQuantum,
          algorithmIds: selectedAlgorithmIds,
          useIoBursts: showIoColumn,
          prioritizeRoundRobin: showPriorityColumn
        });

        setSimulationResult(null);
        setComparisonResult(pairComparison);
        setError("");
        runPairPlayback(pairComparison.rows);
        return true;
      }

      setSimulationResult(result);
      if (comparisonResult?.mode !== "all") {
        setComparisonResult(null);
      }
      setPairPlaybackMap({});
      setIsPairSimulating(false);
      setError("");
      runPlayback(result.timeline || []);
      return true;
    } catch (simulationError) {
      setError(simulationError.message || "Failed to run simulation.");
      return false;
    }
  };

  const runComparison = (selectedAlgorithmIds = null) => {
    if (!validationState.runnableProcesses.length) {
      setError(validationState.formError || "Please fix the highlighted fields.");
      return false;
    }

    const { runnableProcesses } = validationState;

    const hasSelectedAlgorithms =
      Array.isArray(selectedAlgorithmIds) && selectedAlgorithmIds.length;
    const shouldValidateQuantum =
      !hasSelectedAlgorithms || selectedAlgorithmIds.includes("round_robin");

    if (shouldValidateQuantum && validationState.timeQuantumError) {
      setError(validationState.timeQuantumError);
      return false;
    }

    try {
      const comparison = hasSelectedAlgorithms
        ? runAlgorithmComparisonBySelection({
            processes: runnableProcesses,
            timeQuantum,
            algorithmIds: selectedAlgorithmIds,
            useIoBursts: showIoColumn,
            prioritizeRoundRobin: showPriorityColumn
          })
        : runAlgorithmComparison({
            processes: runnableProcesses,
            timeQuantum,
            useIoBursts: showIoColumn,
            prioritizeRoundRobin: showPriorityColumn
          });
      setComparisonResult(comparison);
      clearPairPlaybackTimers();
      setPairPlaybackMap({});
      setIsPairSimulating(false);

      if (hasSelectedAlgorithms) {
        clearPlaybackTimer();
        setSimulationResult(null);
        setPlaybackTimeline([]);
        setActiveProcessId(null);
        setIsSimulating(false);
      }

      setError("");
      return true;
    } catch (comparisonError) {
      setError(comparisonError.message || "Failed to compare algorithms.");
      return false;
    }
  };

  const resetAll = () => {
    clearPlaybackTimer();
    clearPairPlaybackTimers();
    setProcesses([createEmptyProcess("P1")]);
    setAlgorithm(DEFAULT_ALGORITHM);
    setTimeQuantum(DEFAULT_QUANTUM);
    setShowPriorityColumn(false);
    setShowIoColumn(false);
    setSimulationResult(null);
    setComparisonResult(null);
    setPairPlaybackMap({});
    setIsPairSimulating(false);
    setPlaybackTimeline([]);
    setActiveProcessId(null);
    setIsSimulating(false);
    setError("");
    clearCurrentSimulationSession();
  };

  const saveSimulation = (name) => {
    if (!simulationResult) {
      setError("Run simulation before saving.");
      return false;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter a simulation name before saving.");
      return false;
    }

    saveNamedSimulation(trimmedName, {
      config: {
        processes,
        algorithm,
        timeQuantum,
        showPriorityColumn,
        showIoColumn
      },
      simulationResult
    });

    setError("");
    return true;
  };

  const clearComparison = () => {
    clearPairPlaybackTimers();
    setComparisonResult(null);
    setPairPlaybackMap({});
    setIsPairSimulating(false);
    setError("");
  };

  return {
    processes,
    algorithm,
    timeQuantum,
    showPriorityColumn,
    showIoColumn,
    simulationResult,
    comparisonResult,
    pairPlaybackMap,
    isPairSimulating,
    playbackTimeline,
    activeProcessId,
    isSimulating,
    error,
    fieldErrors: validationState.fieldErrors,
    timeQuantumError: validationState.timeQuantumError,
    canRunSimulation: validationState.canRunSimulation,
    limits: {
      processMax: MAX_FIELD_VALUE,
      timeQuantumMax: MAX_TIME_QUANTUM
    },
    nextProcessId,
    addProcessRow,
    updateProcessField,
    deleteProcessRow,
    setAlgorithm: updateAlgorithm,
    setTimeQuantum: updateTimeQuantum,
    setShowPriorityColumn: togglePriorityColumn,
    setShowIoColumn: toggleIoColumn,
    runCurrentSimulation,
    runComparison,
    clearComparison,
    resetAll,
    saveSimulation,
    importProcessesFromCsv,
    downloadProcessesCsv,
    setErrorMessage: setError
  };
}
