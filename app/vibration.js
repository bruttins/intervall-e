/**
 * @file vibration.js
 * @description Haptic feedback patterns for the watch app.
 *
 *              Implements the two required patterns from the spec using the
 *              Fitbit haptics API, firing bursts sequentially via setTimeout.
 *              Vibration fires regardless of display state (FR-11).
 *
 *              FR-08: 5 short bursts after each non-final phase.
 *              FR-09: 3 long bursts after the final phase of the session.
 */

import { vibration } from "haptics";
import { VIBRATION } from "../common/constants.js";

// ─── Internal helper ──────────────────────────────────────────────────────────

/**
 * Fires a named Fitbit haptic pattern `count` times, spacing each burst
 * `intervalMs` milliseconds apart. Calls `onDone` when the last burst fires.
 *
 * @param {string}    pattern    - Fitbit named haptic pattern (e.g. "nudge", "alert")
 * @param {number}    count      - Number of bursts to play
 * @param {number}    intervalMs - Ms between burst starts (on-time + off-time)
 * @param {Function}  [onDone]   - Optional callback after the final burst
 */
function playRepeatedBurst(pattern, count, intervalMs, onDone) {
  let fired = 0;

  const fire = () => {
    vibration.start(pattern);
    fired += 1;

    if (fired < count) {
      // Schedule the next burst
      setTimeout(fire, intervalMs);
    } else if (typeof onDone === "function") {
      // All bursts complete — notify caller
      onDone();
    }
  };

  fire();
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Plays the inter-phase vibration: 5 short bursts (nudge pattern).
 * Fired after every non-final phase to signal the user to switch effort.
 *
 * @param {Function} [onDone] - Optional callback when all bursts have fired
 */
export function playInterPhaseVibration(onDone) {
  const cfg = VIBRATION.INTER_PHASE;
  playRepeatedBurst(cfg.pattern, cfg.count, cfg.interval, onDone);
}

/**
 * Plays the session-complete vibration: 3 long bursts (alert pattern).
 * Fired after the last phase of the last round.
 *
 * @param {Function} [onDone] - Optional callback when all bursts have fired
 */
export function playSessionCompleteVibration(onDone) {
  const cfg = VIBRATION.SESSION_COMPLETE;
  playRepeatedBurst(cfg.pattern, cfg.count, cfg.interval, onDone);
}

/**
 * Immediately stops any in-progress vibration pattern.
 * Called when the user taps Stop to cancel mid-session alerts.
 */
export function stopVibration() {
  vibration.stop();
}
