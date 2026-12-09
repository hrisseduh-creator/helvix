import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTrackingTimeline,
  getNextOrderStatus,
  getOrderProgressStep,
  getStaleReadyInfo,
  getWorkPriorityInfo,
} from "../src/lib/orders";

test("getNextOrderStatus mengembalikan transisi status berurutan hingga diambil", () => {
  assert.deepEqual(getNextOrderStatus("diterima"), {
    nextStatus: "dicuci",
    buttonLabel: "Pindah ke Dicuci",
  });
  assert.deepEqual(getNextOrderStatus("dicuci"), {
    nextStatus: "finishing",
    buttonLabel: "Pindah ke Finishing",
  });
  assert.deepEqual(getNextOrderStatus("finishing"), {
    nextStatus: "siap_diambil",
    buttonLabel: "Pindah ke Siap Diambil / Siap Diantar",
  });
  assert.deepEqual(getNextOrderStatus("siap_diambil"), {
    nextStatus: "diambil",
    buttonLabel: "Tandai Sudah Diambil / Diantar",
  });
  assert.equal(getNextOrderStatus("diambil"), null);
});

test("getStaleReadyInfo hanya menandai stale jika status siap_diambil lebih dari 3 hari", () => {
  const now = new Date("2026-12-05T10:00:00.000Z");
  const readyFourDaysAgo = new Date("2026-12-01T08:00:00.000Z");
  const createdFiveDaysAgo = new Date("2026-11-30T08:00:00.000Z");

  const stale = getStaleReadyInfo(
    "siap_diambil",
    [
      { status: "diterima", changedAt: createdFiveDaysAgo },
      { status: "siap_diambil", changedAt: readyFourDaysAgo },
    ],
    createdFiveDaysAgo,
    now
  );
  assert.equal(stale.isStale, true);
  assert.equal(stale.daysReady, 4);

  const alreadyPickedUp = getStaleReadyInfo(
    "diambil",
    [{ status: "siap_diambil", changedAt: readyFourDaysAgo }],
    createdFiveDaysAgo,
    now
  );
  assert.equal(alreadyPickedUp.isStale, false);

  const yesterday = getStaleReadyInfo(
    "siap_diambil",
    [{ status: "siap_diambil", changedAt: new Date("2026-12-04T10:00:00.000Z") }],
    createdFiveDaysAgo,
    now
  );
  assert.equal(yesterday.isStale, false);
});

test("buildTrackingTimeline membangun 5 tahap timeline vertikal dengan timestamp", () => {
  const t1 = new Date("2026-12-05T03:00:00.000Z");
  const t2 = new Date("2026-12-05T05:00:00.000Z");
  const timeline = buildTrackingTimeline("dicuci", [
    { status: "diterima", changedAt: t1 },
    { status: "dicuci", changedAt: t2 },
  ]);

  assert.equal(timeline.length, 5);
  assert.equal(timeline[0].status, "diterima");
  assert.equal(timeline[0].state, "completed");
  assert.equal(timeline[0].changedAt?.toISOString(), t1.toISOString());

  assert.equal(timeline[1].status, "dicuci");
  assert.equal(timeline[1].state, "current");
  assert.equal(timeline[1].changedAt?.toISOString(), t2.toISOString());

  assert.equal(timeline[2].status, "finishing");
  assert.equal(timeline[2].state, "upcoming");
  assert.equal(timeline[2].changedAt, null);

  assert.equal(timeline[3].status, "siap_diambil");
  assert.equal(timeline[3].state, "upcoming");
  assert.equal(timeline[4].status, "diambil");
  assert.equal(timeline[4].title, "Sudah Diambil / Diantar");

  assert.deepEqual(getOrderProgressStep("siap_diambil"), {
    step: 4,
    totalSteps: 5,
    percent: 80,
  });
});

test("getWorkPriorityInfo mendeteksi order 2-3 hari yang harus segera dikerjakan", () => {
  const now = new Date("2026-12-08T10:00:00.000Z");

  // Order baru masuk (< 24 jam, estimasi 2 hari lagi) -> normal
  const fresh = getWorkPriorityInfo(
    "diterima",
    new Date("2026-12-08T06:00:00.000Z"),
    new Date("2026-12-10T10:00:00.000Z"),
    now
  );
  assert.equal(fresh.needsAttention, false);
  assert.equal(fresh.level, "normal");

  // Order masuk 30 jam lalu (hari ke-2 proses) -> urgent
  const day2 = getWorkPriorityInfo(
    "dicuci",
    new Date("2026-12-07T04:00:00.000Z"),
    new Date("2026-12-09T10:00:00.000Z"),
    now
  );
  assert.equal(day2.needsAttention, true);
  assert.equal(day2.level, "urgent");
  assert.equal(day2.dayNumber, 2);

  // Order melewati estimasi selesai -> overdue
  const overdue = getWorkPriorityInfo(
    "finishing",
    new Date("2026-12-05T08:00:00.000Z"),
    new Date("2026-12-08T09:00:00.000Z"),
    now
  );
  assert.equal(overdue.needsAttention, true);
  assert.equal(overdue.level, "overdue");

  // Order siap diambil -> tidak masuk antrian kerja
  const ready = getWorkPriorityInfo(
    "siap_diambil",
    new Date("2026-12-05T08:00:00.000Z"),
    new Date("2026-12-08T09:00:00.000Z"),
    now
  );
  assert.equal(ready.needsAttention, false);
});
