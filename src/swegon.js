// -----------------------------------------------------------------------------
// Swegon CASA driver: register map and high-level reads / writes.
//
// Register map: Swegon CASA Modbus list (R4-C), as used by the community
// integrations. Not every unit implements every register: a register the unit
// refuses is reported as `null`, never as an error.
// -----------------------------------------------------------------------------

import { FUNCTION_CODES, withModbus } from './modbus.js';

export const FAN_MODES = { AWAY: 1, HOME: 2, BOOST: 3 };
export const FAN_MODE_KEYS = { 1: 'away', 2: 'home', 3: 'boost' };

export const UNIT_STATES = {
  0: 'external_stop',
  1: 'user_stopped',
  2: 'starting',
  3: 'normal',
  4: 'commissioning',
};

export const SETPOINT_RANGE = { min: 16, max: 23 };

const HOLDING = {
  FAN_MODE: 5000,
  FIREPLACE: 5001,
  SETPOINT: 5100,
};

// Read-only registers (input registers): key, address, decoder.
const signed = (raw) => (raw > 0x7fff ? raw - 0x10000 : raw);
const tenth = (raw) => signed(raw) / 10;
const bit = (raw) => (raw & 1 ? 1 : 0);

const INPUT_REGISTERS = [
  ['fresh_air_temperature', 6200, tenth],
  ['supply_air_temperature', 6202, tenth],
  ['extract_air_temperature', 6203, tenth],
  ['waste_air_temperature', 6204, tenth],
  ['co2', 6212, (raw) => raw],
  ['humidity', 6213, (raw) => raw],
  ['unit_state', 6300, (raw) => raw],
  ['supply_fan_percent', 6302, (raw) => raw],
  ['exhaust_fan_percent', 6303, (raw) => raw],
  ['defrost', 6327, (raw) => (raw > 0 ? 1 : 0)],
  ['fireplace_active', 6334, bit],
  ['bypass', 6340, bit],
  ['service_hours', 6342, (raw) => raw],
];

const HOLDING_REGISTERS = [
  ['fan_mode', HOLDING.FAN_MODE, (raw) => raw],
  ['setpoint', HOLDING.SETPOINT, (raw) => raw],
];

function connectionOptions(config) {
  if (!config.host) {
    throw new Error('The unit address is not configured');
  }
  return { host: config.host, port: config.port, unitId: config.slave_id };
}

async function readOne(client, functionCode, address) {
  try {
    const [raw] = await client.readRegisters(functionCode, address);
    return raw;
  } catch (err) {
    // The unit answered "no such register": skip it. A dead link rethrows.
    if (err.code === undefined) {
      throw err;
    }
    return null;
  }
}

/**
 * Read the whole state of the unit. Resolves an object of the keys above, a
 * value being `null` when the unit does not implement its register.
 */
export async function readState(config) {
  return withModbus(connectionOptions(config), async (client) => {
    const state = {};
    for (const [key, address, decode] of INPUT_REGISTERS) {
      const raw = await readOne(client, FUNCTION_CODES.READ_INPUT, address);
      state[key] = raw === null ? null : decode(raw);
    }
    for (const [key, address, decode] of HOLDING_REGISTERS) {
      const raw = await readOne(client, FUNCTION_CODES.READ_HOLDING, address);
      state[key] = raw === null ? null : decode(raw);
    }
    return state;
  });
}

export async function setFanMode(config, mode) {
  if (!Object.values(FAN_MODES).includes(mode)) {
    throw new Error(`Invalid fan mode: ${mode}`);
  }
  await withModbus(connectionOptions(config), (client) =>
    client.writeRegister(HOLDING.FAN_MODE, mode),
  );
}

export async function setSetpoint(config, celsius) {
  const value = Math.round(Number(celsius));
  if (!(value >= SETPOINT_RANGE.min && value <= SETPOINT_RANGE.max)) {
    throw new Error(
      `The temperature setpoint must be ${SETPOINT_RANGE.min}-${SETPOINT_RANGE.max} °C`,
    );
  }
  await withModbus(connectionOptions(config), (client) =>
    client.writeRegister(HOLDING.SETPOINT, value),
  );
}

export async function setFireplace(config, on) {
  await withModbus(connectionOptions(config), (client) =>
    client.writeRegister(HOLDING.FIREPLACE, on ? 1 : 0),
  );
}
