import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { resetLastState } from '../src/devices/ventilationUnit.js';
import { normalizeConfig } from '../src/config.js';
import { startFakeUnit } from './fakeUnit.js';

async function withUnit(fn) {
  resetLastState();
  const unit = await startFakeUnit();
  const config = normalizeConfig({ host: '127.0.0.1', port: unit.port });
  try {
    await fn(unit, config, createFakeGladys());
  } finally {
    resetLastState();
    await unit.close();
  }
}

test('set_fan_mode writes the mode and returns it', () =>
  withUnit(async (unit, config, gladys) => {
    const out = await SCENE_ACTIONS.set_fan_mode(gladys, { fields: { mode: 'boost' }, config });
    assert.deepEqual(out, { mode: 'boost' });
    assert.deepEqual(unit.writes, [{ address: 5000, value: 3 }]);
    await assert.rejects(
      SCENE_ACTIONS.set_fan_mode(gladys, { fields: { mode: 'warp' }, config }),
      /Unknown fan mode/,
    );
  }));

test('set_temperature and set_fireplace write their registers', () =>
  withUnit(async (unit, config, gladys) => {
    assert.deepEqual(
      await SCENE_ACTIONS.set_temperature(gladys, { fields: { temperature: 22 }, config }),
      { setpoint: 22 },
    );
    assert.deepEqual(
      await SCENE_ACTIONS.set_fireplace(gladys, { fields: { state: 'on' }, config }),
      { active: true },
    );
    assert.deepEqual(unit.writes, [
      { address: 5100, value: 22 },
      { address: 5001, value: 1 },
    ]);
  }));

test('refresh reads the unit and returns the declared outputs only', () =>
  withUnit(async (unit, config, gladys) => {
    const out = await SCENE_ACTIONS.refresh(gladys, { config });
    assert.deepEqual(out, { fan_mode: 'home', supply_air_temperature: 19.5 });
    assert.ok(gladys.fake.states.length > 0);
  }));
