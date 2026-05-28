/**
 * @file index.js
 * @description Watch app entry point for Fitbit Intervall-e.
 *              Wires storage, timer engine, screen manager, and companion
 *              messaging together into a cohesive running application.
 *
 *              Startup sequence:
 *                1. Load cached timer list from the watch filesystem (offline support).
 *                2. Register timer engine event handlers.
 *                3. Wire up on-screen control buttons.
 *                4. Set up companion messaging listener.
 *                5. Handle display on/off events.
 *                6. Show the timer list screen.
 */

import document from "document";
import { peerSocket } from "messaging";
import { display }    from "display";

import { loadTimers, saveTimers } from "./storage.js";
import * as engine  from "./timer-engine.js";
import * as screens from "./screens.js";
import { MSG_SYNC, MSG_REQUEST_SYNC } from "../common/constants.js";

// ─── App State ────────────────────────────────────────────────────────────────

/** In-memory timer list (loaded from disk and refreshed on sync). */
let timerList = [];

// ─── Timer Engine Handlers ────────────────────────────────────────────────────

/**
 * Registers callbacks from the timer engine so the screen manager
 * can react to phase and session lifecycle events.
 */
function registerEngineHandlers() {
  engine.registerHandlers({

    /**
     * A new phase has just started.
     * Switch to the running screen and fill in phase colour, label, countdown.
     */
    onPhaseStart: (phase, phaseIndex, expandedPhases) => {
      screens.showRunningScreen(phase, phaseIndex, expandedPhases);
    },

    /**
     * The clock has ticked (~1 s).
     * Update the countdown text without changing the active screen.
     */
    onTick: (remainingMs) => {
      const phase = engine.getCurrentPhase();
      if (!phase) return;
      screens.updateRunningScreen(
        phase,
        engine.getPhaseIndex(),
        engine.getExpandedPhases(),
        remainingMs
      );
    },

    /**
     * A phase has ended naturally or via skip.
     * The engine handles vibration internally; this hook is available
     * for future instrumentation (e.g. analytics, logging).
     */
    onPhaseEnd: (phase, isFinal) => {
      console.log(`[app] Phase ended: "${phase.label}" | final=${isFinal}`);
    },

    /**
     * The session-complete vibration has finished.
     * Show the complete screen, then auto-return to the list.
     */
    onSessionComplete: () => {
      screens.showCompleteScreen(() => {
        engine.stop(); // ensure engine state is reset before returning to list
        screens.showListScreen(timerList, handleTimerSelected);
      });
    },
  });
}

// ─── Timer Selection ──────────────────────────────────────────────────────────

/**
 * Called when the user taps a timer row on the list screen.
 * Starts the engine with the chosen timer; the engine's onPhaseStart
 * handler will transition to the running screen automatically.
 *
 * @param {Timer} timer
 */
function handleTimerSelected(timer) {
  console.log(`[app] Starting timer: "${timer.title}"`);
  engine.start(timer);
}

// ─── Control Buttons ──────────────────────────────────────────────────────────

/**
 * Wires up all interactive buttons on the running and paused screens.
 * Called once at startup; the handlers remain active for the app lifetime.
 */
function setupControlButtons() {

  // ── Pause (running screen) ──────────────────────────────────────────────
  const btnPause = document.getElementById("btn-pause");
  if (btnPause) {
    btnPause.addEventListener("click", () => {
      engine.pause();
      screens.showPausedScreen(
        engine.getCurrentPhase(),
        engine.getPhaseIndex(),
        engine.getExpandedPhases(),
        engine.getRemainingMs()
      );
    });
  }

  // ── Resume (paused screen) ──────────────────────────────────────────────
  const btnResume = document.getElementById("btn-resume");
  if (btnResume) {
    btnResume.addEventListener("click", () => {
      engine.resume();
      // The next onTick will update the countdown; show running screen now
      screens.showRunningScreen(
        engine.getCurrentPhase(),
        engine.getPhaseIndex(),
        engine.getExpandedPhases()
      );
    });
  }

  // ── Skip (running and paused screens) ──────────────────────────────────
  ["btn-skip-running", "btn-skip-paused"].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener("click", () => {
        engine.skip();
        // onPhaseStart (or onSessionComplete) will handle the screen transition
      });
    }
  });

  // ── Stop (running and paused screens) ──────────────────────────────────
  ["btn-stop-running", "btn-stop-paused"].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener("click", () => {
        engine.stop(); // clears state, no vibration
        screens.showListScreen(timerList, handleTimerSelected);
      });
    }
  });
}

// ─── Companion Messaging ──────────────────────────────────────────────────────

/**
 * Sets up peerSocket listeners so the watch stays in sync with the companion.
 *
 * SYNC_TIMERS   companion → watch  Push updated timer list
 * REQUEST_SYNC  watch → companion  Ask for current data on reconnect
 */
function setupMessaging() {
  peerSocket.onmessage = (evt) => {
    if (!evt.data || !evt.data.type) return;

    if (evt.data.type === MSG_SYNC && Array.isArray(evt.data.timers)) {
      console.log(`[app] Received sync: ${evt.data.timers.length} timer(s).`);
      timerList = evt.data.timers;
      saveTimers(timerList);

      // Refresh the list screen if it's currently visible
      screens.showListScreen(timerList, handleTimerSelected);
    }
  };

  // When the connection opens, ask the companion for the latest data
  peerSocket.onopen = () => {
    console.log("[app] Companion connected — requesting sync.");
    try {
      peerSocket.send({ type: MSG_REQUEST_SYNC });
    } catch (err) {
      console.warn("[app] Could not send sync request:", err);
    }
  };

  peerSocket.onerror = (err) => {
    console.warn("[app] Messaging error:", err);
  };
}

// ─── Display Events ───────────────────────────────────────────────────────────

/**
 * Listens for display wake events so we can refresh the countdown text
 * if the screen was off while the timer was running.
 * Vibrations fire independently of display state (FR-11).
 */
function setupDisplayEvents() {
  display.onchange = () => {
    if (!display.on) return;

    // If a timer is running, push a fresh tick to the screen immediately
    const status = engine.getStatus();
    if (status === engine.TimerState.RUNNING) {
      screens.updateRunningScreen(
        engine.getCurrentPhase(),
        engine.getPhaseIndex(),
        engine.getExpandedPhases(),
        engine.getRemainingMs()
      );
    }
  };
}

// ─── Initialisation ───────────────────────────────────────────────────────────

/**
 * App entry point — called once when the watch app starts.
 */
function init() {
  console.log("[app] Intervall-e starting…");

  // 1. Load any previously synced timers from disk (FR-15 — offline support)
  timerList = loadTimers();

  // 2. Initialise screens and bind engine event callbacks
  screens.initScreens();
  registerEngineHandlers();

  // 3. Wire up the control buttons on the watch face
  setupControlButtons();

  // 4. Connect to the companion app
  setupMessaging();

  // 5. Handle display wake events
  setupDisplayEvents();

  // 6. Present the timer selection list
  screens.showListScreen(timerList, handleTimerSelected);

  console.log(`[app] Ready — ${timerList.length} timer(s) available.`);
}

init();
