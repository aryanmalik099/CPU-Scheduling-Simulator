"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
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

const isNonNegativeIntegerString = (value) => /^\d+$/.test(value);

const isPositiveIntegerString = (value) => /^[1-9]\d*$/.test(value);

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

const buildValidatedRunnableProcesses = ({
  processes,
  showPriorityColumn,
  showIoColumn
}) => {
  const activeRows = getActiveProcessRows(processes, {
    showPriorityColumn,
    showIoColumn
  });
  if (!activeRows.length) {
    return {
      error:
        "Please enter process values in the table before running the simulation."
    };
  }

  const runnableProcesses = [];

  for (const process of activeRows) {
    if (process.arrivalTime === "" || process.burstTime === "") {
      return {
        error: `Please enter both Arrival Time and Burst Time for ${process.id}.`
      };
    }

    if (!isNonNegativeIntegerString(process.arrivalTime)) {
      return {
        error: `Please enter a valid non-negative integer Arrival Time for ${process.id}.`
      };
    }

    if (!isPositiveIntegerString(process.burstTime)) {
      return {
        error: `Please enter a valid Burst Time (> 0 integer) for ${process.id}.`
      };
    }

    if (showPriorityColumn && process.priority !== "" && !isNonNegativeIntegerString(process.priority)) {
      return {
        error: `Please enter a valid non-negative integer Priority for ${process.id}.`
      };
    }

    if (showIoColumn && process.ioTime === "") {
      return {
        error: `Please enter I/O Time for ${process.id}.`
      };
    }

    if (showIoColumn && !isNonNegativeIntegerString(process.ioTime)) {
      return {
        error: `Please enter a valid non-negative integer I/O Time for ${process.id}.`
      };
    }

    if (showIoColumn && process.cpu2Time === "") {
      return {
        error: `Please enter CPU2 Time for ${process.id}.`
      };
    }

    if (showIoColumn && !isPositiveIntegerString(process.cpu2Time)) {
      return {
        error: `Please enter a valid CPU2 Time (> 0 integer) for ${process.id}.`
      };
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

  return { runnableProcesses };
};

const getPlaybackDelayMs = (segment) => {
  const duration = segment.end - segment.start;
  return Math.min(1150, Math.max(260, duration * 230));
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

  const showInputPrompt = (message) => {
    setError(message);
    if (typeof window !== "undefined") {
      window.alert(message);
    }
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
      showInputPrompt(csvError.message || "Failed to import CSV.");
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
      showInputPrompt(csvError.message || "Failed to export CSV.");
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
          currentSession.algorithm === "priority"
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
    if (value === "priority") {
      setShowPriorityColumn(true);
    }
    clearSimulationOutput();
    setError("");
  };

  const updateTimeQuantum = (value) => {
    setTimeQuantum(value);
    clearSimulationOutput();
    setError("");
  };

  const togglePriorityColumn = (checked) => {
    setShowPriorityColumn(checked || algorithm === "priority");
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
    setProcesses((previous) =>
      previous.map((process) =>
        process.id === id ? { ...process, [field]: value } : process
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
    const { runnableProcesses, error: validationError } = buildValidatedRunnableProcesses({
      processes,
      showPriorityColumn,
      showIoColumn
    });

    if (validationError) {
      showInputPrompt(validationError);
      return false;
    }

    if (algorithm === "round_robin" && !isPositiveIntegerString(String(timeQuantum).trim())) {
      showInputPrompt("Please enter a valid Time Quantum (> 0 integer) for Round Robin.");
      return false;
    }

    try {
      const result = runSimulation({
        processes: runnableProcesses,
        algorithm,
        timeQuantum,
        useIoBursts: showIoColumn
      });

      if (comparisonResult?.mode === "selected" && comparisonResult.rows?.length === 2) {
        const selectedAlgorithmIds = comparisonResult.rows.map((row) => row.algorithm);
        const pairComparison = runAlgorithmComparisonBySelection({
          processes: runnableProcesses,
          timeQuantum,
          algorithmIds: selectedAlgorithmIds,
          useIoBursts: showIoColumn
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
      showInputPrompt(simulationError.message || "Failed to run simulation.");
      return false;
    }
  };

  const runComparison = (selectedAlgorithmIds = null) => {
    const { runnableProcesses, error: validationError } = buildValidatedRunnableProcesses({
      processes,
      showPriorityColumn,
      showIoColumn
    });

    if (validationError) {
      showInputPrompt(validationError);
      return false;
    }

    const hasSelectedAlgorithms =
      Array.isArray(selectedAlgorithmIds) && selectedAlgorithmIds.length;
    const shouldValidateQuantum =
      !hasSelectedAlgorithms || selectedAlgorithmIds.includes("round_robin");

    if (shouldValidateQuantum && !isPositiveIntegerString(String(timeQuantum).trim())) {
      showInputPrompt("Please enter a valid Time Quantum (> 0 integer) for Round Robin.");
      return false;
    }

    try {
      const comparison = hasSelectedAlgorithms
        ? runAlgorithmComparisonBySelection({
            processes: runnableProcesses,
            timeQuantum,
            algorithmIds: selectedAlgorithmIds,
            useIoBursts: showIoColumn
          })
        : runAlgorithmComparison({
            processes: runnableProcesses,
            timeQuantum,
            useIoBursts: showIoColumn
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
      showInputPrompt(comparisonError.message || "Failed to compare algorithms.");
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
    downloadProcessesCsv
  };
}
