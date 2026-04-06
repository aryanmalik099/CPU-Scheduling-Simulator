const extractProcessNumber = (id) => Number(String(id).replace(/\D/g, "")) || 0;

const compareByTimeThenId = (a, b) => {
  if (a.time !== b.time) {
    return a.time - b.time;
  }
  return extractProcessNumber(a.processId) - extractProcessNumber(b.processId);
};

const compareByReadyThenId = (a, b) => {
  if (a.readyTime !== b.readyTime) {
    return a.readyTime - b.readyTime;
  }
  return extractProcessNumber(a.processId) - extractProcessNumber(b.processId);
};

const compareByBurstThenReady = (a, b) => {
  if (a.remainingTime !== b.remainingTime) {
    return a.remainingTime - b.remainingTime;
  }
  return compareByReadyThenId(a, b);
};

const compareByPriorityThenBurstThenReady = (a, b) => {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }
  return compareByBurstThenReady(a, b);
};

const compareByPriorityThenReady = (a, b) => {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }
  return compareByReadyThenId(a, b);
};

const getPriorityValue = (job) => (Number.isFinite(job.priority) ? job.priority : 0);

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

const createPhaseJob = ({ process, phase, readyTime }) => ({
  processId: process.id,
  phase,
  remainingTime: phase === 1 ? process.cpu1Time : process.cpu2Time,
  readyTime,
  priority: process.priority
});

const getRunDuration = ({ algorithm, quantum, currentJob, currentTime, nextEventTime }) => {
  if (algorithm === "round_robin") {
    return Math.min(currentJob.remainingTime, quantum);
  }

  if (algorithm === "priority_preemptive") {
    return Math.min(currentJob.remainingTime, 1);
  }

  if (algorithm === "srtf") {
    if (typeof nextEventTime === "number" && nextEventTime > currentTime) {
      return Math.min(currentJob.remainingTime, nextEventTime - currentTime);
    }
    return currentJob.remainingTime;
  }

  return currentJob.remainingTime;
};

const pickRoundRobinJob = (readyQueue, usePriorityForRoundRobin) => {
  if (!readyQueue.length) {
    return null;
  }

  if (!usePriorityForRoundRobin) {
    return readyQueue.shift();
  }

  let selectedIndex = 0;
  let selectedPriority = getPriorityValue(readyQueue[0]);

  for (let index = 1; index < readyQueue.length; index += 1) {
    const candidatePriority = getPriorityValue(readyQueue[index]);
    if (candidatePriority < selectedPriority) {
      selectedPriority = candidatePriority;
      selectedIndex = index;
    }
  }

  const [selectedJob] = readyQueue.splice(selectedIndex, 1);
  return selectedJob || null;
};

const pickNextJob = (
  algorithm,
  readyQueue,
  {
    usePriorityForRoundRobin = false,
    usePriorityForOptionalAlgorithms = false
  } = {}
) => {
  if (!readyQueue.length) {
    return null;
  }

  if (algorithm === "fcfs") {
    if (usePriorityForOptionalAlgorithms) {
      readyQueue.sort(compareByPriorityThenReady);
    }
    return readyQueue.shift();
  }

  if (algorithm === "round_robin") {
    return pickRoundRobinJob(
      readyQueue,
      usePriorityForRoundRobin || usePriorityForOptionalAlgorithms
    );
  }

  if (algorithm === "sjf" || algorithm === "srtf") {
    readyQueue.sort(
      usePriorityForOptionalAlgorithms
        ? compareByPriorityThenBurstThenReady
        : compareByBurstThenReady
    );
    return readyQueue.shift();
  }

  if (algorithm === "priority" || algorithm === "priority_preemptive") {
    readyQueue.sort(compareByPriorityThenReady);
    return readyQueue.shift();
  }

  return readyQueue.shift();
};

const releaseDueEvents = (eventQueue, readyQueue, currentTime, processMap) => {
  while (eventQueue.length && eventQueue[0].time <= currentTime) {
    const nextEvent = eventQueue.shift();
    const process = processMap[nextEvent.processId];
    if (!process) {
      continue;
    }
    readyQueue.push(
      createPhaseJob({
        process,
        phase: nextEvent.phase,
        readyTime: nextEvent.time
      })
    );
  }
};

