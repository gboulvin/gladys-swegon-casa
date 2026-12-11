import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings and trims the host', () => {
  const config = normalizeConfig({ host: ' 10.0.0.5 ', port: '1502', slave_id: '1' });
  assert.equal(config.host, '10.0.0.5');
  assert.equal(config.port, 1502);
  assert.equal(config.slave_id, 1);
});

test('normalizeConfig falls back to the default for an empty numeric field', () => {
  assert.equal(normalizeConfig({ port: '' }).port, 502);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});
