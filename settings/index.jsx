/**
 * @file index.jsx
 * @description Root settings page component for Fitbit Intervall-e.
 *              Rendered by the Fitbit mobile app as the companion settings panel.
 *
 *              Responsibilities:
 *                - Initialise the default timer on first launch (FR-24).
 *                - Manage top-level navigation between the list and editor views.
 *                - Provide CRUD handlers that write to settingsStorage (which
 *                  triggers the companion sync to the watch via companion/index.js).
 *
 *              Navigation state (stored as JSON in settingsStorage under "nav"):
 *                { screen: "list" }
 *                { screen: "editor", timerId: null }       — create new
 *                { screen: "editor", timerId: "<uuid>" }   — edit existing
 */

import TimerList   from "./TimerList";
import TimerEditor from "./TimerEditor";
import {
  createDefaultTimer,
  isTimerCapReached,
} from "../common/timer-utils.js";
import { STORAGE_KEY_TIMERS, STORAGE_KEY_NAV } from "../common/constants.js";

// ─── Root Component ───────────────────────────────────────────────────────────

function App(props) {

  // ── Storage helpers ────────────────────────────────────────────────────

  /**
   * Reads and parses the timer list from settings storage.
   * Pre-loads the default timer on first launch (FR-24).
   *
   * @returns {Timer[]}
   */
  function getTimers() {
    const raw = props.settings[STORAGE_KEY_TIMERS];
    if (!raw) {
      // First-ever launch — no data in storage yet
      const defaults = [createDefaultTimer()];
      _saveTimers(defaults);
      return defaults;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  /**
   * Reads the current navigation state.
   * Defaults to the list screen if nothing is stored.
   *
   * @returns {{ screen: string, timerId?: string | null }}
   */
  function getNav() {
    try {
      const raw = props.settings[STORAGE_KEY_NAV];
      return raw ? JSON.parse(raw) : { screen: "list" };
    } catch {
      return { screen: "list" };
    }
  }

  /** Persists the timer list — also triggers companion/index.js sync. */
  function _saveTimers(timers) {
    props.settingsStorage.setItem(STORAGE_KEY_TIMERS, JSON.stringify(timers));
  }

  /** Persists the navigation state so the UI survives a page refresh. */
  function _saveNav(nav) {
    props.settingsStorage.setItem(STORAGE_KEY_NAV, JSON.stringify(nav));
  }

  // ── Navigation ─────────────────────────────────────────────────────────

  /** Navigate to the editor to create a new timer. */
  function handleCreateTimer() {
    _saveNav({ screen: "editor", timerId: null });
  }

  /** Navigate to the editor to edit an existing timer. */
  function handleEditTimer(timer) {
    _saveNav({ screen: "editor", timerId: timer.id });
  }

  /** Navigate back to the list screen from anywhere. */
  function handleBackToList() {
    _saveNav({ screen: "list" });
  }

  // ── Timer CRUD ─────────────────────────────────────────────────────────

  /**
   * Saves a new or updated timer, then returns to the list.
   * Editing preserves the timer's position in the list (FR-20).
   *
   * @param {Timer} updatedTimer
   */
  function handleSaveTimer(updatedTimer) {
    const timers   = getTimers();
    const existing = timers.findIndex((t) => t.id === updatedTimer.id);

    let saved;
    if (existing >= 0) {
      // Edit in place — same list position, same sortOrder
      saved = timers.map((t) => (t.id === updatedTimer.id ? updatedTimer : t));
    } else {
      // New timer — append at the end with the next sort index
      const newTimer = { ...updatedTimer, sortOrder: timers.length };
      saved = [...timers, newTimer];
    }

    _saveTimers(saved);
    _saveNav({ screen: "list" });
  }

  /**
   * Deletes a timer by ID and re-indexes sortOrder values.
   *
   * @param {string} timerId
   */
  function handleDeleteTimer(timerId) {
    const remaining = getTimers()
      .filter((t) => t.id !== timerId)
      .map((t, i) => ({ ...t, sortOrder: i }));
    _saveTimers(remaining);
  }

  /**
   * Persists a reordered timer list after drag-and-drop (FR-22).
   *
   * @param {Timer[]} reorderedTimers
   */
  function handleReorderTimers(reorderedTimers) {
    _saveTimers(reorderedTimers);
  }

  // ── Render ─────────────────────────────────────────────────────────────

  const timers = getTimers();
  const nav    = getNav();

  if (nav.screen === "editor") {
    const timerToEdit  = nav.timerId
      ? (timers.find((t) => t.id === nav.timerId) || null)
      : null;

    // Pass every OTHER timer's title so the editor can validate uniqueness
    const otherTitles = timers
      .filter((t) => t.id !== (timerToEdit && timerToEdit.id))
      .map((t) => t.title);

    return (
      <Page>
        <TimerEditor
          timer={timerToEdit}
          existingTitles={otherTitles}
          onSave={handleSaveTimer}
          onBack={handleBackToList}
        />
      </Page>
    );
  }

  // Default — list screen
  return (
    <Page>
      <TimerList
        timers={timers}
        onEdit={handleEditTimer}
        onDelete={handleDeleteTimer}
        onReorder={handleReorderTimers}
        onCreateTimer={handleCreateTimer}
        maxReached={isTimerCapReached(timers.length)}
      />
    </Page>
  );
}

registerSettingsPage(App);
