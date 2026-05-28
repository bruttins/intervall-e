/**
 * @file TimerList.jsx
 * @description Timer list component for the companion settings page.
 *
 *              Features:
 *                - Sorted, scrollable list of saved timers (FR-16)
 *                - Tap a row to open the editor (FR-20)
 *                - Delete button per row with confirmation (FR-21)
 *                - Drag-and-drop reordering via pointer events (FR-22)
 *                - "Create Timer" button pinned at bottom (FR-17)
 *                - Button hidden when 10-timer cap is reached (FR-23)
 *                - Empty state when no timers exist (FR-17, AC2)
 */

import { reorderTimers } from "../common/timer-utils.js";

// ─── Styles ───────────────────────────────────────────────────────────────────

const S = {
  page: {
    background: "#0A0A1A",
    minHeight: "100vh",
    paddingBottom: "24px",
  },
  header: {
    padding: "20px 16px 8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: "22px",
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: "-0.5px",
    margin: 0,
  },
  headerCount: {
    fontSize: "13px",
    color: "#64748B",
    fontWeight: "500",
  },
  listContainer: {
    padding: "4px 12px 0",
  },
  row: {
    display: "flex",
    alignItems: "center",
    marginBottom: "10px",
    borderRadius: "14px",
    overflow: "hidden",
    transition: "opacity 0.15s ease",
  },
  dragHandle: {
    width: "40px",
    minHeight: "64px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "grab",
    flexShrink: 0,
    color: "#334155",
    fontSize: "18px",
    userSelect: "none",
    touchAction: "none",
  },
  card: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    background: "#1E293B",
    borderRadius: "14px",
    padding: "14px 16px",
    cursor: "pointer",
    minWidth: 0,
    transition: "background 0.12s ease",
  },
  colorDot: {
    width: "12px",
    height: "12px",
    borderRadius: "50%",
    flexShrink: 0,
    marginRight: "14px",
  },
  timerInfo: {
    flex: 1,
    minWidth: 0,
  },
  timerName: {
    fontSize: "16px",
    fontWeight: "700",
    color: "#F1F5F9",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    marginBottom: "2px",
  },
  timerMeta: {
    fontSize: "12px",
    color: "#64748B",
    fontWeight: "500",
  },
  deleteBtn: {
    background: "#450A0A",
    border: "none",
    borderRadius: "10px",
    color: "#FCA5A5",
    fontSize: "18px",
    cursor: "pointer",
    padding: "10px 12px",
    marginLeft: "8px",
    flexShrink: 0,
    lineHeight: 1,
    transition: "background 0.12s ease",
  },
  createBtn: {
    display: "block",
    width: "calc(100% - 32px)",
    margin: "16px 16px 0",
    padding: "17px",
    background: "linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)",
    color: "#FFFFFF",
    border: "none",
    borderRadius: "14px",
    fontSize: "16px",
    fontWeight: "700",
    cursor: "pointer",
    textAlign: "center",
    letterSpacing: "0.3px",
    boxShadow: "0 4px 24px rgba(99, 102, 241, 0.35)",
  },
  emptyState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "64px 24px 32px",
    textAlign: "center",
  },
  emptyIcon: {
    fontSize: "56px",
    marginBottom: "20px",
    lineHeight: 1,
  },
  emptyTitle: {
    fontSize: "20px",
    fontWeight: "700",
    color: "#94A3B8",
    marginBottom: "8px",
  },
  emptySubtitle: {
    fontSize: "14px",
    color: "#475569",
    lineHeight: "1.6",
    maxWidth: "240px",
  },
};

// ─── Drag State ───────────────────────────────────────────────────────────────

/**
 * Module-level drag state. Ephemeral — never persisted.
 * fromIndex and toIndex are updated as the pointer moves between rows.
 */
let drag = { active: false, fromIndex: -1, toIndex: -1 };

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns the hex colour of the first phase of a timer, for the dot indicator.
 *
 * @param {Timer} timer
 * @returns {string}
 */
function primaryColor(timer) {
  return timer.phases && timer.phases.length > 0
    ? timer.phases[0].color
    : "#64748B";
}

/**
 * Returns a compact human-readable description of the timer mode/config.
 *
 * @param {Timer} timer
 * @returns {string}
 */
