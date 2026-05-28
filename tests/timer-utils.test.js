/**
 * @file timer-utils.test.js
 * @description Unit tests for common/timer-utils.js.
 *              Tests every pure logic function: validation, factory functions,
 *              runtime helpers, and reorder logic.
 *
 *              Test case references map to the specification matrix:
 *                TC-03  isTimerCapReached at limit
 *                TC-05  duplicate title blocked on save
 *                TC-06  duration below 1 s blocked
 *                TC-07  duration above 5400 s blocked
 *                TC-09  Mode B phase order preserved
 *                TC-10  Mode B runs phases exactly once
 *                TC-11  Mode B with zero phases blocked
 *                TC-14  editing to duplicate title blocked
 *                TC-19  sortOrder updated after reorder
 *                TC-21  default timer present and correct
 *
 * Run with: npm test
 */

import {
  generateUUID,
  validateTitle,
  validatePhaseDuration,
  validatePhaseLabel,
  validateTimer,
  isTimerCapReached,
  createPhase,
  createTimer,
  createDefaultTimer,
  expandPhasesForExecution,
  formatDuration,
  reorderTimers,
} from "../common/timer-utils.js";

import {
  MAX_TIMERS,
  DEFAULT_TIMER_CONFIG,
} from "../common/constants.js";

// ─────────────────────────────────────────────────────────────────────────────
// generateUUID
// ─────────────────────────────────────────────────────────────────────────────

