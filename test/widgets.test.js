import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { refreshUnit, resetLastState } from '../src/devices/ventilationUnit.js';
import { UNIT_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { startFakeUnit } from './fakeUnit.js';

const widget = WIDGETS[UNIT_STATUS_WIDGET];

test('the content is valid before any read and after one', async () => {
  resetLastState();
  const gladys = createFakeGladys();
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { config: {} })), []);

  const unit = await startFakeUnit();
  try {
    await refreshUnit(gladys, normalizeConfig({ host: '127.0.0.1', port: unit.port }));
    const content = await widget.get(gladys, { config: {} });
    assert.deepEqual(validateWidgetContent(content), []);
    const status = content.components.find((c) => c.type === 'status');
    assert.equal(status.items[0].color, 'success');
  } finally {
    resetLastState();
    await unit.close();
  }
});

test('the live tiles reference published features', async () => {
  const gladys = createFakeGladys();
  const ids = new Set(
    buildDiscoveredDevices(gladys, normalizeConfig()).flatMap((d) =>
      d.features.map((f) => f.external_id),
    ),
  );
  const tiles = (await widget.get(gladys, { config: {} })).components.filter(
    (c) => c.device_feature,
  );
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(ids.has(tile.device_feature), tile.device_feature);
  }
});

test('every button action is handled and answers a toast', async () => {
  resetLastState();
  const gladys = createFakeGladys();
  const unit = await startFakeUnit();
  const config = normalizeConfig({ host: '127.0.0.1', port: unit.port });
  try {
    const buttons = (await widget.get(gladys, { config })).components.filter((c) => c.action);
    assert.equal(buttons.length, 3);
    for (const { action } of buttons) {
      const toast = await widget.action(gladys, {
        actionKey: action.key,
        params: action.params,
        settings: {},
        config,
      });
      assert.ok(toast.en);
    }
    assert.deepEqual(
      unit.writes.map((w) => w.value),
      [1, 2, 3],
    );
    await assert.rejects(
      widget.action(gladys, { actionKey: 'nope', params: {}, settings: {}, config }),
      /Unknown widget action/,
    );
  } finally {
    resetLastState();
    await unit.close();
  }
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.equal(gladys.fake.widgetRefreshes.length, Object.keys(WIDGETS).length);
});
