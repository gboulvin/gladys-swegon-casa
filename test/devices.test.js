import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_BLUEPRINTS, buildDiscoveredDevices, createPoller } from '../src/devices/index.js';
import {
  FEATURE,
  featureExternalId,
  resetLastState,
  ventilationUnit,
} from '../src/devices/ventilationUnit.js';
import { normalizeConfig } from '../src/config.js';
import { readState, setSetpoint } from '../src/swegon.js';
import { startFakeUnit } from './fakeUnit.js';

const configFor = (unit) => normalizeConfig({ host: '127.0.0.1', port: unit.port });

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, normalizeConfig()));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries name, min, max, read_only and has_feedback', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, normalizeConfig())) {
    for (const f of device.features) {
      assert.equal(typeof f.name, 'string');
      assert.equal(typeof f.min, 'number', f.name);
      assert.equal(typeof f.max, 'number', f.name);
      assert.ok(f.min <= f.max, f.name);
      assert.equal(typeof f.read_only, 'boolean', f.name);
      assert.equal(typeof f.has_feedback, 'boolean', f.name);
    }
  }
});

test('readState decodes the registers, signed temperatures included', async () => {
  const unit = await startFakeUnit();
  try {
    const state = await readState(configFor(unit));
    assert.equal(state.fresh_air_temperature, -1);
    assert.equal(state.supply_air_temperature, 19.5);
    assert.equal(state.co2, 640);
    assert.equal(state.bypass, 1);
    assert.equal(state.fan_mode, 2);
    assert.equal(state.setpoint, 20);
  } finally {
    await unit.close();
  }
});

test('a register the unit does not implement reads as null', async () => {
  const unit = await startFakeUnit({ input: { 6202: 200 } });
  try {
    const state = await readState(configFor(unit));
    assert.equal(state.supply_air_temperature, 20);
    assert.equal(state.co2, null);
  } finally {
    await unit.close();
  }
});

test('readState fails when the unit is unreachable or not configured', async () => {
  await assert.rejects(() => readState(normalizeConfig()), /not configured/);
  const unit = await startFakeUnit();
  const config = configFor(unit);
  await unit.close();
  await assert.rejects(() => readState(config), /Cannot reach/);
});

test('onPoll publishes the states, and fires events on changes only', async () => {
  resetLastState();
  const unit = await startFakeUnit();
  const gladys = createFakeGladys();
  const config = configFor(unit);
  try {
    await ventilationUnit.onPoll(gladys, config);
    const published = gladys.fake.lastState(featureExternalId(gladys, FEATURE.SUPPLY_AIR));
    assert.equal(published, 19.5);
    assert.equal(gladys.fake.sceneEvents.length, 0, 'first read is a baseline');

    unit.registers[3][5000] = 3; // boost
    unit.registers[4][6327] = 1; // defrost
    unit.registers[4][6342] = 0; // service due
    await ventilationUnit.onPoll(gladys, config);
    const keys = gladys.fake.sceneEvents.map((e) => e.key).sort();
    assert.deepEqual(keys, ['defrost_started', 'fan_mode_changed', 'service_due']);
    assert.equal(
      gladys.fake.sceneEvents.find((e) => e.key === 'fan_mode_changed').data.mode,
      'boost',
    );

    await ventilationUnit.onPoll(gladys, config);
    assert.equal(gladys.fake.sceneEvents.length, 3, 'no event without a change');
  } finally {
    resetLastState();
    await unit.close();
  }
});

test('onSetValue writes the fan mode, the setpoint and the fireplace', async () => {
  resetLastState();
  const unit = await startFakeUnit();
  const gladys = createFakeGladys();
  const config = configFor(unit);
  const feature = (key) => ({ external_id: featureExternalId(gladys, key) });
  try {
    await ventilationUnit.onSetValue(gladys, {
      feature: feature(FEATURE.FAN_MODE),
      value: 3,
      config,
    });
    await ventilationUnit.onSetValue(gladys, {
      feature: feature(FEATURE.SETPOINT),
      value: 21,
      config,
    });
    await ventilationUnit.onSetValue(gladys, {
      feature: feature(FEATURE.FIREPLACE),
      value: 1,
      config,
    });
    assert.deepEqual(unit.writes, [
      { address: 5000, value: 3 },
      { address: 5100, value: 21 },
      { address: 5001, value: 1 },
    ]);
    await assert.rejects(
      ventilationUnit.onSetValue(gladys, { feature: feature(FEATURE.CO2), value: 1, config }),
      /read-only/,
    );
  } finally {
    resetLastState();
    await unit.close();
  }
});

test('the setpoint is bounded to the unit range', async () => {
  await assert.rejects(() => setSetpoint(normalizeConfig({ host: 'x' }), 30), /16-23/);
});

test('the poller honors the refresh interval', async () => {
  const gladys = createFakeGladys();
  const device = { external_id: ventilationUnit.deviceExternalId(gladys) };
  let reads = 0;
  const original = ventilationUnit.onPoll;
  ventilationUnit.onPoll = async () => {
    reads += 1;
  };
  try {
    const poll = createPoller();
    const config = normalizeConfig({ poll_frequency: 300 });
    assert.equal(await poll(gladys, device, config), true);
    assert.equal(await poll(gladys, device, config), false);
    assert.equal(reads, 1);
  } finally {
    ventilationUnit.onPoll = original;
  }
});

test('the test_connection action reports success and failure', async () => {
  resetLastState();
  const unit = await startFakeUnit();
  const gladys = createFakeGladys();
  try {
    const ok = await ventilationUnit.actions.test_connection(gladys, { config: configFor(unit) });
    assert.match(ok.en, /Connected/);
  } finally {
    resetLastState();
    await unit.close();
  }
  const ko = await ventilationUnit.actions.test_connection(gladys, { config: configFor(unit) });
  assert.match(ko.en, /failed/);
  const unset = await ventilationUnit.actions.test_connection(gladys, {
    config: normalizeConfig(),
  });
  assert.match(unset.en, /address/);
});
