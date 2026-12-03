// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene, declared in the
// manifest `scene_actions` and registered by index.js under the same key. The
// fields arrive resolved; a `"source": "devices"` field is a device external_id.
// Throwing fails this action only. Scene TRIGGERS are fired by
// src/devices/thermostat.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

function serialOrThrow(service, externalId) {
  const serial = service.serialOfExternalId(externalId);
  if (!serial) {
    throw new Error(`Unknown thermostat ${externalId}`);
  }
  return serial;
}

export const SCENE_ACTIONS = {
  async set_target_temperature(service, { fields }) {
    logger.info(`Scene action set_target_temperature <- ${fields.device}`);
    const target = await service.setTarget(
      serialOrThrow(service, fields.device),
      fields.temperature,
    );
    return { target };
  },
  async set_mode(service, { fields }) {
    logger.info(`Scene action set_mode <- ${fields.device} ${fields.mode}`);
    const mode = await service.setMode(serialOrThrow(service, fields.device), fields.mode);
    return { mode };
  },
  async refresh_thermostats(service) {
    const thermostats = await service.refresh({ force: true });
    return { count: thermostats.length };
  },
};
