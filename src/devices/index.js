// -----------------------------------------------------------------------------
// Thermostat service: owns the cloud client and the cache of the last known
// state of each thermostat, and is the single path to read and command them
// (device handlers, manifest actions, scene actions and the widget).
// -----------------------------------------------------------------------------

import { createClient, ComputhermError, MODES } from '../computherm.js';
import {
  SCENE_TRIGGER_KEYS as THERMOSTAT_TRIGGERS,
  buildDevice,
  externalIdsOf,
  publishThermostat,
} from './thermostat.js';

export { MODES };
export const SCENE_TRIGGER_KEYS = THERMOSTAT_TRIGGERS;

// Two refreshes closer than this reuse the cache (one poll per device, one
// cloud round-trip for the whole account).
const REFRESH_MIN_INTERVAL_MS = 20_000;

export function createService(gladys, { fetchImpl } = {}) {
  let client;
  let configured = false;
  let thermostats = new Map();
  let lastRefresh = 0;
  let inFlight;

  async function doRefresh() {
    const fresh = await client.listThermostats();
    const previous = thermostats;
    thermostats = new Map(fresh.map((thermostat) => [thermostat.serial, thermostat]));
    lastRefresh = Date.now();
    for (const thermostat of fresh) {
      await publishThermostat(gladys, thermostat, previous.get(thermostat.serial));
    }
    return fresh;
  }

  const requireClient = () => {
    if (!configured) {
      throw new ComputhermError('Computherm account not configured');
    }
  };

  const bySerialOrThrow = (serial) => {
    const thermostat = thermostats.get(serial);
    if (!thermostat) {
      throw new ComputhermError(`Unknown thermostat ${serial}`);
    }
    return thermostat;
  };

  return {
    /** (Re)build the client from the config; the cache is dropped. */
    configure(config) {
      configured = Boolean(config.email && config.password);
      client = createClient({ email: config.email, password: config.password, fetchImpl });
      thermostats = new Map();
      lastRefresh = 0;
    },
    isConfigured: () => configured,
    list: () => [...thermostats.values()],
    /** Serial number of a Gladys device, from its external_id. */
    serialOf(device) {
      return [...thermostats.keys()].find(
        (serial) => externalIdsOf(gladys, serial).device === device.external_id,
      );
    },
    /** Refresh the cache and publish; `force` bypasses the throttle. */
    async refresh({ force = false } = {}) {
      requireClient();
      if (!force && Date.now() - lastRefresh < REFRESH_MIN_INTERVAL_MS) {
        return [...thermostats.values()];
      }
      inFlight ??= doRefresh().finally(() => {
        inFlight = undefined;
      });
      return inFlight;
    },
    /** Discovery payload: the thermostats of the account. */
    async discover() {
      if (!configured) {
        return [];
      }
      return (await this.refresh({ force: true })).map((t) => buildDevice(gladys, t));
    },
    async setTarget(serial, temperature) {
      requireClient();
      const thermostat = bySerialOrThrow(serial);
      const value = Math.round(Number(temperature) * 10) / 10;
      if (!Number.isFinite(value)) {
        throw new ComputhermError('Invalid temperature');
      }
      // MANUAL mode: a set point only applies there.
      await client.sendCommand(thermostat.id, { mode: 'MANUAL', manual_set_point: value });
      thermostats.set(serial, { ...thermostat, mode: 'MANUAL', target: value });
      return value;
    },
    async setMode(serial, mode) {
      requireClient();
      const thermostat = bySerialOrThrow(serial);
      if (!MODES.includes(mode)) {
        throw new ComputhermError(`Unsupported mode ${mode}`);
      }
      await client.sendCommand(thermostat.id, { mode });
      thermostats.set(serial, { ...thermostat, mode });
      return mode;
    },
    /** `serial` of a manifest "devices" field value (a device external_id). */
    serialOfExternalId(externalId) {
      return this.serialOf({ external_id: externalId });
    },
    /** Test the account: log in and count the thermostats. */
    async test() {
      requireClient();
      return (await this.refresh({ force: true })).length;
    },
  };
}
