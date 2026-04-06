const extractProcessNumber = (id) => Number(String(id).replace(/\D/g, "")) || 0;

const compareByArrivalThenId = (a, b) => {
  if (a.arrivalTime !== b.arrivalTime) {
    return a.arrivalTime - b.arrivalTime;
  }
  return extractProcessNumber(a.id) - extractProcessNumber(b.id);
};

const getPriorityValue = (process) =>
  Number.isFinite(process.priority) ? process.priority : 0;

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

const pickNextJob = (queue, usePriorityForRoundRobin) => {
  if (!queue.length) {
    return null;
  }

  if (!usePriorityForRoundRobin) {
    return queue.shift();
  }

  let selectedIndex = 0;
  let selectedPriority = getPriorityValue(queue[0]);

  for (let index = 1; index < queue.length; index += 1) {
    const candidatePriority = getPriorityValue(queue[index]);
    if (candidatePriority < selectedPriority) {
      selectedPriority = candidatePriority;
      selectedIndex = index;
    }
  }

  const [selectedJob] = queue.splice(selectedIndex, 1);
  return selectedJob || null;
};

export default function roundRobin(
  processes,
  quantum,
  {
    usePriorityForRoundRobin = false,
    usePriorityForOptionalAlgorithms = false
  } = {}
) {
  const shouldUsePriority =
    usePriorityForRoundRobin || usePriorityForOptionalAlgorithms;

  const jobs = [...processes].sort(compareByArrivalThenId).map((process) => ({
    ...process,
    remainingTime: process.burstTime,
    startTime: null
  }));

  const timeline = [];
  const queue = [];
  const resultsById = {};

  let pointer = 0;
  let completed = 0;
  let currentTime = 0;

  while (completed < jobs.length) {
    while (pointer < jobs.length && jobs[pointer].arrivalTime <= currentTime) {
      queue.push(jobs[pointer]);
      pointer += 1;
    }

    if (!queue.length) {
      const nextArrival = jobs[pointer]?.arrivalTime;
      if (typeof nextArrival === "number" && currentTime < nextArrival) {
        pushTimelineSegment(timeline, {
          pid: "IDLE",
          start: currentTime,
          end: nextArrival,
          isIdle: true
        });
        currentTime = nextArrival;
        continue;
      }
    }

    const currentJob = pickNextJob(queue, shouldUsePriority);
    if (!currentJob) {
      break;
    }

    if (currentJob.startTime === null) {
      currentJob.startTime = currentTime;
    }

    const runTime = Math.min(currentJob.remainingTime, quantum);
    const endTime = currentTime + runTime;

    pushTimelineSegment(timeline, {
      pid: currentJob.id,
      start: currentTime,
      end: endTime,
      isIdle: false
    });

    currentJob.remainingTime -= runTime;
    currentTime = endTime;

    while (pointer < jobs.length && jobs[pointer].arrivalTime <= currentTime) {
      queue.push(jobs[pointer]);
      pointer += 1;
    }

    if (currentJob.remainingTime > 0) {
      queue.push(currentJob);
      continue;
    }

    const completionTime = currentTime;
    const turnaroundTime = completionTime - currentJob.arrivalTime;
    const waitingTime = turnaroundTime - currentJob.burstTime;

    resultsById[currentJob.id] = {
      id: currentJob.id,
      arrivalTime: currentJob.arrivalTime,
      burstTime: currentJob.burstTime,
      priority: currentJob.priority,
      startTime: currentJob.startTime,
      completionTime,
      turnaroundTime,
      waitingTime
    };

    completed += 1;
  }

  return {
    processes: processes.map((process) => resultsById[process.id]),
    timeline
  };
}
