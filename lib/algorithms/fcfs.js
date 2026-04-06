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
  return compareByArrivalThenId(a, b);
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

export default function fcfs(
  processes,
  { usePriorityForOptionalAlgorithms = false } = {}
) {
  const jobs = [...processes]
    .sort(compareByArrivalThenId)
    .map((process) => ({ ...process, isComplete: false }));
  const timeline = [];
  const resultsById = {};
  let currentTime = 0;
  let completed = 0;

  while (completed < jobs.length) {
    const readyQueue = jobs
      .filter((job) => !job.isComplete && job.arrivalTime <= currentTime)
      .sort(
        usePriorityForOptionalAlgorithms
          ? compareByPriorityThenArrival
          : compareByArrivalThenId
      );

    if (!readyQueue.length) {
      const nextArrival = Math.min(
        ...jobs
          .filter((job) => !job.isComplete)
          .map((job) => job.arrivalTime)
      );

      pushTimelineSegment(timeline, {
        pid: "IDLE",
        start: currentTime,
        end: nextArrival,
        isIdle: true
      });
      currentTime = nextArrival;
      continue;
    }

    const job = readyQueue[0];
    const startTime = currentTime;
    const completionTime = startTime + job.burstTime;
    const turnaroundTime = completionTime - job.arrivalTime;
    const waitingTime = turnaroundTime - job.burstTime;

    pushTimelineSegment(timeline, {
      pid: job.id,
      start: startTime,
      end: completionTime,
      isIdle: false
    });

    resultsById[job.id] = {
      id: job.id,
      arrivalTime: job.arrivalTime,
      burstTime: job.burstTime,
      priority: job.priority,
      startTime,
      completionTime,
      turnaroundTime,
      waitingTime
    };

    job.isComplete = true;
    currentTime = completionTime;
    completed += 1;
  }

  return {
    processes: processes.map((process) => resultsById[process.id]),
    timeline
  };
}
