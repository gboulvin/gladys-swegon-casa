// -----------------------------------------------------------------------------
// Device type: SWEGON CASA VENTILATION UNIT.
//
// One unit per integration (host/port in the config). It is polled over Modbus
// TCP; the fan mode, the temperature setpoint and the fireplace function are
// commands. Scene events (fan mode changed, defrost started, service due) are
// derived from the differences between two polls.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES as CATEGORY,
  DEVICE_FEATURE_TYPES as TYPE,
  DEVICE_FEATURE_UNITS as UNIT,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import {
  FAN_MODES,
  FAN_MODE_KEYS,
  SETPOINT_RANGE,
  readState,
  setFanMode,
  setFireplace,
  setSetpoint,
} from '../swegon.js';

const DEVICE_TYPE = 'ventilation-unit';
// One unit per installation: the id never depends on the (changeable) address.
const PLATFORM_DEVICE_ID = 'casa';

const text = (en, fr, de, es) => ({ en, fr, de, es });

const logger = createLogger({ name: DEVICE_TYPE });

// Scene trigger keys, as declared in the manifest `scene_triggers` field.
export const FAN_MODE_CHANGED_TRIGGER = 'fan_mode_changed';
export const DEFROST_STARTED_TRIGGER = 'defrost_started';
export const SERVICE_DUE_TRIGGER = 'service_due';

// Feature keys are forever (Gladys stores them): never rename one.
export const FEATURE = {
  FRESH_AIR: 'fresh-air-temperature',
  SUPPLY_AIR: 'supply-air-temperature',
  EXTRACT_AIR: 'extract-air-temperature',
  WASTE_AIR: 'waste-air-temperature',
  CO2: 'co2',
  HUMIDITY: 'humidity',
  SUPPLY_FAN: 'supply-fan',
  EXHAUST_FAN: 'exhaust-fan',
  FAN_MODE: 'fan-mode',
  SETPOINT: 'setpoint',
  FIREPLACE: 'fireplace',
  DEFROST: 'defrost',
  BYPASS: 'bypass',
  SERVICE_HOURS: 'service-hours',
};

const temperature = (name, key, stateKey) => ({
  name,
  key,
  stateKey,
  category: CATEGORY.TEMPERATURE_SENSOR,
  type: TYPE.SENSOR.DECIMAL,
  unit: UNIT.CELSIUS,
  min: -50,
  max: 100,
});

const sensorBinary = (name, key, stateKey) => ({
  name,
  key,
  stateKey,
  category: CATEGORY.SWITCH,
  type: TYPE.SWITCH.BINARY,
  min: 0,
  max: 1,
});

// feature definition -> the key of the state read by src/swegon.js
const FEATURES = [
  temperature('Fresh air temperature', FEATURE.FRESH_AIR, 'fresh_air_temperature'),
  temperature('Supply air temperature', FEATURE.SUPPLY_AIR, 'supply_air_temperature'),
  temperature('Extract air temperature', FEATURE.EXTRACT_AIR, 'extract_air_temperature'),
  temperature('Waste air temperature', FEATURE.WASTE_AIR, 'waste_air_temperature'),
  {
    name: 'CO2',
    key: FEATURE.CO2,
    stateKey: 'co2',
    category: CATEGORY.CO2_SENSOR,
    type: TYPE.SENSOR.INTEGER,
    unit: UNIT.PPM,
    min: 0,
    max: 5000,
  },
  {
    name: 'Relative humidity',
    key: FEATURE.HUMIDITY,
    stateKey: 'humidity',
    category: CATEGORY.HUMIDITY_SENSOR,
    type: TYPE.SENSOR.DECIMAL,
    unit: UNIT.PERCENT,
    min: 0,
    max: 100,
  },
  {
    name: 'Supply fan',
    key: FEATURE.SUPPLY_FAN,
    stateKey: 'supply_fan_percent',
    category: CATEGORY.FAN,
    type: TYPE.FAN.PERCENT,
    unit: UNIT.PERCENT,
    min: 0,
    max: 100,
  },
  {
    name: 'Exhaust fan',
    key: FEATURE.EXHAUST_FAN,
    stateKey: 'exhaust_fan_percent',
    category: CATEGORY.FAN,
    type: TYPE.FAN.PERCENT,
    unit: UNIT.PERCENT,
    min: 0,
    max: 100,
  },
  {
    // 1 = away, 2 = home, 3 = boost
    name: 'Fan mode',
    key: FEATURE.FAN_MODE,
    stateKey: 'fan_mode',
    category: CATEGORY.FAN,
    type: TYPE.FAN.MODE,
    min: FAN_MODES.AWAY,
    max: FAN_MODES.BOOST,
    read_only: false,
    has_feedback: true,
  },
  {
    name: 'Temperature setpoint',
    key: FEATURE.SETPOINT,
    stateKey: 'setpoint',
    category: CATEGORY.THERMOSTAT,
    type: TYPE.THERMOSTAT.TARGET_TEMPERATURE,
    unit: UNIT.CELSIUS,
    min: SETPOINT_RANGE.min,
    max: SETPOINT_RANGE.max,
    read_only: false,
    has_feedback: true,
  },
  {
    name: 'Fireplace function',
    ...sensorBinary('Fireplace function', FEATURE.FIREPLACE, 'fireplace_active'),
    read_only: false,
    has_feedback: true,
  },
  sensorBinary('Defrost active', FEATURE.DEFROST, 'defrost'),
  sensorBinary('Heat exchanger bypass', FEATURE.BYPASS, 'bypass'),
  {
    name: 'Hours to next service',
    key: FEATURE.SERVICE_HOURS,
    stateKey: 'service_hours',
    category: CATEGORY.COUNTER_SENSOR,
    type: TYPE.SENSOR.INTEGER,
    unit: UNIT.HOURS,
    min: 0,
    max: 65535,
  },
];

