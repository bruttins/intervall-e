/**
 * @file TimerEditor.jsx
 * @description Create / Edit timer form for the companion settings page.
 *
 *              Supports both modes:
 *                Mode A — repeating work/rest cycle (FR-01, FR-03)
 *                Mode B — custom ordered phase sequence (FR-02, FR-04, FR-05)
 *
 *              Validation on Save:
 *                - Title required, ≤ 40 chars, unique (FR-18, FR-19)
 *                - Each phase: label ≤ 30 chars, duration 1–5400 s (FR-06)
 *                - Mode A: exactly 2 phases, repeats ≥ 1
 *                - Mode B: at least 1 phase
 *              Errors are shown as a summary box above the Save button.
 */

import PhaseEditor from "./PhaseEditor";
import {
  createTimer,
  createPhase,
  validateTimer,
  validateTitle,
} from "../common/timer-utils.js";
import { DEFAULT_WORK_COLOR, DEFAULT_REST_COLOR } from "../common/constants.js";

// ─── Styles ───────────────────────────────────────────────────────────────────

const S = {
  page: {
    background: "#0A0A1A",
    minHeight: "100vh",
    paddingBottom: "40px",
  },
  topBar: {
    padding: "16px 16px 0",
  },
  backBtn: {
    background: "none",
    border: "none",
    color: "#818CF8",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer",
    padding: "0",
    display: "flex",
    alignItems: "center",
    gap: "4px",
    marginBottom: "20px",
  },
  screenTitle: {
    fontSize: "24px",
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: "-0.5px",
    marginBottom: "24px",
  },
  body: {
    padding: "0 16px",
  },
  fieldGroup: {
    marginBottom: "20px",
  },
  label: {
    display: "block",
    fontSize: "11px",
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: "1px",
    textTransform: "uppercase",
    marginBottom: "8px",
  },
  input: (hasError) => ({
    width: "100%",
    padding: "13px 14px",
    background: "#1E293B",
    border: `1px solid ${hasError ? "#EF4444" : "#334155"}`,
    borderRadius: "12px",
    color: "#F1F5F9",
    fontSize: "16px",
    boxSizing: "border-box",
    outline: "none",
    transition: "border-color 0.15s",
  }),
  errorText: {
    color: "#F87171",
    fontSize: "13px",
    marginTop: "6px",
    fontWeight: "500",
  },
  modeRow: {
    display: "flex",
    gap: "10px",
    marginBottom: "8px",
  },
  modeBtn: (active) => ({
    flex: 1,
    padding: "14px 10px",
    border: `2px solid ${active ? "#6366F1" : "#1E293B"}`,
    borderRadius: "12px",
    background: active ? "rgba(99,102,241,0.12)" : "#1E293B",
    color: active ? "#A5B4FC" : "#64748B",
    fontSize: "15px",
    fontWeight: "700",
    cursor: "pointer",
    textAlign: "center",
    transition: "all 0.15s",
  }),
  modeBtnSub: {
    fontSize: "11px",
    fontWeight: "400",
    display: "block",
    marginTop: "2px",
    opacity: 0.75,
  },
  modeHint: {
    fontSize: "13px",
    color: "#475569",
    lineHeight: "1.6",
    marginBottom: "20px",
    padding: "12px 14px",
    background: "#0F172A",
    borderRadius: "10px",
    border: "1px solid #1E293B",
  },
  sectionTitle: {
    fontSize: "14px",
    fontWeight: "700",
    color: "#94A3B8",
    letterSpacing: "0.5px",
    marginBottom: "12px",
    marginTop: "4px",
  },
  addPhaseBtn: {
    width: "100%",
    padding: "13px",
    background: "transparent",
    border: "2px dashed #1E293B",
    borderRadius: "12px",
    color: "#475569",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    marginTop: "4px",
    marginBottom: "24px",
    transition: "border-color 0.15s, color 0.15s",
  },
  errorBox: {
    background: "rgba(127,29,29,0.25)",
    border: "1px solid rgba(239,68,68,0.3)",
    borderRadius: "12px",
    padding: "14px 16px",
    marginBottom: "20px",
  },
  errorBoxTitle: {
    color: "#FCA5A5",
    fontSize: "14px",
    fontWeight: "700",
    marginBottom: "8px",
  },
  errorItem: {
    color: "#FCA5A5",
    fontSize: "13px",
    lineHeight: "1.6",
  },
  saveBtn: {
    width: "100%",
    padding: "17px",
    background: "linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)",
    color: "#FFFFFF",
    border: "none",
    borderRadius: "14px",
    fontSize: "17px",
    fontWeight: "700",
    cursor: "pointer",
    marginTop: "8px",
    letterSpacing: "0.2px",
    boxShadow: "0 4px 24px rgba(99,102,241,0.35)",
  },
};

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Timer create / edit form.
 *
 * @param {Object}       props
 * @param {Timer | null} props.timer          - Timer to edit; null = create new
 * @param {string[]}     props.existingTitles - Other timers' titles for uniqueness check
 * @param {Function}     props.onSave         - (timer) => void
 * @param {Function}     props.onBack         - () => void
 */
