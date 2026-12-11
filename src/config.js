// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest ones.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Address of the Modbus TCP gateway of the unit (empty until configured).
  host: '',
  port: 502,
  // Modbus slave id of the unit (0x10 on most CASA units).
  slave_id: 16,
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 60,
};

const intOr = (value, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) && value !== '' && value !== null ? Math.trunc(number) : fallback;
};

/**
 * Merge the user config with the defaults and force the types (a form may
 * deliver numbers as strings).
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: String(raw.host ?? DEFAULT_CONFIG.host).trim(),
    port: intOr(raw.port, DEFAULT_CONFIG.port),
    slave_id: intOr(raw.slave_id, DEFAULT_CONFIG.slave_id),
    poll_frequency: intOr(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}
