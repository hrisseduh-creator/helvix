import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  STALE_READY_DAYS,
  type OrderStatus,
} from "./constants";
import { elapsedDays, isOverdueReady } from "./date";

export interface StatusLogLite {
  status: string;
  changedAt: Date | string;
}

/**
 * Resolve the next order status and button label, or null if already completed (`diambil`).
 */
export function getNextOrderStatus(currentStatus: string): {
  nextStatus: OrderStatus;
  buttonLabel: string;
} | null {
  const meta = ORDER_STATUS_META[currentStatus as OrderStatus];
  if (!meta || !meta.nextStatus || !meta.nextButtonLabel) {
    return null;
  }
  return {
    nextStatus: meta.nextStatus,
    buttonLabel: meta.nextButtonLabel,
  };
}

/**
 * Determine when an order entered `siap_diambil`, falling back to `createdAt`.
 */
export function getReadySinceDate(
  statusLogs: StatusLogLite[],
  createdAt: Date | string
): Date {
  const readyLogs = statusLogs
    .filter((log) => log.status === "siap_diambil")
    .sort(
      (a, b) =>
        new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
    );
  const raw = readyLogs[0]?.changedAt ?? createdAt;
  return raw instanceof Date ? raw : new Date(raw);
}

/**
 * Check if an order in `siap_diambil` has been waiting > 3 days and compute elapsed days.
 */
export function getStaleReadyInfo(
  status: string,
  statusLogs: StatusLogLite[],
  createdAt: Date | string,
  now: Date = new Date()
): { isStale: boolean; daysReady: number; readySince: Date } {
  const readySince = getReadySinceDate(statusLogs, createdAt);
  if (status !== "siap_diambil") {
    return { isStale: false, daysReady: 0, readySince };
  }
  const daysReady = elapsedDays(readySince, now);
  const isStale = isOverdueReady(readySince, now, STALE_READY_DAYS);
  return { isStale, daysReady, readySince };
}

export type TimelineStepState = "completed" | "current" | "upcoming";

export interface TrackingTimelineStep {
  status: OrderStatus;
  title: string;
  description: string;
  state: TimelineStepState;
  changedAt: Date | null;
}

/**
 * Build 5-stage vertical tracking timeline with timestamps from `status_logs`.
 */
export function buildTrackingTimeline(
  currentStatus: string,
  statusLogs: StatusLogLite[]
): TrackingTimelineStep[] {
  const currentIdx = ORDER_STATUSES.indexOf(currentStatus as OrderStatus);
  const effectiveIdx = currentIdx >= 0 ? currentIdx : 0;

  const logByStatus = new Map<string, Date>();
  for (const log of statusLogs) {
    const dt =
      log.changedAt instanceof Date ? log.changedAt : new Date(log.changedAt);
    if (!Number.isNaN(dt.getTime())) {
      logByStatus.set(log.status, dt);
    }
  }

  return ORDER_STATUSES.map((status, idx) => {
    const meta = ORDER_STATUS_META[status];
    let state: TimelineStepState = "upcoming";
    if (idx < effectiveIdx) {
      state = "completed";
    } else if (idx === effectiveIdx) {
      state = status === "diambil" ? "completed" : "current";
    }

    const loggedTime = idx <= effectiveIdx ? (logByStatus.get(status) ?? null) : null;

    return {
      status,
      title: meta.trackingLabel,
      description: meta.trackingDescription,
      state,
      changedAt: loggedTime,
    };
  });
}

/**
 * Compute 1-based stage step index (1..5) and completion percentage for visual progress bars.
 */
export function getOrderProgressStep(status: string): {
  step: number;
  totalSteps: number;
  percent: number;
} {
  const idx = ORDER_STATUSES.indexOf(status as OrderStatus);
  const step = idx >= 0 ? idx + 1 : 1;
  const totalSteps = ORDER_STATUSES.length;
  const percent = Math.round((step / totalSteps) * 100);
  return { step, totalSteps, percent };
}

export type WorkPriorityLevel = "normal" | "urgent" | "overdue";

export interface WorkPriorityInfo {
  needsAttention: boolean;
  level: WorkPriorityLevel;
  dayNumber: number;
  badgeText: string;
}

const MS_PER_HOUR = 60 * 60 * 1000;

/**
 * Hitung prioritas pengerjaan untuk order yang masih dalam proses (target 2-3 hari).
 * Order aktif (`diterima`, `dicuci`, `finishing`) yang masuk >= 24 jam atau <= 24 jam sebelum estimasi selesai
 * ditandai agar segera dikerjakan.
 */
export function getWorkPriorityInfo(
  status: string,
  createdAt: Date | string,
  estDoneAt: Date | string | null,
  now: Date = new Date()
): WorkPriorityInfo {
  const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
  const elapsedHours = Math.max(
    0,
    (now.getTime() - created.getTime()) / MS_PER_HOUR
  );
  const dayNumber = Math.floor(elapsedHours / 24) + 1;

  if (status === "siap_diambil" || status === "diambil") {
    return {
      needsAttention: false,
      level: "normal",
      dayNumber,
      badgeText: `Hari ke-${dayNumber}`,
    };
  }

  const estDate =
    estDoneAt instanceof Date
      ? estDoneAt
      : estDoneAt
        ? new Date(estDoneAt)
        : null;
  const hoursUntilDue = estDate
    ? (estDate.getTime() - now.getTime()) / MS_PER_HOUR
    : null;

  const isOverdue =
    (hoursUntilDue !== null && hoursUntilDue <= 0) || elapsedHours >= 72;
  if (isOverdue) {
    return {
      needsAttention: true,
      level: "overdue",
      dayNumber,
      badgeText: `Segera Kerjakan (Hari ke-${dayNumber} • Lewat Target)`,
    };
  }

  const isDueSoon =
    elapsedHours >= 24 || (hoursUntilDue !== null && hoursUntilDue <= 24);
  if (isDueSoon) {
    const dueHint =
      hoursUntilDue !== null
        ? `Sisa ${Math.max(1, Math.ceil(hoursUntilDue))} jam`
        : `Proses Hari ke-${dayNumber}`;
    return {
      needsAttention: true,
      level: "urgent",
      dayNumber,
      badgeText: `Segera Kerjakan (${dueHint})`,
    };
  }

  return {
    needsAttention: false,
    level: "normal",
    dayNumber,
    badgeText: `Hari ke-${dayNumber}`,
  };
}