// Last state read (or written), shared with the dashboard widget.
let lastState = null;
export const getLastState = () => lastState;
// Reflect a command at once, so the widget does not show the old value.
export const patchLastState = (patch) => {
  lastState = { ...lastState, ...patch };
};
export const resetLastState = () => {
  lastState = null;
};

function ids(gladys) {
  return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
}

export const featureExternalId = (gladys, key) => ids(gladys).feature(key);

async function publishStates(gladys, state) {
  for (const feature of FEATURES) {
    const value = state[feature.stateKey];
    if (typeof value === 'number') {
      await gladys.publishState(ids(gladys).feature(feature.key), value);
    }
  }
}

async function fireEvents(gladys, previous, state) {
  if (!previous) {
    return; // first read: nothing changed, only a baseline
  }
  const device = ids(gladys).device;
  if (state.fan_mode !== null && previous.fan_mode !== state.fan_mode) {
    await gladys.publishSceneEvent(FAN_MODE_CHANGED_TRIGGER, {
      device,
      mode: FAN_MODE_KEYS[state.fan_mode] ?? 'unknown',
    });
  }
  if (!previous.defrost && state.defrost) {
    await gladys.publishSceneEvent(DEFROST_STARTED_TRIGGER, { device });
  }
  // Edge only: one event when the counter reaches zero, not one per poll.
  if (previous.service_hours > 0 && state.service_hours === 0) {
    await gladys.publishSceneEvent(SERVICE_DUE_TRIGGER, { device });
  }
}

/**
 * Read the unit, publish the states and fire the events. Resolves the state.
 * Shared by the poll, the `refresh` scene action and the connection test.
 */
export async function refreshUnit(gladys, config) {
  const state = await readState(config);
  const previous = lastState;
  lastState = state;
  await publishStates(gladys, state);
  await fireEvents(gladys, previous, state);
  // The dashboard widget shows computed rows (unit state, fan mode).
  gladys.requestWidgetRefresh('unit_status');
  return state;
}

export const ventilationUnit = {
  key: DEVICE_TYPE,

  sceneTriggers: [FAN_MODE_CHANGED_TRIGGER, DEFROST_STARTED_TRIGGER, SERVICE_DUE_TRIGGER],

  deviceExternalId(gladys) {
    return ids(gladys).device;
  },

  buildDevice(gladys) {
    return {
      name: 'Swegon CASA',
      external_id: ids(gladys).device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: FEATURES.map(({ key, stateKey: _stateKey, ...feature }) => ({
        read_only: true,
        has_feedback: false,
        keep_history: true,
        ...feature,
        external_id: ids(gladys).feature(key),
      })),
    };
  },

  // Manifest `actions` (buttons of the Configuration screen).
  actions: {
    async test_connection(gladys, { config }) {
      if (!config.host) {
        return text(
          'Set the address of the unit first.',
          "Renseignez d'abord l'adresse de l'unité.",
          'Geben Sie zuerst die Adresse des Geräts ein.',
          'Indique primero la dirección de la unidad.',
        );
      }
      try {
        const state = await refreshUnit(gladys, config);
        const mode = FAN_MODE_KEYS[state.fan_mode] ?? '?';
        return text(
          `Connected. Fan mode: ${mode}.`,
          `Connecté. Mode de ventilation : ${mode}.`,
          `Verbunden. Lüftungsmodus: ${mode}.`,
          `Conectado. Modo de ventilación: ${mode}.`,
        );
      } catch (err) {
        return text(
          `Connection failed: ${err.message}`,
          `Connexion impossible : ${err.message}`,
          `Verbindung fehlgeschlagen: ${err.message}`,
          `Conexión fallida: ${err.message}`,
        );
      }
    },
  },

  async onPoll(gladys, config) {
    await refreshUnit(gladys, config);
  },

  async onSetValue(gladys, { feature, value, config }) {
    const { key } = FEATURES.find((f) => ids(gladys).feature(f.key) === feature.external_id) ?? {};
    logger.info(`Command ${key} = ${value}`);
    if (key === FEATURE.FAN_MODE) {
      await setFanMode(config, value);
      lastState = { ...lastState, fan_mode: value };
    } else if (key === FEATURE.SETPOINT) {
      await setSetpoint(config, value);
      lastState = { ...lastState, setpoint: Math.round(value) };
    } else if (key === FEATURE.FIREPLACE) {
      await setFireplace(config, value === 1);
      lastState = { ...lastState, fireplace_active: value === 1 ? 1 : 0 };
    } else {
      throw new Error(`${feature.external_id} is read-only`);
    }
    // Optimistic feedback: the unit applies it at once. No scene event here
    // (the baseline moves with the command), only a poll difference fires one.
    await gladys.publishState(
      feature.external_id,
      key === FEATURE.SETPOINT ? Math.round(value) : value,
    );
  },
};