function TimerEditor({ timer, existingTitles, onSave, onBack }) {

  // ── Draft state ───────────────────────────────────────────────────────
  // Fitbit's settings JSX re-runs the function on each settingsStorage change.
  // We use a module-level draft object for ephemeral form state that should
  // NOT be persisted until the user taps Save.

  const isNew = !timer;

  // Initialise draft from existing timer or fresh defaults
  let draft = timer
    ? { ...timer, phases: timer.phases.map((p) => ({ ...p })) }
    : createTimer({}, 0);

  // Local validation state (populated on failed save attempt)
  let validationErrors = [];
  let titleError       = "";

  // ── Field update helpers ──────────────────────────────────────────────

  /** Updates a top-level field on the draft. */
  function setField(key, value) {
    draft = { ...draft, [key]: value };
  }

  /** Replaces the phase at `index` with `updatedPhase`. */
  function updatePhase(index, updatedPhase) {
    draft = {
      ...draft,
      phases: draft.phases.map((p, i) => (i === index ? updatedPhase : p)),
    };
  }

  /** Removes the phase at `index` (Mode B only). */
  function removePhase(index) {
    draft = {
      ...draft,
      phases: draft.phases.filter((_, i) => i !== index),
    };
  }

  /** Appends a new blank phase (Mode B only). */
  function addPhase() {
    const newPhase = createPhase({
      label:           `Phase ${draft.phases.length + 1}`,
      durationSeconds: 60,
      color:           DEFAULT_WORK_COLOR,
    });
    draft = { ...draft, phases: [...draft.phases, newPhase] };
  }

  // ── Save handler ──────────────────────────────────────────────────────

  /**
   * Validates the draft and calls onSave if it passes.
   * Writes errors into the local state arrays so they render inline.
   */
  function handleSave() {
    // Ensure Mode A always has exactly 2 phases
    const toValidate = draft.mode === "A"
      ? {
          ...draft,
          phases: [
            draft.phases[0] || createPhase({ label: "Work",  color: DEFAULT_WORK_COLOR }),
            draft.phases[1] || createPhase({ label: "Rest",  color: DEFAULT_REST_COLOR }),
          ],
        }
      : { ...draft };

    const result = validateTimer(toValidate, existingTitles);

    if (!result.valid) {
      validationErrors = result.errors;
      return; // Stay on form; errors render below
    }

    validationErrors = [];
    onSave(toValidate);
  }

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <Section>
      <div style={S.page}>

        {/* Top bar */}
        <div style={S.topBar}>
          <button style={S.backBtn} onClick={onBack}>
            ← Back to list
          </button>
          <div style={S.screenTitle}>
            {isNew ? "New Timer" : "Edit Timer"}
          </div>
        </div>

        <div style={S.body}>

          {/* Validation error summary */}
          {validationErrors.length > 0 && (
            <div style={S.errorBox}>
              <div style={S.errorBoxTitle}>Please fix the following:</div>
              {validationErrors.map((err, i) => (
                <div key={i} style={S.errorItem}>• {err}</div>
              ))}
            </div>
          )}

          {/* ── Timer name ───────────────────────────────────────────── */}
          <div style={S.fieldGroup}>
            <label style={S.label}>Timer name</label>
            <TextInput
              label="e.g. Morning HIIT, Tabata, Pomodoro…"
              value={draft.title}
              onChange={(val) => {
                setField("title", val);
                const r = validateTitle(val, existingTitles);
                titleError = r.valid ? "" : r.error;
              }}
              style={S.input(!!titleError)}
            />
            {titleError && <div style={S.errorText}>{titleError}</div>}
          </div>

          {/* ── Mode selector ────────────────────────────────────────── */}
          <label style={S.label}>Timer mode</label>
          <div style={S.modeRow}>
            <button
              style={S.modeBtn(draft.mode === "A")}
              onClick={() => setField("mode", "A")}
            >
              Mode A
              <span style={S.modeBtnSub}>Work / Rest</span>
            </button>
            <button
              style={S.modeBtn(draft.mode === "B")}
              onClick={() => setField("mode", "B")}
            >
              Mode B
              <span style={S.modeBtnSub}>Custom sequence</span>
            </button>
          </div>
          <div style={S.modeHint}>
            {draft.mode === "A"
              ? "Two phases (work + rest) repeated for a set number of rounds. Great for standard interval training."
              : "Fully custom sequence of named phases run once from start to finish. Ideal for complex training plans with warm-up, sets, and cool-down."}
          </div>

          {/* ── Mode A: work phase, rest phase, round count ──────────── */}
          {draft.mode === "A" && (
            <>
              <div style={S.sectionTitle}>Phases</div>

              <PhaseEditor
                phase={draft.phases[0] || createPhase({ label: "Work", color: DEFAULT_WORK_COLOR })}
                label="Work Phase"
                canRemove={false}
                onChange={(p) => updatePhase(0, p)}
              />

              <PhaseEditor
                phase={draft.phases[1] || createPhase({ label: "Rest", color: DEFAULT_REST_COLOR })}
                label="Rest Phase"
                canRemove={false}
                onChange={(p) => updatePhase(1, p)}
              />

              <div style={S.fieldGroup}>
                <label style={S.label}>Number of rounds</label>
                <TextInput
                  label="Minimum 1"
                  value={String(draft.repeats || 1)}
                  onChange={(val) =>
                    setField("repeats", Math.max(1, parseInt(val, 10) || 1))
                  }
                  style={S.input(false)}
                />
              </div>
            </>
          )}

          {/* ── Mode B: dynamic phase list ───────────────────────────── */}
          {draft.mode === "B" && (
            <>
              <div style={S.sectionTitle}>
                Phases ({draft.phases.length})
              </div>

              {draft.phases.map((phase, i) => (
                <PhaseEditor
                  key={phase.id}
                  phase={phase}
                  label={`Phase ${i + 1}`}
                  canRemove={draft.phases.length > 1}
                  onChange={(p) => updatePhase(i, p)}
                  onRemove={() => removePhase(i)}
                />
              ))}

              <button style={S.addPhaseBtn} onClick={addPhase}>
                + Add Phase
              </button>
            </>
          )}

          {/* ── Save ──────────────────────────────────────────────────── */}
          <button style={S.saveBtn} onClick={handleSave}>
            Save Timer
          </button>

        </div>
      </div>
    </Section>
  );
}

export default TimerEditor;
