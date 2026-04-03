"use client";

import { useState } from "react";

const INITIAL_FORM_STATE = {
  arrivalTime: "",
  burstTime: "",
  priority: ""
};

export default function ProcessForm({ nextProcessId, onAddProcess }) {
  const [formState, setFormState] = useState(INITIAL_FORM_STATE);

  const onChange = (field) => (event) => {
    setFormState((previous) => ({
      ...previous,
      [field]: event.target.value
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const didAdd = onAddProcess(formState);
    if (didAdd) {
      setFormState(INITIAL_FORM_STATE);
    }
  };

  return (
    <section className="sim-panel">
      <h2 className="sim-section-title">Add Process</h2>
      <p className="sim-inline-note">Next process id: {nextProcessId}</p>

      <form className="sim-row mt-3" onSubmit={handleSubmit}>
        <div className="sim-field">
          <label className="sim-label" htmlFor="arrival-time">
            Arrival Time
          </label>
          <input
            id="arrival-time"
            className="sim-input"
            min="0"
            placeholder="0"
            type="number"
            value={formState.arrivalTime}
            onChange={onChange("arrivalTime")}
          />
        </div>

        <div className="sim-field">
          <label className="sim-label" htmlFor="burst-time">
            Burst Time
          </label>
          <input
            id="burst-time"
            className="sim-input"
            min="1"
            placeholder="5"
            type="number"
            value={formState.burstTime}
            onChange={onChange("burstTime")}
          />
        </div>

        <div className="sim-field">
          <label className="sim-label" htmlFor="priority-time">
            Priority (Optional)
          </label>
          <input
            id="priority-time"
            className="sim-input"
            min="0"
            placeholder="0"
            type="number"
            value={formState.priority}
            onChange={onChange("priority")}
          />
        </div>

        <button className="sim-btn" type="submit">
          Add Process
        </button>
      </form>
    </section>
  );
}
