# Fitbit Interval Timer — Requirements & Specification Package

| Field | Value |
|---|---|
| **Version** | 1.0 |
| **Date** | May 2026 |
| **Target Devices** | Fitbit Versa 2 (primary), Versa 3 |
| **SDK** | Fitbit OS SDK 4.2 (Versa 2) / 5.0 (Versa 3) |
| **Configuration** | Phone companion app only |
| **Documents Included** | 1. Comprehensive Requirements · 2. Specification Sheet · 3. User Stories · 4. Testing Strategy |

---

## Table of Contents

1. [Comprehensive Requirements](#1-comprehensive-requirements)
   - [1.1 Timer Modes](#11-functional-requirements--timer-modes)
   - [1.2 Alerts](#12-functional-requirements--alerts)
   - [1.3 Timer Controls (On-Watch)](#13-functional-requirements--timer-controls-on-watch)
   - [1.4 Timer Management (Companion App)](#14-functional-requirements--timer-management-companion-app)
   - [1.5 Non-Functional Requirements](#15-non-functional-requirements)
2. [Specification Sheet](#2-specification-sheet)
   - [2.1 System Overview](#21-system-overview)
   - [2.2 Timer Data Model](#22-timer-data-model)
   - [2.3 Vibration Patterns](#23-vibration-patterns)
   - [2.4 Watch App Screens](#24-watch-app-screens)
   - [2.5 Companion App Screens](#25-companion-app-screens)
   - [2.6 Platform & SDK Constraints](#26-platform--sdk-constraints)
3. [User Stories with Acceptance Criteria](#3-user-stories-with-acceptance-criteria)
   - [3.1 Timer Management](#31-timer-management)
   - [3.2 Running the Timer](#32-running-the-timer)
4. [Testing Strategy](#4-testing-strategy)
   - [4.1 Test Levels](#41-test-levels)
   - [4.2 Test Case Matrix](#42-test-case-matrix)
   - [4.3 Test Environment](#43-test-environment)
   - [4.4 Out of Scope](#44-out-of-scope)
   - [4.5 Pass / Fail Criteria](#45-pass--fail-criteria)

---

## 1. Comprehensive Requirements

Priority levels follow the **MoSCoW** method: `MUST` (non-negotiable), `SHOULD` (high value), `COULD` (nice to have).

### 1.1 Functional Requirements — Timer Modes

| ID | Requirement | Priority | Source |
|---|---|---|---|
| **FR-01** | The app SHALL support **Mode A**: a single work phase and a single rest phase, repeated N times. | `MUST` | User brief |
| **FR-02** | The app SHALL support **Mode B**: a user-defined sequence of unlimited phases run exactly once per execution. | `MUST` | User brief |
| **FR-03** | In Mode A, the user SHALL be able to set the number of repeats (minimum 1, no upper limit enforced by the system). | `MUST` | User brief |
| **FR-04** | In Mode B, there is no technical distinction between work and rest phases; phases are differentiated visually by colour only. | `MUST` | User brief |
| **FR-05** | In Mode B, the user SHALL be able to add phases one after another in any order. | `MUST` | User brief |
| **FR-06** | Each individual phase duration SHALL support a minimum of **1 second** and a maximum of **90 minutes** (5400 seconds). | `MUST` | User brief |
| **FR-07** | The running timer SHALL display the current phase name, phase type colour, time remaining, current round number, and total rounds. | `MUST` | Inferred UX |

### 1.2 Functional Requirements — Alerts

| ID | Requirement | Priority | Source |
|---|---|---|---|
| **FR-08** | After each completed phase (work or rest), the watch SHALL vibrate with **five short bursts**. | `MUST` | User brief |
| **FR-09** | After the final phase of the entire timer session, the watch SHALL vibrate with **three long bursts**. | `MUST` | User brief |
| **FR-10** | The on-screen display SHALL change colour to reflect the current phase type when a new phase begins. | `MUST` | User brief |
| **FR-11** | Vibration patterns SHALL be triggered even when the watch screen is off (ambient mode). | `SHOULD` | Inferred UX |

### 1.3 Functional Requirements — Timer Controls (On-Watch)

| ID | Requirement | Priority | Source |
|---|---|---|---|
| **FR-12** | The user SHALL be able to pause and resume a running timer from the watch. | `MUST` | User brief |
| **FR-13** | The user SHALL be able to skip to the next phase from the watch. | `MUST` | User brief |
| **FR-14** | The user SHALL be able to stop the timer and return to the timer selection screen. | `MUST` | User brief |
| **FR-15** | The watch SHALL run any previously synced timer without an active phone connection. | `MUST` | User brief |

### 1.4 Functional Requirements — Timer Management (Companion App)

| ID | Requirement | Priority | Source |
|---|---|---|---|
| **FR-16** | The companion app SHALL display a list of saved timers, ordered as set by the user. | `MUST` | User brief |
| **FR-17** | The list SHALL show a **"Create Timer"** button at the bottom. If no timers exist, only this button is shown. | `MUST` | User brief |
| **FR-18** | The user SHALL be able to create a new timer by tapping "Create Timer" and providing a unique title plus configuration. | `MUST` | User brief |
| **FR-19** | Timer titles SHALL be unique across all saved timers; the app SHALL prevent saving a duplicate name. | `MUST` | User brief |
| **FR-20** | The user SHALL be able to edit an existing timer; edits SHALL overwrite the existing timer in place. | `MUST` | User brief |
| **FR-21** | The user SHALL be able to delete any saved timer, including the default. | `MUST` | User brief |
| **FR-22** | The user SHALL be able to reorder saved timers by **drag-and-drop** in the companion app list. | `MUST` | User brief |
| **FR-23** | A maximum of **10 timers** SHALL be saved at any one time. The "Create Timer" button SHALL be hidden once the limit is reached. | `MUST` | User brief |
| **FR-24** | On first launch with no saved timers, a **default timer** SHALL be pre-loaded: Mode A, 30 min work / 4 min rest / 4 rounds. | `MUST` | User brief |
| **FR-25** | The default timer SHALL be editable and saveable like any other timer. | `MUST` | User brief |
| **FR-26** | Saved timers SHALL be synced to the watch and persist across app restarts on both phone and watch. | `MUST` | User brief |

### 1.5 Non-Functional Requirements

| ID | Requirement | Priority | Source |
|---|---|---|---|
| **NFR-01** | The app SHALL be compatible with **Fitbit Versa 2** (SDK 4.2) as the primary target device. | `MUST` | User brief |
| **NFR-02** | The app SHOULD also be compatible with **Fitbit Versa 3** (SDK 5.0) with minimal code divergence. | `SHOULD` | User brief |
| **NFR-03** | Timer accuracy SHALL be within **+/- 1 second** over a 90-minute session. | `MUST` | Inferred QA |
| **NFR-04** | The watch app SHALL not consume excessive battery; background timer execution should use efficient tick intervals. | `SHOULD` | Platform constraint |
| **NFR-05** | The companion app UI SHALL follow a modern, minimal visual design language. | `MUST` | User brief |
| **NFR-06** | All timer data SHALL be stored locally on-device and shall not require cloud connectivity to operate. | `MUST` | User brief |
| **NFR-07** | The watch app SHALL remain usable with a single button or tap interaction during a running session. | `SHOULD` | Versa 2 UX constraint |

---

## 2. Specification Sheet

### 2.1 System Overview

The Fitbit Interval Timer consists of two components:

- **Watch App (device):** displays and executes timers, delivers haptic alerts, provides run-time controls.
- **Companion App (phone):** allows full CRUD management of timers, syncs data to the watch.

**Data flow:** the companion app writes timer data to the Fitbit file system or settings store; the watch app reads this data on launch or sync and holds it in memory during execution. The watch app does not require an active Bluetooth connection to run a timer once synced.

### 2.2 Timer Data Model

#### Timer Object

| Field | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID string | Auto-generated | Unique identifier |
| `title` | string | 1–40 chars, unique | User-defined name |
| `mode` | enum | `'A'` or `'B'` | Timer mode |
| `phases` | `Phase[]` | 1 or more | Ordered list of phases |
| `repeats` | integer | Mode A only, >= 1 | Number of full cycles |
| `sortOrder` | integer | 0-based | Position in the list |
| `createdAt` | ISO timestamp | System set | Creation time |

#### Phase Object

| Field | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID string | Auto-generated | Unique within timer |
| `label` | string | 1–30 chars | User-defined phase name (e.g. `'Work'`, `'Rest'`) |
| `durationSeconds` | integer | 1 – 5400 | Phase duration in seconds |
| `color` | hex string | Valid CSS hex color | Display colour for this phase |

### 2.3 Vibration Patterns

| Event | Pattern | Notes |
|---|---|---|
| End of any phase (not final) | 5 × short burst (~100ms on, 100ms off) | Fires between every phase transition |
| End of final phase (session complete) | 3 × long burst (~500ms on, 200ms off) | Fires after last phase of last round |

### 2.4 Watch App Screens

- **Timer List Screen:** Scrollable list of synced timers. Tap a timer to start it.
- **Running Screen:** Full-screen display showing phase colour, phase label, countdown (MM:SS), round indicator (e.g. `2 / 4`), and bottom controls (Pause/Resume, Skip, Stop).
- **Paused Screen:** Same layout as Running; countdown frozen; Resume button prominent.
- **Session Complete Screen:** Confirmation message; auto-returns to list after 3 seconds or on tap.

### 2.5 Companion App Screens

- **Timer List Screen:** Vertical scrollable list, drag handle for reorder, swipe-left to delete, tap to edit, "Create Timer" button pinned at bottom (hidden when 10 timers exist).
- **Create / Edit Timer Screen:** Title field (validated unique), mode selector (A / B), phase builder (add, remove, reorder phases; set label, duration, colour per phase), repeat count field (Mode A only), Save button.
- **Phase Editor:** Inline or modal; inputs for label (text), duration (number picker or HH:MM:SS), colour (colour picker or preset swatches).

### 2.6 Platform & SDK Constraints

| Device | SDK | OS | Display | Notes |
|---|---|---|---|---|
| Fitbit Versa 2 | 4.2 | Fitbit OS 4.x | 300 × 300 px | Primary target. No audio API. Limited JS heap. |
| Fitbit Versa 3 | 5.0 | Fitbit OS 5.x | 336 × 336 px | Secondary target. Vibration API consistent with SDK 4. |
| Fitbit Versa 4 | — | — | — | **Out of scope** — no third-party app support. |
| Fitbit Sense 2 | — | — | — | **Out of scope** — no third-party app support. |

- Companion app runs inside the Fitbit mobile app (iOS / Android) as a Settings page built with standard HTML/CSS/JS.
- Data sync uses the Fitbit Companion Messaging API or file transfer API; watch app caches the last received timer list in local storage.

---

## 3. User Stories with Acceptance Criteria

Each story follows the format: *As a [role], I want to [action], so that [benefit].* Acceptance criteria are written as testable conditions.

### 3.1 Timer Management

---

#### US-01 — View saved timers

> **As a** user, **I want to** see a list of my saved timers in the companion app, **so that** I can quickly choose which timer to launch or edit.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given I have saved timers, when I open the companion app, then I see a scrollable list showing each timer's title in my chosen sort order. |
| AC2 | Given I have no saved timers, when I open the companion app, then I see only the "Create Timer" button. |
| AC3 | Given I have 10 timers, when I view the list, then the "Create Timer" button is hidden. |

**Test refs:** TC-01, TC-02, TC-03

---

#### US-02 — Create a Mode A timer

> **As a** user, **I want to** define a simple work/rest timer with a repeat count, **so that** I can quickly set up a standard interval session.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given I tap "Create Timer", when I select Mode A, then I see fields for work duration, rest duration, and repeat count. |
| AC2 | Given I enter a unique title and valid values, when I tap Save, then the timer appears in my list. |
| AC3 | Given I enter a title that already exists, when I tap Save, then an error is shown and the timer is not saved. |
| AC4 | Given I enter a duration of 0 seconds or > 5400 seconds, when I tap Save, then a validation error is shown. |

**Test refs:** TC-04, TC-05, TC-06, TC-07

---

#### US-03 — Create a Mode B timer

> **As a** user, **I want to** define a custom sequence of phases with individual labels, durations, and colours, **so that** I can model complex training plans with warm-up, sets, and cool-down.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given I select Mode B, when I add phases, then each phase has a label, duration, and colour field. |
| AC2 | Given I add multiple phases, when I save, then the phases are stored in the exact order I defined them. |
| AC3 | Given I have a Mode B timer, when it runs, then phases execute in sequence exactly once. |
| AC4 | Given I attempt to save a Mode B timer with zero phases, then a validation error is shown. |

**Test refs:** TC-08, TC-09, TC-10, TC-11

---

#### US-04 — Edit an existing timer

> **As a** user, **I want to** modify a saved timer's settings, **so that** I can adjust my training without creating a duplicate.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given I tap a timer in the list, when the edit screen opens, then all existing values are pre-populated. |
| AC2 | Given I change values and tap Save, then the timer is updated in place (same position in list). |
| AC3 | Given I change the title to a name already used by another timer, then saving is blocked with an error. |

**Test refs:** TC-12, TC-13, TC-14

---

#### US-05 — Delete a timer

> **As a** user, **I want to** remove a saved timer I no longer need, **so that** my list stays clean and relevant.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given I swipe left on a timer, when I confirm deletion, then the timer is removed from the list. |
| AC2 | Given I delete the last timer, then the list shows only the "Create Timer" button. |
| AC3 | Given I delete a timer that is currently synced to the watch, then the watch list updates on next sync. |

**Test refs:** TC-15, TC-16, TC-17

---

#### US-06 — Reorder timers

> **As a** user, **I want to** drag and drop timers into my preferred order, **so that** the timer I use most often is at the top.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given I long-press a drag handle, when I drag and release, then the timer moves to the new position. |
| AC2 | Given I reorder timers, when I restart the companion app, then the new order is preserved. |
| AC3 | Given I reorder timers, when the watch syncs, then the watch list reflects the new order. |

**Test refs:** TC-18, TC-19, TC-20

---

#### US-07 — Default timer on first launch

> **As a** user, **I want to** have a pre-loaded default timer when the app is fresh, **so that** I can start using the app without having to create anything first.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given the app has never been configured, when I open the companion app for the first time, then one timer exists: "30 min work / 4 min rest / 4 rounds". |
| AC2 | Given the default timer, when I edit and save it, then it behaves like any other timer. |

**Test refs:** TC-21, TC-22

---

### 3.2 Running the Timer

---

#### US-08 — Start a timer from the watch

> **As a** user, **I want to** select and start a timer directly on the watch, **so that** I don't need my phone during a workout.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given at least one timer is synced, when I open the watch app, then I see a scrollable list of timers. |
| AC2 | Given I tap a timer, when the timer starts, then I see the first phase's colour, label, and countdown. |
| AC3 | Given the phone is not connected, when I start a timer, then the timer runs using cached data without error. |

**Test refs:** TC-23, TC-24, TC-25

---

#### US-09 — Receive phase-end vibration alerts

> **As a** user, **I want to** feel a distinct vibration when each phase ends, **so that** I know to switch effort without looking at the watch.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given a timer is running, when a non-final phase ends, then the watch vibrates with 5 short bursts before the next phase starts. |
| AC2 | Given the final phase of the session ends, then the watch vibrates with 3 long bursts. |
| AC3 | Given the screen is off, then vibration alerts still fire on schedule. |

**Test refs:** TC-26, TC-27, TC-28

---

#### US-10 — Pause and resume a timer

> **As a** user, **I want to** pause the countdown mid-session, **so that** I can handle interruptions without losing my place.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given a running timer, when I tap Pause, then the countdown freezes and a Resume button is shown. |
| AC2 | Given a paused timer, when I tap Resume, then the countdown continues from where it stopped. |
| AC3 | Given a paused timer, when the phase-end time would have been reached, then no vibration fires until resumed. |

**Test refs:** TC-29, TC-30, TC-31

---

#### US-11 — Skip a phase

> **As a** user, **I want to** jump to the next phase immediately, **so that** I can adapt the session on the fly.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given a running or paused timer, when I tap Skip, then the current phase ends immediately and the next begins. |
| AC2 | Given I skip the final phase, then the session-complete vibration fires and the complete screen is shown. |
| AC3 | Given I skip a phase, then the phase-end vibration (5 short bursts) fires as if it completed naturally. |

**Test refs:** TC-32, TC-33, TC-34

---

#### US-12 — Stop a timer

> **As a** user, **I want to** abort a running session and return to the timer list, **so that** I can exit without completing the full session.

| # | Acceptance Criterion |
|---|---|
| AC1 | Given a running or paused timer, when I tap Stop, then the session ends without vibration and the timer list is shown. |
| AC2 | Given I stop a session, when I open the watch app again, then I see the timer list (not a resumed session). |

**Test refs:** TC-35, TC-36

---

## 4. Testing Strategy

### 4.1 Test Levels

#### Level 1 — Unit Tests (Companion App Logic)

**Framework:** Jest (or equivalent JS test runner)  
**Scope:** pure logic functions in the companion app that do not require a Fitbit runtime.

- Timer data model validation (title uniqueness, duration bounds, mode constraints)
- Sort order logic after drag-and-drop
- Phase sequence builder (add, remove, reorder)
- Default timer generation on first launch
- 10-timer cap enforcement

#### Level 2 — Integration Tests (Companion ↔ Watch Sync)

**Scope:** data serialisation, message passing, and file storage round-trips between companion app and watch simulator.

- Timer object serialises to JSON and deserialises without data loss
- Sync writes to watch storage and is readable by watch app module
- Deleting a timer removes it from watch storage on next sync
- Reorder change propagates to watch on sync

#### Level 3 — Manual On-Device Tests

Performed on physical **Fitbit Versa 2** hardware and, where available, Versa 3. Automated testing is not available for the watch runtime.

- All vibration patterns (5 short, 3 long) feel distinct and fire at correct moments
- Timer accuracy: run a 5-minute Mode A timer and verify completion within +/- 2 seconds
- Phase colour changes render correctly on the watch display
- Controls (Pause, Resume, Skip, Stop) respond correctly via watch buttons/tap
- Offline execution: disconnect Bluetooth, start a synced timer, verify it runs to completion

#### Level 4 — Acceptance Tests

Mapping of user stories to test cases. Executed manually against a fully integrated build.

---

### 4.2 Test Case Matrix

| TC ID | Test Description | Story Ref | Req Ref | Level |
|---|---|---|---|---|
| TC-01 | Timer list shows all saved timers in sort order | US-01 | FR-16 | L4 |
| TC-02 | Empty state shows only Create Timer button | US-01 | FR-17 | L4 |
| TC-03 | Create Timer button hidden at 10-timer cap | US-01 | FR-23 | L4 |
| TC-04 | Create Mode A timer with valid values | US-02 | FR-01 | L4 |
| TC-05 | Duplicate title blocked on save | US-02 | FR-19 | L1 |
| TC-06 | Duration below 1s blocked | US-02 | FR-06 | L1 |
| TC-07 | Duration above 5400s blocked | US-02 | FR-06 | L1 |
| TC-08 | Create Mode B timer with multiple phases | US-03 | FR-02 | L4 |
| TC-09 | Mode B phases preserved in order | US-03 | FR-05 | L2 |
| TC-10 | Mode B runs phases exactly once | US-03 | FR-02 | L3 |
| TC-11 | Mode B with zero phases blocked | US-03 | FR-05 | L1 |
| TC-12 | Edit screen pre-populates existing values | US-04 | FR-20 | L4 |
| TC-13 | Edited timer saved in-place (same list position) | US-04 | FR-20 | L4 |
| TC-14 | Editing title to duplicate blocked | US-04 | FR-19 | L1 |
| TC-15 | Delete timer removes it from list | US-05 | FR-21 | L4 |
| TC-16 | Deleting last timer shows empty state | US-05 | FR-17 | L4 |
| TC-17 | Deleted timer removed from watch after sync | US-05 | FR-26 | L2 |
| TC-18 | Drag-and-drop reorders list visually | US-06 | FR-22 | L4 |
| TC-19 | Reorder persists after app restart | US-06 | FR-22 | L4 |
| TC-20 | Reorder propagates to watch on sync | US-06 | FR-26 | L2 |
| TC-21 | Default timer present on first launch | US-07 | FR-24 | L4 |
| TC-22 | Default timer is editable | US-07 | FR-25 | L4 |
| TC-23 | Watch shows list of synced timers | US-08 | FR-15 | L3 |
| TC-24 | Tapping timer starts correct phase display | US-08 | FR-07 | L3 |
| TC-25 | Timer runs offline (no Bluetooth) | US-08 | FR-15 | L3 |
| TC-26 | 5 short bursts after non-final phase | US-09 | FR-08 | L3 |
| TC-27 | 3 long bursts after final phase | US-09 | FR-09 | L3 |
| TC-28 | Vibration fires with screen off | US-09 | FR-11 | L3 |
| TC-29 | Pause freezes countdown | US-10 | FR-12 | L3 |
| TC-30 | Resume continues from correct time | US-10 | FR-12 | L3 |
| TC-31 | No vibration fires while paused | US-10 | FR-12 | L3 |
| TC-32 | Skip advances to next phase | US-11 | FR-13 | L3 |
| TC-33 | Skipping final phase triggers complete flow | US-11 | FR-13 | L3 |
| TC-34 | Skip fires 5-short-burst vibration | US-11 | FR-08 | L3 |
| TC-35 | Stop ends session without vibration | US-12 | FR-14 | L3 |
| TC-36 | Stop returns to timer list | US-12 | FR-14 | L3 |

### 4.3 Test Environment

| Level | Environment |
|---|---|
| L1 / L2 (Unit & Integration) | Developer machine; Jest + Fitbit SDK mock objects |
| L3 (On-Device) | Physical Fitbit Versa 2; iOS or Android phone with Fitbit app installed; test build sideloaded via USB developer bridge |
| L4 (Acceptance) | Companion app running in Fitbit app settings page; watch paired and synced |

### 4.4 Out of Scope

- Performance benchmarking beyond timer accuracy
- Accessibility testing (screen reader, font scaling)
- Fitbit Versa 4 and Sense 2 (no third-party app support)
- Network / cloud reliability testing (app is fully local)

### 4.5 Pass / Fail Criteria

- **MUST requirements:** 100% of associated test cases must pass before release.
- **SHOULD requirements:** 80% pass rate acceptable for initial release; remainder tracked as known issues.
- **Timer accuracy (NFR-03):** Verified by TC-10 extended run; fail if drift exceeds +/- 1 second per 10 minutes.
