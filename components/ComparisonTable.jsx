"use client";

import { ALGORITHM_OPTIONS } from "@/services/simulationService";

const formatNumber = (value, decimals = 2) => Number(value).toFixed(decimals);

const ALGORITHM_LABEL_MAP = ALGORITHM_OPTIONS.reduce((accumulator, option) => {
  accumulator[option.id] = option.label;
  return accumulator;
}, {});

const getAlgorithmLabel = (row) =>
  ALGORITHM_LABEL_MAP[row.algorithm] || row.label || row.algorithm;

export default function ComparisonTable({ comparisonResult }) {
  return (
    <section className="sim-panel">
      <h2 className="sim-section-title">Algorithm Comparison</h2>

      {!comparisonResult ? (
        <div className="sim-empty">
          Click <strong>Compare Algorithms</strong> to evaluate all algorithms on the
          same process set.
        </div>
      ) : (
        <>
          <p className="sim-inline-note">
            {comparisonResult.processesCount} processes compared at{" "}
            {new Date(comparisonResult.generatedAt).toLocaleTimeString()}.
          </p>

          <div className="sim-table-wrap mt-3">
            <table className="sim-table">
              <thead>
                <tr>
                  <th>Algorithm</th>
                  <th>Avg WT</th>
                  <th>Avg TAT</th>
                  <th>Makespan</th>
                  <th>Throughput</th>
                  <th>Context Switches</th>
                </tr>
              </thead>
              <tbody>
                {comparisonResult.rows.map((row) => (
                  <tr key={row.algorithm}>
                    <td>
                      {getAlgorithmLabel(row)}
                      {row.algorithm === "round_robin" ? ` (q=${row.timeQuantum})` : ""}
                    </td>
                    <td>{formatNumber(row.averageWaitingTime)}</td>
                    <td>{formatNumber(row.averageTurnaroundTime)}</td>
                    <td>{formatNumber(row.makespan, 0)}</td>
                    <td>{formatNumber(row.throughput, 3)}</td>
                    <td>{row.contextSwitches}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