const enqueuePhaseEvent = (eventQueue, event) => {
  eventQueue.push(event);
  eventQueue.sort(compareByTimeThenId);
};

export default function ioAwareScheduler(
  processes,
  algorithm,
  quantum,
  {
    usePriorityForRoundRobin = false,
    usePriorityForOptionalAlgorithms = false
  } = {}
) {
  const timeline = [];
  const processMap = processes.reduce((accumulator, process) => {
    accumulator[process.id] = process;
    return accumulator;
  }, {});

  const processStats = processes.reduce((accumulator, process) => {
    accumulator[process.id] = {
      id: process.id,
      arrivalTime: process.arrivalTime,
      burstTime: process.cpu1Time + process.cpu2Time,
      cpu1Time: process.cpu1Time,
      ioTime: process.ioTime,
      cpu2Time: process.cpu2Time,
      priority: process.priority,
      startTime: null,
      completionTime: null,
      waitingTime: 0
    };
    return accumulator;
  }, {});

  const eventQueue = [];
  const readyQueue = [];
  let completed = 0;
  let currentTime = 0;

  [...processes]
    .sort((a, b) => {
      if (a.arrivalTime !== b.arrivalTime) {
        return a.arrivalTime - b.arrivalTime;
      }
      return extractProcessNumber(a.id) - extractProcessNumber(b.id);
    })
    .forEach((process) => {
      enqueuePhaseEvent(eventQueue, {
        time: process.arrivalTime,
        processId: process.id,
        phase: 1
      });
    });

  while (completed < processes.length) {
    releaseDueEvents(eventQueue, readyQueue, currentTime, processMap);

    if (!readyQueue.length) {
      const nextEvent = eventQueue[0];
      if (!nextEvent) {
        break;
      }

      if (currentTime < nextEvent.time) {
        pushTimelineSegment(timeline, {
          pid: "IDLE",
          start: currentTime,
          end: nextEvent.time,
          isIdle: true
        });
        currentTime = nextEvent.time;
      }
      continue;
    }

    const currentJob = pickNextJob(algorithm, readyQueue, {
      usePriorityForRoundRobin,
      usePriorityForOptionalAlgorithms
    });
    if (!currentJob) {
      break;
    }

    const stats = processStats[currentJob.processId];
    stats.waitingTime += currentTime - currentJob.readyTime;
    if (stats.startTime === null) {
      stats.startTime = currentTime;
    }

    const runDuration = getRunDuration({
      algorithm,
      quantum,
      currentJob,
      currentTime,
      nextEventTime: eventQueue[0]?.time
    });
    const endTime = currentTime + runDuration;

    pushTimelineSegment(timeline, {
      pid: currentJob.processId,
      start: currentTime,
      end: endTime,
      isIdle: false
    });

    currentJob.remainingTime -= runDuration;
    currentTime = endTime;

    releaseDueEvents(eventQueue, readyQueue, currentTime, processMap);

    if (currentJob.remainingTime > 0) {
      readyQueue.push({
        ...currentJob,
        readyTime: currentTime
      });
      continue;
    }

    const process = processMap[currentJob.processId];
    if (currentJob.phase === 1) {
      enqueuePhaseEvent(eventQueue, {
        time: currentTime + process.ioTime,
        processId: process.id,
        phase: 2
      });
      continue;
    }

    stats.completionTime = currentTime;
    completed += 1;
  }

  return {
    processes: processes.map((process) => {
      const stats = processStats[process.id];
      const turnaroundTime = stats.completionTime - stats.arrivalTime;
      return {
        id: stats.id,
        arrivalTime: stats.arrivalTime,
        burstTime: stats.burstTime,
        priority: stats.priority,
        cpu1Time: stats.cpu1Time,
        ioTime: stats.ioTime,
        cpu2Time: stats.cpu2Time,
        startTime: stats.startTime,
        completionTime: stats.completionTime,
        turnaroundTime,
        waitingTime: stats.waitingTime
      };
    }),
    timeline
  };
}
