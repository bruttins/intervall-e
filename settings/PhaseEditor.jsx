/**
 * @file PhaseEditor.jsx
 * @description Inline phase editor card used inside TimerEditor.
 *              Renders a compact card with:
 *                - Phase label text input  (FR-04, FR-05)
 *                - Duration input (MM:SS)  (FR-06)
 *                - Colour swatch picker    (8 preset swatches)
 *                - Optional remove button  (Mode B only)
 */

import {
  COLOR_SWATCHES,
  MIN_PHASE_DURATION_SECONDS,
  MAX_PHASE_DURATION_SECONDS,
} from "../common/constants.js";

// ─── Styles ───────────────────────────────────────────────────────────────────

const S = {
  card: {
    background: "#0F172A",
    border: "1px solid #1E293B",
    borderRadius: "14px",
    padding: "16px",
    marginBottom: "12px",
  },
  cardHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "14px",
  },
  cardTitle: {
    fontSize: "11px",
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: "1px",
    textTransform: "uppercase",
  },
  removeBtn: {
    background: "none",
    border: "none",
    color: "#475569",
    fontSize: "17px",
    cursor: "pointer",
    padding: "2px 6px",
    lineHeight: 1,
    borderRadius: "6px",
    transition: "color 0.1s",
  },
  row: {
    display: "flex",
    gap: "10px",
    marginBottom: "14px",
  },
  field: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  label: {
    fontSize: "11px",
    fontWeight: "600",
    color: "#64748B",
    letterSpacing: "0.5px",
    textTransform: "uppercase",
    marginBottom: "6px",
  },
  input: {
    padding: "10px 12px",
    background: "#1E293B",
    border: "1px solid #334155",
    borderRadius: "10px",
    color: "#F1F5F9",
    fontSize: "15px",
    outline: "none",
    width: "100%",
    boxSizing: "border-box",
  },
  swatchLabel: {
    fontSize: "11px",
    fontWeight: "600",
    color: "#64748B",
    letterSpacing: "0.5px",
    textTransform: "uppercase",
    marginBottom: "10px",
  },
  swatchGrid: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
  },
  swatch: (hex, selected) => ({
    width: "34px",
    height: "34px",
    borderRadius: "50%",
    background: hex,
    border: selected ? "3px solid #FFFFFF" : "3px solid transparent",
    boxShadow: selected ? `0 0 0 2px ${hex}, 0 0 8px ${hex}88` : "none",
    cursor: "pointer",
    transition: "transform 0.1s ease, box-shadow 0.1s ease",
    transform: selected ? "scale(1.2)" : "scale(1)",
    flexShrink: 0,
  }),
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Formats a duration in seconds as "MM:SS" for the text input.
 *
 * @param {number} seconds
 * @returns {string}
 */
function fmtDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Parses a "MM:SS" string to total seconds, clamped to valid bounds.
 *
 * @param {string} str
 * @returns {number}
 */
function parseDuration(str) {
  const clean = String(str || "").trim();
  let total;

  if (clean.includes(":")) {
    const [m, s] = clean.split(":");
    total = (parseInt(m, 10) || 0) * 60 + (parseInt(s, 10) || 0);
  } else {
    total = parseInt(clean, 10) || 0;
  }

  return Math.min(
    MAX_PHASE_DURATION_SECONDS,
    Math.max(MIN_PHASE_DURATION_SECONDS, total)
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Phase editor card.
 *
 * @param {Object}    props
 * @param {Phase}     props.phase       - Phase object being edited
 * @param {string}    props.label       - Card heading (e.g. "Work Phase")
 * @param {boolean}   props.canRemove   - Show/enable the remove button
 * @param {Function}  props.onChange    - (updatedPhase) => void
 * @param {Function}  [props.onRemove]  - () => void — called when remove is tapped
 */
function PhaseEditor({ phase, label, canRemove, onChange, onRemove }) {

  /** Applies a partial update to the phase and notifies the parent. */
  function update(patch) {
    onChange({ ...phase, ...patch });
  }

  return (
    <div style={S.card}>

      {/* Card header */}
      <div style={S.cardHeader}>
        <span style={S.cardTitle}>{label}</span>
        {canRemove && (
          <button style={S.removeBtn} onClick={onRemove} title="Remove phase">
            ✕
          </button>
        )}
      </div>

      {/* Name + Duration on same row */}
      <div style={S.row}>

        {/* Phase label */}
        <div style={{ ...S.field, flex: 2 }}>
          <label style={S.label}>Name</label>
          <TextInput
            label="e.g. Work, Rest, Cool-down"
            value={phase.label}
            onChange={(val) => update({ label: val })}
            style={S.input}
          />
        </div>

        {/* Duration (MM:SS) */}
        <div style={{ ...S.field, flex: 1 }}>
          <label style={S.label}>Duration</label>
          <TextInput
            label="MM:SS"
            value={fmtDuration(phase.durationSeconds)}
            onChange={(val) => update({ durationSeconds: parseDuration(val) })}
            style={S.input}
          />
        </div>

      </div>

      {/* Colour swatch picker */}
      <div style={S.swatchLabel}>Colour</div>
      <div style={S.swatchGrid}>
        {COLOR_SWATCHES.map((sw) => (
          <div
            key={sw.hex}
            style={S.swatch(sw.hex, phase.color === sw.hex)}
            onClick={() => update({ color: sw.hex })}
            title={sw.label}
          />
        ))}
      </div>

    </div>
  );
}

export default PhaseEditor;
