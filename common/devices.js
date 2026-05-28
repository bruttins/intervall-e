/**
 * @file devices.js
 * @description Device model registry for all supported and candidate Fitbit devices.
 *
 * HOW TO ADD A NEW FITBIT MODEL
 * ─────────────────────────────
 * 1. Add an entry to DEVICE_REGISTRY below with the device's codename,
 *    SDK version, and display dimensions. Set `supported: true`.
 * 2. Add the buildTarget codename to the "buildTargets" array in package.json.
 * 3. Run `npm run build` to verify compilation for the new target.
 *
 * No other code changes are required for standard screen layouts because
 * the watch UI uses percentage-based sizing wherever possible.
 *
 * @typedef {Object} DeviceConfig
 * @property {string}  name          - Human-readable device name
 * @property {string}  buildTarget   - Fitbit SDK build target codename
 * @property {number}  sdkVersion    - Fitbit OS SDK major version
 * @property {number}  displayWidth  - Screen width in pixels
 * @property {number}  displayHeight - Screen height in pixels
 * @property {boolean} supported     - Whether this device is actively targeted
 */

/** @type {Object.<string, DeviceConfig>} */
export const DEVICE_REGISTRY = {

  // ── Primary target ───────────────────────────────────────────────────────
  higgs: {
    name:          "Fitbit Versa 2",
    buildTarget:   "higgs",
    sdkVersion:    4,
    displayWidth:  300,
    displayHeight: 300,
    supported:     true,
  },

  // ── Secondary target ─────────────────────────────────────────────────────
  vulcan: {
    name:          "Fitbit Versa 3",
    buildTarget:   "vulcan",
    sdkVersion:    5,
    displayWidth:  336,
    displayHeight: 336,
    supported:     true,
  },

  // ── Future candidates — set supported: true and add to package.json ──────

  atlas: {
    name:          "Fitbit Sense",
    buildTarget:   "atlas",
    sdkVersion:    5,
    displayWidth:  336,
    displayHeight: 336,
    supported:     false, // Same display + SDK as Versa 3; enable when ready
  },

  meson: {
    name:          "Fitbit Versa (original)",
    buildTarget:   "meson",
    sdkVersion:    2,
    displayWidth:  300,
    displayHeight: 300,
    supported:     false, // Older SDK — requires compatibility testing
  },

  ionic: {
    name:          "Fitbit Ionic",
    buildTarget:   "ionic",
    sdkVersion:    2,
    displayWidth:  348,
    displayHeight: 250,
    supported:     false, // Different aspect ratio — layout adjustment needed
  },
};

/**
 * Returns only the devices that are currently supported (supported: true).
 * Useful for displaying device info in the companion app or for validation.
 *
 * @returns {DeviceConfig[]}
 */
export function getSupportedDevices() {
  return Object.values(DEVICE_REGISTRY).filter((d) => d.supported);
}

/**
 * Looks up a device configuration by its Fitbit SDK build target codename.
 *
 * @param {string} buildTarget - e.g. "higgs", "vulcan"
 * @returns {DeviceConfig | undefined}
 */
export function getDeviceByBuildTarget(buildTarget) {
  return DEVICE_REGISTRY[buildTarget];
}
