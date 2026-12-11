// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`): commands a scene author places in a
// scene. Each handler receives the RESOLVED fields and returns the declared
// outputs (scalars). Throwing fails this action only.
// Scene TRIGGERS are fired by the device (see src/devices/ventilationUnit.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { FAN_MODES, FAN_MODE_KEYS, setFanMode, setFireplace, setSetpoint } from './swegon.js';
import { patchLastState, refreshUnit } from './devices/ventilationUnit.js';

const logger = createLogger({ name: 'scenes' });

const MODE_BY_KEY = { away: FAN_MODES.AWAY, home: FAN_MODES.HOME, boost: FAN_MODES.BOOST };

/** Set the fan mode from its key ('away' | 'home' | 'boost'). */
export async function applyFanMode(config, modeKey) {
  const mode = MODE_BY_KEY[modeKey];
  if (!mode) {
    throw new Error(`Unknown fan mode: ${modeKey}`);
  }
  await setFanMode(config, mode);
  patchLastState({ fan_mode: mode });
  return modeKey;
}

export const SCENE_ACTIONS = {
  async set_fan_mode(gladys, { fields, config }) {
    logger.info(`Scene action set_fan_mode <- ${fields.mode}`);
    return { mode: await applyFanMode(config, fields.mode) };
  },

  async set_temperature(gladys, { fields, config }) {
    logger.info(`Scene action set_temperature <- ${fields.temperature}`);
    await setSetpoint(config, fields.temperature);
    return { setpoint: Math.round(Number(fields.temperature)) };
  },

  async set_fireplace(gladys, { fields, config }) {
    logger.info(`Scene action set_fireplace <- ${fields.state}`);
    await setFireplace(config, fields.state === 'on');
    return { active: fields.state === 'on' };
  },

  async refresh(gladys, { config }) {
    logger.info('Scene action refresh');
    const state = await refreshUnit(gladys, config);
    const outputs = {};
    if (state.fan_mode !== null) {
      outputs.fan_mode = FAN_MODE_KEYS[state.fan_mode] ?? 'unknown';
    }
    if (state.supply_air_temperature !== null) {
      outputs.supply_air_temperature = state.supply_air_temperature;
    }
    return outputs;
  },
};
