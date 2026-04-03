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
    saveSimulation
  } = useSimulation();

  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [isCompareMenuOpen, setIsCompareMenuOpen] = useState(false);

  const compareMenuRef = useRef(null);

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

  const handleSave = () => {
    const saved = saveSimulation(saveName);
    if (saved) {
      setIsSaveDialogOpen(false);
      setSaveName("");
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

                {simulationResult ? (
                  <button
                    aria-label="Save simulation"
                    className="sim-icon-btn sim-icon-btn-save"
                    title="Save simulation"
                    type="button"
                    onClick={() => setIsSaveDialogOpen(true)}
                  >
                    <svg
                      fill="none"
                      height="18"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      width="18"
                    >
                      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                      <path d="M17 21v-8H7v8" />
                      <path d="M7 3v5h8" />
                    </svg>
                  </button>
                ) : null}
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

        {isSaveDialogOpen ? (
          <div
            aria-modal="true"
            className="sim-modal-backdrop"
            role="dialog"
            onClick={() => setIsSaveDialogOpen(false)}
          >
            <div className="sim-modal" onClick={(event) => event.stopPropagation()}>
              <h3 className="sim-modal-title">Save Simulation</h3>
              <p className="sim-modal-subtitle">
                Enter a name for this simulation run.
              </p>
              <input
                autoFocus
                className="sim-input mt-3"
                placeholder="e.g. SRTF Test 1"
                type="text"
                value={saveName}
                onChange={(event) => setSaveName(event.target.value)}
              />
              <div className="sim-row mt-3">
                <button className="sim-btn" type="button" onClick={handleSave}>
                  Save
                </button>
                <button
                  className="sim-btn sim-btn-secondary"
                  type="button"
                  onClick={() => setIsSaveDialogOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