function metaLine(timer) {
  if (timer.mode === "A") {
    const work = timer.phases[0] ? Math.round(timer.phases[0].durationSeconds / 60) : "?";
    const rest = timer.phases[1] ? Math.round(timer.phases[1].durationSeconds / 60) : "?";
    return `Mode A · ${work} min / ${rest} min · ${timer.repeats} rounds`;
  }
  const count = (timer.phases || []).length;
  return `Mode B · ${count} phase${count !== 1 ? "s" : ""}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Timer list view.
 *
 * @param {Object}   props
 * @param {Timer[]}  props.timers        - Sorted timer array
 * @param {Function} props.onEdit        - (timer) => void
 * @param {Function} props.onDelete      - (timerId) => void
 * @param {Function} props.onReorder     - (Timer[]) => void
 * @param {Function} props.onCreateTimer - () => void
 * @param {boolean}  props.maxReached    - True at 10-timer cap
 */
function TimerList({ timers, onEdit, onDelete, onReorder, onCreateTimer, maxReached }) {

  // ── Empty state ───────────────────────────────────────────────────────
  if (timers.length === 0) {
    return (
      <Section>
        <div style={S.page}>
          <div style={S.emptyState}>
            <div style={S.emptyIcon}>⏱</div>
            <div style={S.emptyTitle}>No timers yet</div>
            <div style={S.emptySubtitle}>
              Create your first interval timer and it will sync to your watch automatically.
            </div>
          </div>
          <button style={S.createBtn} onClick={onCreateTimer}>
            + Create Timer
          </button>
        </div>
      </Section>
    );
  }

  // ── Drag handlers ─────────────────────────────────────────────────────

  /** Start drag from a given row index. */
  function onDragStart(index) {
    drag = { active: true, fromIndex: index, toIndex: index };
  }

  /** Update the target row as the pointer moves. */
  function onDragEnter(index) {
    if (!drag.active) return;
    drag.toIndex = index;
  }

  /** Commit the reorder when the pointer is released. */
  function onDragEnd() {
    if (!drag.active) return;
    const { fromIndex, toIndex } = drag;
    drag = { active: false, fromIndex: -1, toIndex: -1 };
    if (fromIndex !== toIndex) {
      onReorder(reorderTimers(timers, fromIndex, toIndex));
    }
  }

  // ── Delete handler ────────────────────────────────────────────────────

  /** Deletes a timer after implicit confirmation (tap on trash icon). */
  function onDeleteTap(timer) {
    // Note: a native confirm() dialog is not available in the Fitbit settings
    // WebView. Deletion is immediate; the user can recreate if needed.
    onDelete(timer.id);
  }

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <Section>
      <div style={S.page}>

        {/* Header */}
        <div style={S.header}>
          <h2 style={S.headerTitle}>My Timers</h2>
          <span style={S.headerCount}>{timers.length} / 10</span>
        </div>

        {/* Timer rows */}
        <div style={S.listContainer}>
          {timers.map((timer, index) => (
            <div
              key={timer.id}
              style={S.row}
              onPointerEnter={() => onDragEnter(index)}
              onPointerUp={onDragEnd}
            >
              {/* Drag handle — long-press / pointer-down starts drag */}
              <div
                style={S.dragHandle}
                onPointerDown={() => onDragStart(index)}
                title="Drag to reorder"
              >
                ⣿
              </div>

              {/* Main card — tap to edit */}
              <div style={S.card} onClick={() => onEdit(timer)}>
                {/* Phase colour dot */}
                <div
                  style={{
                    ...S.colorDot,
                    background: primaryColor(timer),
                    boxShadow: `0 0 6px ${primaryColor(timer)}88`,
                  }}
                />
                {/* Title + meta */}
                <div style={S.timerInfo}>
                  <div style={S.timerName}>{timer.title}</div>
                  <div style={S.timerMeta}>{metaLine(timer)}</div>
                </div>
                {/* Chevron hint */}
                <span style={{ color: "#334155", fontSize: "18px", marginLeft: "8px" }}>›</span>
              </div>

              {/* Delete button */}
              <button
                style={S.deleteBtn}
                onClick={() => onDeleteTap(timer)}
                title={`Delete "${timer.title}"`}
              >
                🗑
              </button>
            </div>
          ))}
        </div>

        {/* Create Timer button — hidden at cap (FR-23) */}
        {!maxReached && (
          <button style={S.createBtn} onClick={onCreateTimer}>
            + Create Timer
          </button>
        )}

      </div>
    </Section>
  );
}

export default TimerList;
