const HEADER_ALIASES = {
  id: new Set(["id", "pid", "processid", "processnumber"]),
  arrivalTime: new Set(["arrivaltime", "arrival"]),
  burstTime: new Set(["bursttime", "burst", "cpu1time", "cpu1", "firstcputime"]),
  priority: new Set(["priority", "priorityqueue", "prioritylevel"]),
  ioTime: new Set(["iotime", "io", "ioutime", "inputoutputtime"]),
  cpu2Time: new Set(["cpu2time", "cpu2", "secondcputime", "secondburst"])
};

const normalizeHeaderName = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

const isBlankCell = (value) => String(value ?? "").trim() === "";

const quoteCsvCell = (value) => {
  const stringValue = String(value ?? "");

  if (/[",\r\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }

  return stringValue;
};

const parseCsvRows = (csvText) => {
  const text = String(csvText ?? "").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const nextCharacter = text[index + 1];

    if (inQuotes) {
      if (character === '"') {
        if (nextCharacter === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += character;
      }
      continue;
    }

    if (character === '"') {
      inQuotes = true;
      continue;
    }

    if (character === ",") {
      row.push(cell);
      cell = "";
      continue;
    }

    if (character === "\r" || character === "\n") {
      if (character === "\r" && nextCharacter === "\n") {
        index += 1;
      }

      row.push(cell);
      if (row.some((value) => !isBlankCell(value))) {
        rows.push(row);
      }
      row = [];
      cell = "";
      continue;
    }

    cell += character;
  }

  row.push(cell);
  if (row.some((value) => !isBlankCell(value))) {
    rows.push(row);
  }

  return rows;
};

const resolveCanonicalHeader = (header) => {
  const normalized = normalizeHeaderName(header);

  for (const [canonicalName, aliases] of Object.entries(HEADER_ALIASES)) {
    if (aliases.has(normalized)) {
      return canonicalName;
    }
  }

  return null;
};

const buildHeaderIndexMap = (headerRow) => {
  const columnMap = {};

  headerRow.forEach((header, index) => {
    const canonicalName = resolveCanonicalHeader(header);
    if (canonicalName && columnMap[canonicalName] === undefined) {
      columnMap[canonicalName] = index;
    }
  });

  return columnMap;
};

const createUniqueProcessId = (rawId, fallbackIndex, usedIds) => {
  const trimmedId = String(rawId ?? "").trim();
  const baseId = trimmedId || `P${fallbackIndex + 1}`;
  let candidate = baseId;
  let suffix = 2;

  while (usedIds.has(candidate)) {
    candidate = `${baseId}_${suffix}`;
    suffix += 1;
  }

  usedIds.add(candidate);
  return candidate;
};

export const parseProcessTableCsv = (csvText) => {
  const rows = parseCsvRows(csvText);

  if (!rows.length) {
    throw new Error(
      "CSV file is empty. Include a header row with at least arrivalTime and burstTime."
    );
  }

  const headerRow = rows[0];
  const columnMap = buildHeaderIndexMap(headerRow);

  if (columnMap.arrivalTime === undefined || columnMap.burstTime === undefined) {
    throw new Error(
      "CSV file must include arrivalTime and burstTime columns."
    );
  }

  const showPriorityColumn = columnMap.priority !== undefined;
  const showIoColumn =
    columnMap.ioTime !== undefined || columnMap.cpu2Time !== undefined;
  const usedIds = new Set();

  const processes = rows.slice(1).flatMap((row) => {
    if (!row.length || row.every((value) => isBlankCell(value))) {
      return [];
    }

    const processIndex = usedIds.size;
    const id = createUniqueProcessId(
      columnMap.id !== undefined ? row[columnMap.id] : "",
      processIndex,
      usedIds
    );

    return [
      {
        id,
        arrivalTime: String(row[columnMap.arrivalTime] ?? "").trim(),
        burstTime: String(row[columnMap.burstTime] ?? "").trim(),
        priority:
          columnMap.priority !== undefined
            ? String(row[columnMap.priority] ?? "").trim()
            : "",
        ioTime:
          columnMap.ioTime !== undefined
            ? String(row[columnMap.ioTime] ?? "").trim()
            : "",
        cpu2Time:
          columnMap.cpu2Time !== undefined
            ? String(row[columnMap.cpu2Time] ?? "").trim()
            : ""
      }
    ];
  });

  if (!processes.length) {
    throw new Error("CSV file does not contain any process rows.");
  }

  return {
    processes,
    showPriorityColumn,
    showIoColumn
  };
};

export const buildProcessTableCsv = ({
  processes,
  showPriorityColumn,
  showIoColumn
}) => {
  const columns = ["id", "arrivalTime", "burstTime"];

  if (showIoColumn) {
    columns.push("ioTime");
    columns.push("cpu2Time");
  }

  if (showPriorityColumn) {
    columns.push("priority");
  }

  const dataColumns = columns.filter((column) => column !== "id");
  const visibleRows = (Array.isArray(processes) ? processes : []).filter((process) =>
    dataColumns.some((column) => !isBlankCell(process?.[column]))
  );

  if (!visibleRows.length) {
    throw new Error("Add at least one process before exporting CSV.");
  }

  const lines = [columns.join(",")];

  for (const process of visibleRows) {
    lines.push(columns.map((column) => quoteCsvCell(process?.[column])).join(","));
  }

  return lines.join("\r\n");
};
