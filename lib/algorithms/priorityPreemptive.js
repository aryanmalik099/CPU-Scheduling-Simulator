const extractProcessNumber = (id) => Number(String(id).replace(/\D/g, "")) || 0;

const compareByArrivalThenId = (a, b) => {
  if (a.arrivalTime !== b.arrivalTime) {
    return a.arrivalTime - b.arrivalTime;
  }
  return extractProcessNumber(a.id) - extractProcessNumber(b.id);
};

const compareByPriorityThenArrival = (a, b) => {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }
  if (a.arrivalTime !== b.arrivalTime) {
    return a.arrivalTime - b.arrivalTime;
  }
  return extractProcessNumber(a.id) - extractProcessNumber(b.id);
};

const pushTimelineSegment = (timeline, segment) => {
  const last = timeline[timeline.length - 1];
  if (
    last &&
    last.pid === segment.pid &&
    last.isIdle === segment.isIdle &&
    last.end === segment.start
  ) {
    last.end = segment.end;
    return;
  }
  timeline.push(segment);
};

export default function priorityPreemptive(processes) {
  const jobs = [...processes].sort(compareByArrivalThenId).map((process) => ({
    ...process,
    remainingTime: process.burstTime,
    startTime: null
  }));

  const resultsById = {};
  const timeline = [];

  let completed = 0;
  let currentTime = 0;

  while (completed < jobs.length) {
    const readyQueue = jobs
      .filter((job) => job.arrivalTime <= currentTime && job.remainingTime > 0)
      .sort(compareByPriorityThenArrival);

    if (!readyQueue.length) {
      const nextArrival = Math.min(
        ...jobs
          .filter((job) => job.remainingTime > 0 && job.arrivalTime > currentTime)
          .map((job) => job.arrivalTime)
      );

      if (!Number.isFinite(nextArrival)) {
        break;
      }

      pushTimelineSegment(timeline, {
        pid: "IDLE",
        start: currentTime,
        end: nextArrival,
        isIdle: true
      });

      currentTime = nextArrival;
      continue;
    }

    const selected = readyQueue[0];
    if (selected.startTime === null) {
      selected.startTime = currentTime;
    }

    const nextTime = currentTime + 1;
    pushTimelineSegment(timeline, {
      pid: selected.id,
      start: currentTime,
      end: nextTime,
      isIdle: false
    });

    selected.remainingTime -= 1;
    currentTime = nextTime;

    if (selected.remainingTime === 0) {
      const completionTime = currentTime;
      const turnaroundTime = completionTime - selected.arrivalTime;
      const waitingTime = turnaroundTime - selected.burstTime;

      resultsById[selected.id] = {
        id: selected.id,
        arrivalTime: selected.arrivalTime,
        burstTime: selected.burstTime,
        priority: selected.priority,
        startTime: selected.startTime,
        completionTime,
        turnaroundTime,
        waitingTime
      };

      completed += 1;
    }
  }

  return {
    processes: processes.map((process) => resultsById[process.id]),
    timeline
  };
}
