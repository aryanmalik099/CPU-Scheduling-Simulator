const extractProcessNumber = (id) => Number(String(id).replace(/\D/g, "")) || 0;

const compareByArrivalThenId = (a, b) => {
  if (a.arrivalTime !== b.arrivalTime) {
    return a.arrivalTime - b.arrivalTime;
  }
  return extractProcessNumber(a.id) - extractProcessNumber(b.id);
};

const compareByBurstThenArrival = (a, b) => {
  if (a.burstTime !== b.burstTime) {
    return a.burstTime - b.burstTime;
  }
  if (a.arrivalTime !== b.arrivalTime) {
    return a.arrivalTime - b.arrivalTime;
  }
  return extractProcessNumber(a.id) - extractProcessNumber(b.id);
};

const compareByPriorityThenBurstThenArrival = (a, b) => {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }
  return compareByBurstThenArrival(a, b);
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

export default function sjf(
  processes,
  { usePriorityForOptionalAlgorithms = false } = {}
) {
  const jobs = [...processes]
    .sort(compareByArrivalThenId)
    .map((process) => ({ ...process, isComplete: false }));

  const resultsById = {};
  const timeline = [];
  let currentTime = 0;
  let completed = 0;

  while (completed < jobs.length) {
    const readyQueue = jobs
      .filter((job) => !job.isComplete && job.arrivalTime <= currentTime)
      .sort(
        usePriorityForOptionalAlgorithms
          ? compareByPriorityThenBurstThenArrival
          : compareByBurstThenArrival
      );

    if (!readyQueue.length) {
      const upcomingTimes = jobs
        .filter((job) => !job.isComplete)
        .map((job) => job.arrivalTime);
      const nextArrival = Math.min(...upcomingTimes);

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
    const startTime = currentTime;
    const completionTime = startTime + selected.burstTime;
    const turnaroundTime = completionTime - selected.arrivalTime;
    const waitingTime = turnaroundTime - selected.burstTime;

    pushTimelineSegment(timeline, {
      pid: selected.id,
      start: startTime,
      end: completionTime,
      isIdle: false
    });

    selected.isComplete = true;
    resultsById[selected.id] = {
      id: selected.id,
      arrivalTime: selected.arrivalTime,
      burstTime: selected.burstTime,
      priority: selected.priority,
      startTime,
      completionTime,
      turnaroundTime,
      waitingTime
    };

    currentTime = completionTime;
    completed += 1;
  }

  return {
    processes: processes.map((process) => resultsById[process.id]),
    timeline
  };
}
