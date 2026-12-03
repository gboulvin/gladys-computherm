// -----------------------------------------------------------------------------
// Device type: Computherm B Series Wi-Fi thermostat (one per serial number).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'thermostat';

export const FEATURE = {
  TEMPERATURE: 'temperature',
  TARGET: 'target-temperature',
  HEATING: 'heating',
};

// Scene trigger keys, as declared in the manifest `scene_triggers`. Keys are
// forever: scenes store them.
export const HEATING_CHANGED_TRIGGER = 'heating_changed';
export const WENT_OFFLINE_TRIGGER = 'went_offline';
export const SCENE_TRIGGER_KEYS = [HEATING_CHANGED_TRIGGER, WENT_OFFLINE_TRIGGER];

// Default range of the manual set point (the cloud may enforce its own).
const SETPOINT_MIN = 5;
const SETPOINT_MAX = 30;

// `platformId` is the serial number: never the editable name.
export const externalIdsOf = (gladys, serial) => gladys.externalIds(DEVICE_TYPE, serial);

export function buildDevice(gladys, thermostat) {
  const ids = externalIdsOf(gladys, thermostat.serial);
  return {
    name: thermostat.name,
    external_id: ids.device,
    // Gladys polls once a minute at most.
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Temperature',
        external_id: ids.feature(FEATURE.TEMPERATURE),
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: -40,
        max: 80,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Target temperature',
        external_id: ids.feature(FEATURE.TARGET),
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: SETPOINT_MIN,
        max: SETPOINT_MAX,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
      {
        name: 'Heating',
        external_id: ids.feature(FEATURE.HEATING),
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        min: 0,
        max: 1,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ],
  };
}

/**
 * Publish the known values of a thermostat, and fire the scene triggers for
 * what changed since `previous` (nothing fires on the very first read: that
 * is not a change).
 */
export async function publishThermostat(gladys, thermostat, previous) {
  const ids = externalIdsOf(gladys, thermostat.serial);
  const states = [
    [FEATURE.TEMPERATURE, thermostat.temperature],
    [FEATURE.TARGET, thermostat.target],
    [FEATURE.HEATING, thermostat.heating === undefined ? undefined : Number(thermostat.heating)],
  ];
  for (const [feature, value] of states) {
    if (value !== undefined) {
      await gladys.publishState(ids.feature(feature), value);
    }
  }
  if (!previous) {
    return;
  }
  const variables = {
    device: ids.device,
    device_name: thermostat.name,
    temperature: thermostat.temperature ?? null,
    target: thermostat.target ?? null,
  };
  if (
    previous.heating !== undefined &&
    thermostat.heating !== undefined &&
    previous.heating !== thermostat.heating
  ) {
    await gladys.publishSceneEvent(HEATING_CHANGED_TRIGGER, {
      ...variables,
      heating: thermostat.heating,
      state: thermostat.heating ? 'on' : 'off',
    });
  }
  if (previous.online === true && thermostat.online === false) {
    await gladys.publishSceneEvent(WENT_OFFLINE_TRIGGER, variables);
  }
}
