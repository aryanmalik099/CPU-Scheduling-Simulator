const extractProcessNumber = (id) => Number(String(id).replace(/\D/g, "")) || 0;

const compareByArrivalThenId = (a, b) => {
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

export default function fcfs(processes) {
  const jobs = [...processes].sort(compareByArrivalThenId);
  const timeline = [];
  const resultsById = {};
  let currentTime = 0;

  for (const job of jobs) {
    if (currentTime < job.arrivalTime) {
      pushTimelineSegment(timeline, {
        pid: "IDLE",
        start: currentTime,
        end: job.arrivalTime,
        isIdle: true
      });
      currentTime = job.arrivalTime;
    }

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
      ...job,
      startTime,
      completionTime,
      turnaroundTime,
      waitingTime
    };

    currentTime = completionTime;
  }

  return {
    processes: processes.map((process) => resultsById[process.id]),
    timeline
  };
}