describe("generateUUID", () => {
  test("returns a string", () => {
    expect(typeof generateUUID()).toBe("string");
  });

  test("conforms to UUID v4 format", () => {
    expect(generateUUID()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
  });

  test("produces unique values across 100 calls", () => {
    const ids = new Set(Array.from({ length: 100 }, generateUUID));
    expect(ids.size).toBe(100);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// validateTitle
// ─────────────────────────────────────────────────────────────────────────────

describe("validateTitle", () => {
  test("accepts a valid unique title", () => {
    expect(validateTitle("Morning HIIT", ["Evening Run"]).valid).toBe(true);
  });

  test("rejects an empty string", () => {
    const r = validateTitle("");
    expect(r.valid).toBe(false);
    expect(r.error).toBeTruthy();
  });

  test("rejects a whitespace-only string", () => {
    expect(validateTitle("   ").valid).toBe(false);
  });

  test("rejects a title exceeding 40 characters", () => {
    expect(validateTitle("A".repeat(41)).valid).toBe(false);
  });

  test("accepts a title of exactly 40 characters", () => {
    expect(validateTitle("A".repeat(40)).valid).toBe(true);
  });

  test("rejects a duplicate title — TC-05, TC-14", () => {
    const r = validateTitle("morning hiit", ["Morning HIIT"]);
    expect(r.valid).toBe(false);
    expect(r.error).toMatch(/already exists/i);
  });

  test("duplicate check is case-insensitive", () => {
    expect(validateTitle("TABATA", ["tabata"]).valid).toBe(false);
  });

  test("accepts a title when no existing titles are provided", () => {
    expect(validateTitle("Solo Timer").valid).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// validatePhaseDuration
// ─────────────────────────────────────────────────────────────────────────────

describe("validatePhaseDuration", () => {
  test("accepts the minimum of 1 second", () => {
    expect(validatePhaseDuration(1).valid).toBe(true);
  });

  test("accepts the maximum of 5400 seconds", () => {
    expect(validatePhaseDuration(5400).valid).toBe(true);
  });

  test("rejects 0 seconds — TC-06", () => {
    expect(validatePhaseDuration(0).valid).toBe(false);
  });

  test("rejects negative values", () => {
    expect(validatePhaseDuration(-1).valid).toBe(false);
  });

  test("rejects 5401 seconds — TC-07", () => {
    expect(validatePhaseDuration(5401).valid).toBe(false);
  });

  test("rejects non-integer (float)", () => {
    expect(validatePhaseDuration(30.5).valid).toBe(false);
  });

  test("rejects NaN", () => {
    expect(validatePhaseDuration(NaN).valid).toBe(false);
  });

  test("rejects a string that cannot parse to an integer", () => {
    expect(validatePhaseDuration("abc").valid).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// validatePhaseLabel
// ─────────────────────────────────────────────────────────────────────────────

describe("validatePhaseLabel", () => {
  test("accepts a short valid label", () => {
    expect(validatePhaseLabel("Work").valid).toBe(true);
  });

  test("accepts exactly 30 characters", () => {
    expect(validatePhaseLabel("A".repeat(30)).valid).toBe(true);
  });

  test("rejects an empty label", () => {
    expect(validatePhaseLabel("").valid).toBe(false);
  });

  test("rejects a label exceeding 30 characters", () => {
    expect(validatePhaseLabel("A".repeat(31)).valid).toBe(false);
  });

  test("rejects null/undefined gracefully", () => {
    expect(validatePhaseLabel(null).valid).toBe(false);
    expect(validatePhaseLabel(undefined).valid).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// validateTimer
// ─────────────────────────────────────────────────────────────────────────────

describe("validateTimer", () => {
  test("accepts a valid Mode A timer", () => {
    const t = createTimer({
      title: "HIIT",
      mode: "A",
      repeats: 4,
      phases: [
        createPhase({ label: "Work", durationSeconds: 1800 }),
        createPhase({ label: "Rest", durationSeconds: 240 }),
      ],
    });
    const r = validateTimer(t);
    expect(r.valid).toBe(true);
    expect(r.errors).toHaveLength(0);
  });

  test("accepts a valid Mode B timer", () => {
    const t = createTimer({
      title: "Custom",
      mode: "B",
      phases: [
        createPhase({ label: "Warm-up",  durationSeconds: 300 }),
        createPhase({ label: "Work",     durationSeconds: 600 }),
        createPhase({ label: "Cool-down",durationSeconds: 180 }),
      ],
    });
    expect(validateTimer(t).valid).toBe(true);
  });

  test("rejects Mode B timer with zero phases — TC-11", () => {
    const t = createTimer({ title: "Empty", mode: "B", phases: [] });
    const r = validateTimer(t);
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => /phase/i.test(e))).toBe(true);
  });

  test("rejects Mode A timer with repeats < 1", () => {
    const t = createTimer({ title: "Bad", mode: "A", repeats: 0 });
    expect(validateTimer(t).valid).toBe(false);
  });

  test("rejects Mode A timer with repeats set to a float", () => {
    const t = createTimer({ title: "Floaty", mode: "A", repeats: 2.5 });
    expect(validateTimer(t).valid).toBe(false);
  });

  test("rejects a duplicate title — TC-05", () => {
    const t = createTimer({ title: "HIIT" });
    expect(validateTimer(t, ["HIIT"]).valid).toBe(false);
  });

  test("collects multiple errors simultaneously", () => {
    const t = createTimer({ title: "", mode: "B", phases: [] });
    const r = validateTimer(t);
    expect(r.errors.length).toBeGreaterThan(1);
  });

  test("rejects a phase with duration 0 inside an otherwise valid timer", () => {
    const t = createTimer({
      title: "Bad Phase",
      mode: "A",
      repeats: 3,
      phases: [
        createPhase({ label: "Work", durationSeconds: 0 }),
        createPhase({ label: "Rest", durationSeconds: 60 }),
      ],
    });
    expect(validateTimer(t).valid).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// isTimerCapReached
// ─────────────────────────────────────────────────────────────────────────────

describe("isTimerCapReached", () => {
  test("returns false at 0", () => {
    expect(isTimerCapReached(0)).toBe(false);
  });

  test("returns false at 9 (one slot remaining)", () => {
    expect(isTimerCapReached(9)).toBe(false);
  });

  test("returns true at exactly MAX_TIMERS (10) — TC-03", () => {
    expect(isTimerCapReached(MAX_TIMERS)).toBe(true);
  });

  test("returns true above MAX_TIMERS", () => {
    expect(isTimerCapReached(MAX_TIMERS + 1)).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// createDefaultTimer
// ─────────────────────────────────────────────────────────────────────────────

describe("createDefaultTimer — TC-21", () => {
  let dt;
  beforeEach(() => { dt = createDefaultTimer(); });

  test("has the correct title", () => {
    expect(dt.title).toBe(DEFAULT_TIMER_CONFIG.title);
  });

  test("is Mode A", () => {
    expect(dt.mode).toBe("A");
  });

  test("has correct repeat count", () => {
    expect(dt.repeats).toBe(DEFAULT_TIMER_CONFIG.repeats);
  });

  test("work phase is 30 minutes (1800 s)", () => {
    expect(dt.phases[0].durationSeconds).toBe(DEFAULT_TIMER_CONFIG.workDurationSeconds);
  });

  test("rest phase is 4 minutes (240 s)", () => {
    expect(dt.phases[1].durationSeconds).toBe(DEFAULT_TIMER_CONFIG.restDurationSeconds);
  });

  test("passes full validation", () => {
    expect(validateTimer(dt).valid).toBe(true);
  });

  test("has unique IDs on each call", () => {
    const a = createDefaultTimer();
    const b = createDefaultTimer();
    expect(a.id).not.toBe(b.id);
    expect(a.phases[0].id).not.toBe(b.phases[0].id);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// expandPhasesForExecution
// ─────────────────────────────────────────────────────────────────────────────

describe("expandPhasesForExecution", () => {
  test("Mode A: expands [work, rest] × repeats", () => {
    const t = createTimer({
      mode: "A",
      repeats: 3,
      phases: [
        createPhase({ label: "Work", durationSeconds: 1800 }),
        createPhase({ label: "Rest", durationSeconds: 240 }),
      ],
    });
    const out = expandPhasesForExecution(t);
    expect(out).toHaveLength(6);
    expect(out[0].label).toBe("Work");
    expect(out[1].label).toBe("Rest");
    expect(out[4].label).toBe("Work");
    expect(out[5].label).toBe("Rest");
  });

  test("Mode A with 1 repeat produces exactly 2 phases", () => {
    const t = createTimer({ mode: "A", repeats: 1 });
    expect(expandPhasesForExecution(t)).toHaveLength(2);
  });

  test("Mode B returns phases unchanged — TC-10 (runs once)", () => {
    const phases = [
      createPhase({ label: "Warm-up" }),
      createPhase({ label: "Work" }),
      createPhase({ label: "Cool-down" }),
    ];
    const t = createTimer({ mode: "B", phases });
    const out = expandPhasesForExecution(t);
    expect(out).toHaveLength(3);
    expect(out[0].label).toBe("Warm-up");
    expect(out[2].label).toBe("Cool-down");
  });

  test("Mode B preserves exact phase order — TC-09", () => {
    const labels = ["A", "B", "C", "D", "E"];
    const phases = labels.map((l) => createPhase({ label: l }));
    const t = createTimer({ mode: "B", phases });
    expect(expandPhasesForExecution(t).map((p) => p.label)).toEqual(labels);
  });

  test("does not mutate the original phases array", () => {
    const t = createTimer({ mode: "B" });
    const original = [...t.phases];
    expandPhasesForExecution(t);
    expect(t.phases).toEqual(original);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// formatDuration
// ─────────────────────────────────────────────────────────────────────────────

describe("formatDuration", () => {
  test("formats 0 as 00:00", () => {
    expect(formatDuration(0)).toBe("00:00");
  });

  test("formats 90 seconds as 01:30", () => {
    expect(formatDuration(90)).toBe("01:30");
  });

  test("formats 3600 seconds (1 hour) as 60:00", () => {
    expect(formatDuration(3600)).toBe("60:00");
  });

  test("formats 5400 seconds (90 min) as 90:00", () => {
    expect(formatDuration(5400)).toBe("90:00");
  });

  test("floors fractional seconds (61.9 → 01:01)", () => {
    expect(formatDuration(61.9)).toBe("01:01");
  });

  test("clamps negative values to 00:00", () => {
    expect(formatDuration(-5)).toBe("00:00");
  });

  test("zero-pads single-digit seconds (65 → 01:05)", () => {
    expect(formatDuration(65)).toBe("01:05");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// reorderTimers
// ─────────────────────────────────────────────────────────────────────────────

describe("reorderTimers", () => {
  let timers;
  beforeEach(() => {
    timers = [
      createTimer({ title: "A" }, 0),
      createTimer({ title: "B" }, 1),
      createTimer({ title: "C" }, 2),
    ];
  });

  test("moves an item forward (0 → 2)", () => {
    expect(reorderTimers(timers, 0, 2).map((t) => t.title)).toEqual(["B", "C", "A"]);
  });

  test("moves an item backward (2 → 0)", () => {
    expect(reorderTimers(timers, 2, 0).map((t) => t.title)).toEqual(["C", "A", "B"]);
  });

  test("moves middle item to top (1 → 0)", () => {
    expect(reorderTimers(timers, 1, 0).map((t) => t.title)).toEqual(["B", "A", "C"]);
  });

  test("updates sortOrder values after reorder — TC-19", () => {
    const result = reorderTimers(timers, 0, 2);
    result.forEach((t, i) => expect(t.sortOrder).toBe(i));
  });

  test("same-index reorder is a no-op", () => {
    expect(reorderTimers(timers, 1, 1).map((t) => t.title)).toEqual(["A", "B", "C"]);
  });

  test("does not mutate the original array", () => {
    const originalTitles = timers.map((t) => t.title);
    reorderTimers(timers, 0, 2);
    expect(timers.map((t) => t.title)).toEqual(originalTitles);
  });
});
