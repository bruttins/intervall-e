/**
 * @file storage.js
 * @description Watch-side persistent storage using the Fitbit FileSystem API.
 *              Saves and loads the synced timer list as a JSON file on the
 *              watch's local filesystem so the app works offline (FR-15, FR-26).
 */

import fs from "fs";
import { TIMERS_FILE } from "../common/constants.js";

/**
 * Loads the timer list from the watch filesystem.
 * Returns an empty array if the file does not exist yet (first launch
 * before the companion has synced any data).
 *
 * @returns {Timer[]} Array of timer objects, or [] on missing/corrupt file
 */
export function loadTimers() {
  try {
    const data = fs.readFileSync(TIMERS_FILE, "json");
    if (Array.isArray(data)) {
      console.log(`[storage] Loaded ${data.length} timer(s) from disk.`);
      return data;
    }
    console.warn("[storage] Unexpected data format in timer file; resetting.");
    return [];
  } catch (_err) {
    // File not present yet — normal on first launch before a companion sync
    console.log("[storage] No timer file found; starting fresh.");
    return [];
  }
}

/**
 * Persists the timer list to the watch filesystem, overwriting any previous
 * file. Called whenever a sync message arrives from the companion.
 *
 * @param {Timer[]} timers - Array of timer objects to save
 */
export function saveTimers(timers) {
  try {
    fs.writeFileSync(TIMERS_FILE, timers, "json");
    console.log(`[storage] Saved ${timers.length} timer(s) to ${TIMERS_FILE}.`);
  } catch (err) {
    console.error("[storage] Failed to write timer file:", err);
  }
}
