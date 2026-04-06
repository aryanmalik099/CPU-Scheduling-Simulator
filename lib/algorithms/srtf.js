const extractProcessNumber = (id) => Number(String(id).replace(/\D/g, "")) || 0;

const compareByArrivalThenId = (a, b) => {
  if (a.arrivalTime !== b.arrivalTime) {
    return a.arrivalTime - b.arrivalTime;
  }
  return extractProcessNumber(a.id) - extractProcessNumber(b.id);
};

const compareByRemainingTime = (a, b) => {
  if (a.remainingTime !== b.remainingTime) {
    return a.remainingTime - b.remainingTime;
  }
  if (a.arrivalTime !== b.arrivalTime) {
    return a.arrivalTime - b.arrivalTime;
  }
  return extractProcessNumber(a.id) - extractProcessNumber(b.id);
};

const compareByPriorityThenRemainingTime = (a, b) => {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }
  return compareByRemainingTime(a, b);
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

export default function srtf(
  processes,
  { usePriorityForOptionalAlgorithms = false } = {}
) {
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
      .sort(
        usePriorityForOptionalAlgorithms
          ? compareByPriorityThenRemainingTime
          : compareByRemainingTime
      );

    if (!readyQueue.length) {
      const futureArrivals = jobs
        .filter((job) => job.remainingTime > 0)
        .map((job) => job.arrivalTime)
        .filter((arrival) => arrival > currentTime);
      const nextArrival = Math.min(...futureArrivals);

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
