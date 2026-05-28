/**
 * @file index.js
 * @description Companion app for Fitbit Intervall-e.
 *              Runs inside the Fitbit mobile app (iOS / Android) as a background
 *              JS module. Responsible for keeping the watch timer list in sync
 *              with whatever the user has configured in the settings page.
 *
 *              Data flow:
 *                settings/index.jsx  →  settingsStorage  →  companion/index.js
 *                                                         →  peerSocket → watch
 *
 *              The companion does NOT do any timer logic — it is purely a
 *              sync bridge between the settings UI and the watch.
 */

import { peerSocket }      from "messaging";
import { settingsStorage } from "settings";
import { MSG_SYNC, MSG_REQUEST_SYNC, STORAGE_KEY_TIMERS } from "../common/constants.js";

// ─── Helper ───────────────────────────────────────────────────────────────────

/**
 * Reads and parses the timer list from settings storage.
 * Returns an empty array if nothing has been saved yet or on parse error.
 *
 * @returns {Timer[]}
 */
function getStoredTimers() {
  try {
    const raw = settingsStorage.getItem(STORAGE_KEY_TIMERS);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("[companion] Failed to parse stored timers:", err);
    return [];
  }
}

/**
 * Sends the full timer list to the watch via peerSocket.
 * Silently no-ops if the socket is not open — the watch will request a
 * sync the next time the Bluetooth connection is established.
 *
 * @param {Timer[]} timers
 */
function syncTimersToWatch(timers) {
  if (peerSocket.readyState !== peerSocket.OPEN) {
    console.log("[companion] Socket not open — sync will retry on reconnect.");
    return;
  }
  try {
    peerSocket.send({ type: MSG_SYNC, timers });
    console.log(`[companion] Synced ${timers.length} timer(s) to watch.`);
  } catch (err) {
    console.error("[companion] peerSocket.send failed:", err);
  }
}

// ─── Settings Storage Listener ────────────────────────────────────────────────

/**
 * Fires whenever the settings page writes a change (add, edit, delete, reorder).
 * Immediately pushes the updated timer list to the watch.
 */
settingsStorage.onchange = (evt) => {
  if (evt.key === STORAGE_KEY_TIMERS) {
    console.log("[companion] Timer data changed — syncing to watch.");
    syncTimersToWatch(getStoredTimers());
  }
};

// ─── Peer Socket Listeners ────────────────────────────────────────────────────

/**
 * When the Bluetooth connection opens (or re-opens after a gap), push the
 * current timer list so the watch is always up to date without user action.
 */
peerSocket.onopen = () => {
  console.log("[companion] Peer socket opened — pushing timer list.");
  syncTimersToWatch(getStoredTimers());
};

/**
 * Handles messages sent by the watch app.
 * Currently only REQUEST_SYNC is expected (sent by the watch on startup).
 */
peerSocket.onmessage = (evt) => {
  if (!evt.data) return;

  if (evt.data.type === MSG_REQUEST_SYNC) {
    console.log("[companion] Watch requested sync — pushing timer list.");
    syncTimersToWatch(getStoredTimers());
  }
};

peerSocket.onerror = (err) => {
  console.warn("[companion] Peer socket error:", err);
};
