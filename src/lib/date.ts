export const WIB_TIMEZONE = "Asia/Jakarta";

const MONTHS_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const MONTHS_FULL_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const DAYS_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

interface WibParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
  second: number; // 0-59
  weekdayIndex: number; // 0=Minggu .. 6=Sabtu
}

const wibPartsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: WIB_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  weekday: "short",
  hour12: false,
});

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function toDate(value: Date | string | number): Date {
  return value instanceof Date ? value : new Date(value);
}

function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

export function getWibParts(value: Date | string | number): WibParts {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Tanggal tidak valid");
  }

  const parts = wibPartsFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }

  const hourRaw = Number(map.hour);
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: hourRaw === 24 ? 0 : hourRaw,
    minute: Number(map.minute),
    second: Number(map.second),
    weekdayIndex: WEEKDAY_MAP[map.weekday] ?? 0,
  };
}

export interface FormatTanggalWibOptions {
  includeDay?: boolean;
  includeTime?: boolean;
}

/**
 * Format Date in Asia/Jakarta (WIB) using Indonesian month & day names.
 * Examples:
 * - formatTanggalWIB(d) -> "5 Des 2026"
 * - formatTanggalWIB(d, { includeTime: true }) -> "5 Des 2026, 16:23 WIB"
 * - formatTanggalWIB(d, { includeDay: true, includeTime: true }) -> "Sabtu, 5 Des 2026, 16:23 WIB"
 */
export function formatTanggalWIB(
  value: Date | string | number,
  options: FormatTanggalWibOptions = {}
): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const p = getWibParts(date);
  const monthName = MONTHS_SHORT_ID[p.month - 1];
  const datePart = `${p.day} ${monthName} ${p.year}`;
  const withDay = options.includeDay
    ? `${DAYS_ID[p.weekdayIndex]}, ${datePart}`
    : datePart;

  if (options.includeTime) {
    return `${withDay}, ${pad2(p.hour)}:${pad2(p.minute)} WIB`;
  }
  return withDay;
}

/**
 * Format only hour and minute in WIB: "16:23 WIB".
 */
export function formatJamWIB(value: Date | string | number): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  const p = getWibParts(date);
  return `${pad2(p.hour)}:${pad2(p.minute)} WIB`;
}

/**
 * Return YYYY-MM-DD in Asia/Jakarta.
 */
export function getWibDateKey(value: Date | string | number = new Date()): string {
  const p = getWibParts(value);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

/**
 * Return YYYYMMDD in Asia/Jakarta (for invoice numbering HLX-YYYYMMDD-NNN).
 */
export function getWibCompactDate(
  value: Date | string | number = new Date()
): string {
  const p = getWibParts(value);
  return `${p.year}${pad2(p.month)}${pad2(p.day)}`;
}

/**
 * Return YYYY-MM in Asia/Jakarta.
 */
export function getWibMonthKey(
  value: Date | string | number = new Date()
): string {
  const p = getWibParts(value);
  return `${p.year}-${pad2(p.month)}`;
}

/**
 * Convert a WIB date key ("YYYY-MM-DD") to UTC Date boundaries covering 00:00:00.000 to 23:59:59.999 WIB.
 */
export function getWibDayRangeUtc(dateKey: string): { start: Date; end: Date } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    throw new Error("Format tanggal harus YYYY-MM-DD");
  }
  const start = new Date(`${dateKey}T00:00:00.000+07:00`);
  const end = new Date(`${dateKey}T23:59:59.999+07:00`);
  return { start, end };
}

/**
 * Convert a WIB month key ("YYYY-MM") to UTC Date boundaries covering the full month in WIB.
 */
export function getWibMonthRangeUtc(monthKey: string): {
  start: Date;
  end: Date;
} {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) {
    throw new Error("Format bulan harus YYYY-MM");
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const start = new Date(`${monthKey}-01T00:00:00.000+07:00`);
  const end = new Date(`${monthKey}-${pad2(lastDay)}T23:59:59.999+07:00`);
  return { start, end };
}

/**
 * Parse a `<input type="datetime-local">` value ("YYYY-MM-DDTHH:mm") as Asia/Jakarta (+07:00).
 */
export function parseWibDateTimeInput(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/.exec(
    trimmed
  );
  if (!match) {
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const seconds = match[3] ?? "00";
  const parsed = new Date(`${match[1]}T${match[2]}:${seconds}+07:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Format a Date into `<input type="datetime-local">` string in Asia/Jakarta ("YYYY-MM-DDTHH:mm").
 */
export function toWibDateTimeInputValue(
  value: Date | string | number
): string {
  const p = getWibParts(value);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}`;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Compute full elapsed days between `since` and `now`.
 */
export function elapsedDays(
  since: Date | string | number,
  now: Date = new Date()
): number {
  const diffMs = now.getTime() - toDate(since).getTime();
  if (diffMs <= 0) {
    return 0;
  }
  return Math.floor(diffMs / MS_PER_DAY);
}

/**
 * True if an order in `siap_diambil` has waited strictly more than `thresholdDays` (default 3 days = 72 hours).
 */
export function isOverdueReady(
  readySince: Date | string | number,
  now: Date = new Date(),
  thresholdDays = 3
): boolean {
  const diffMs = now.getTime() - toDate(readySince).getTime();
  return diffMs > thresholdDays * MS_PER_DAY;
}

/**
 * Default estimasi selesai: 2 hari setelah sekarang pada pukul 17:00 WIB.
 */
export function getDefaultEstDoneInputValue(now: Date = new Date()): string {
  const twoDaysLater = new Date(now.getTime() + 2 * MS_PER_DAY);
  const dateKey = getWibDateKey(twoDaysLater);
  return `${dateKey}T17:00`;
}

/**
 * Format month key ("YYYY-MM") into full Indonesian month + year ("Desember 2026").
 */
export function formatBulanTahunWIB(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) {
    return monthKey;
  }
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const monthName = MONTHS_FULL_ID[monthIdx];
  if (!monthName) {
    return monthKey;
  }
  return `${monthName} ${year}`;
}
