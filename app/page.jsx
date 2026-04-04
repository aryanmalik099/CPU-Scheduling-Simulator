"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ComparisonTable from "@/components/ComparisonTable";
import Controls from "@/components/Controls";
import GanttChart from "@/components/GanttChart";
import PairComparisonView from "@/components/PairComparisonView";
import ProcessTable from "@/components/ProcessTable";
import ResultTable from "@/components/ResultTable";
import useSimulation from "@/hooks/useSimulation";
import { ALGORITHM_OPTIONS } from "@/services/simulationService";

export default function HomePage() {
  const {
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
    addProcessRow,
    updateProcessField,
    deleteProcessRow,
    setAlgorithm,
    setTimeQuantum,
    setShowPriorityColumn,
    setShowIoColumn,
    runCurrentSimulation,
    runComparison,
    clearComparison,
    resetAll,
    importProcessesFromCsv,
    downloadProcessesCsv
  } = useSimulation();

  const [isCompareMenuOpen, setIsCompareMenuOpen] = useState(false);

  const compareMenuRef = useRef(null);
  const csvInputRef = useRef(null);

  const otherAlgorithmOptions = useMemo(
    () => ALGORITHM_OPTIONS.filter((option) => option.id !== algorithm),
    [algorithm]
  );

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!compareMenuRef.current) {
        return;
      }
      if (!compareMenuRef.current.contains(event.target)) {
        setIsCompareMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const handleCsvImportClick = () => {
    csvInputRef.current?.click();
  };

  const handleCsvSaveClick = () => {
    if (typeof window === "undefined") {
      downloadProcessesCsv();
      return;
    }

    const suggestedName = "process-table.csv";
    const userInput = window.prompt("Enter file name for CSV export:", suggestedName);

    if (userInput === null) {
      return;
    }

    downloadProcessesCsv(userInput);
  };

  const handleCsvFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    try {
      const csvText = await file.text();
      importProcessesFromCsv(csvText);
    } catch {
      if (typeof window !== "undefined") {
        window.alert("Failed to read the selected CSV file.");
      }
    }
  };

  const handleCompareWithAlgorithm = (targetAlgorithmId) => {
    runComparison([algorithm, targetAlgorithmId]);
    setIsCompareMenuOpen(false);
  };

  const handleCompareAll = () => {
    runComparison();
    setIsCompareMenuOpen(false);
  };

  return (
    <main className="sim-page">
      <div className="sim-container">
        <header className="sim-header">
          <h1 className="sim-title">CPU Scheduling Algorithm Simulator</h1>
          <p className="sim-subtitle">
            Configure algorithm and processes, then watch the Gantt chart build step-by-step.
          </p>
        </header>

        {error ? <div className="sim-error">{error}</div> : null}

        <div className="space-y-5">
          <section className="sim-panel">
            <Controls
              algorithm={algorithm}
              showIoColumn={showIoColumn}
              showPriorityColumn={showPriorityColumn}
              timeQuantum={timeQuantum}
              onLoadCsv={handleCsvImportClick}
              onSaveCsv={handleCsvSaveClick}
              onAlgorithmChange={setAlgorithm}
              onTimeQuantumChange={setTimeQuantum}
              onToggleIoColumn={setShowIoColumn}
              onTogglePriorityColumn={setShowPriorityColumn}
            />

            <ProcessTable
              activeProcessId={activeProcessId}
              processes={processes}
              showIoColumn={showIoColumn}
              showPriorityColumn={showPriorityColumn}
              onDeleteProcess={deleteProcessRow}
              onFieldChange={updateProcessField}
            />

            <div className="sim-row sim-action-row mt-3">
              <div className="sim-action-main">
                <button className="sim-btn sim-btn-add" type="button" onClick={addProcessRow}>
                  Add Process
                </button>
                <button className="sim-btn" type="button" onClick={runCurrentSimulation}>
                  Run Simulation
                </button>
                <button className="sim-btn sim-btn-danger" type="button" onClick={resetAll}>
                  Reset
                </button>
              </div>

              <div className="sim-compare-actions">
                <div className="sim-compare-menu" ref={compareMenuRef}>
                  <button
                    className="sim-btn sim-btn-compare"
                    type="button"
                    onClick={() => setIsCompareMenuOpen((previous) => !previous)}
                  >
                    Compare with
                  </button>

                  {isCompareMenuOpen ? (
                    <div className="sim-compare-dropdown">
                      {otherAlgorithmOptions.map((option) => (
                        <button
                          key={option.id}
                          className="sim-compare-item"
                          type="button"
                          onClick={() => handleCompareWithAlgorithm(option.id)}
                        >
                          {option.label}
                        </button>
                      ))}
                      <button
                        className="sim-compare-item sim-compare-item-all"
                        type="button"
                        onClick={handleCompareAll}
                      >
                        Compare All
                      </button>
                    </div>
                  ) : null}
                </div>

                {comparisonResult ? (
                  <button
                    aria-label="Clear comparison"
                    className="sim-icon-btn sim-icon-btn-clear"
                    title="Clear comparison"
                    type="button"
                    onClick={clearComparison}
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
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  </button>
                ) : null}
              </div>
            </div>

            <input
              ref={csvInputRef}
              accept=".csv,text/csv"
              hidden
              type="file"
              onChange={handleCsvFileChange}
            />
          </section>

          <section className="space-y-5">
            {comparisonResult?.mode === "selected" && comparisonResult?.rows?.length === 2 ? (
              <PairComparisonView
                comparisonResult={comparisonResult}
                isPairSimulating={isPairSimulating}
                pairPlaybackMap={pairPlaybackMap}
              />
            ) : (
              <>
                {comparisonResult?.mode === "all" ? (
                  <ComparisonTable comparisonResult={comparisonResult} />
                ) : null}
                <GanttChart
                  activeProcessId={activeProcessId}
                  fullTimeline={simulationResult?.timeline || []}
                  isSimulating={isSimulating}
                  timeline={playbackTimeline}
                />
                <ResultTable
                  activeProcessId={activeProcessId}
                  isSimulating={isSimulating}
                  simulationResult={simulationResult}
                />
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
