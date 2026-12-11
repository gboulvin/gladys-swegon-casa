// -----------------------------------------------------------------------------
// Dashboard widget (manifest `widgets`): the essentials of the unit, with the
// three fan modes one tap away. Device-bound tiles are live; the computed rows
// (unit state, fan mode) come from the last read.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FAN_MODE_KEYS, UNIT_STATES } from './swegon.js';
import { applyFanMode } from './scenes.js';
import { FEATURE, featureExternalId, getLastState } from './devices/ventilationUnit.js';

const logger = createLogger({ name: 'widgets' });

export const UNIT_STATUS_WIDGET = 'unit_status';

const t = (en, fr, de, es) => ({ en, fr, de, es });

const UNIT_STATE_LABELS = {
  external_stop: t('External stop', 'Arrêt externe', 'Externer Stopp', 'Parada externa'),
  user_stopped: t('Stopped', 'Arrêtée', 'Gestoppt', 'Detenida'),
  starting: t('Starting', 'Démarrage', 'Startet', 'Arrancando'),
  normal: t('Running', 'En marche', 'Läuft', 'En marcha'),
  commissioning: t('Commissioning', 'Mise en service', 'Inbetriebnahme', 'Puesta en marcha'),
};

const FAN_MODE_LABELS = {
  away: t('Away', 'Absence', 'Abwesend', 'Ausente'),
  home: t('Home', 'Présence', 'Anwesend', 'En casa'),
  boost: t('Boost', 'Intensif', 'Intensiv', 'Intensivo'),
};

const UNKNOWN = t('Unknown', 'Inconnu', 'Unbekannt', 'Desconocido');

function statusRows(state) {
  const unitKey = UNIT_STATES[state?.unit_state];
  const modeKey = FAN_MODE_KEYS[state?.fan_mode];
  return [
    {
      label: t('Unit', 'Unité', 'Gerät', 'Unidad'),
      icon: 'wind',
      value: UNIT_STATE_LABELS[unitKey] ?? UNKNOWN,
      color: unitKey === 'normal' ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
    },
    {
      label: t('Fan mode', 'Mode de ventilation', 'Lüftungsmodus', 'Modo de ventilación'),
      icon: 'fan',
      value: FAN_MODE_LABELS[modeKey] ?? UNKNOWN,
      color: modeKey === 'boost' ? WIDGET_COLORS.WARNING : WIDGET_COLORS.INFO,
    },
  ];
}

const modeButton = (key) => ({
  type: 'button',
  label: FAN_MODE_LABELS[key],
  style: 'secondary',
  // One action key per button: the core refuses duplicates in a content.
  action: { key: `fan_mode_${key}` },
});

export const WIDGETS = {
  [UNIT_STATUS_WIDGET]: {
    async get(gladys) {
      logger.debug(`onWidgetGet <- ${UNIT_STATUS_WIDGET}`);
      return {
        // Safety net: index.js and every poll nudge the widget.
        ttl_seconds: 120,
        components: [
          {
            type: 'value',
            label: t('Supply air', 'Air soufflé', 'Zuluft', 'Aire de impulsión'),
            icon: 'thermometer',
            device_feature: featureExternalId(gladys, FEATURE.SUPPLY_AIR),
          },
          {
            type: 'value',
            label: 'CO2',
            icon: 'cloud',
            device_feature: featureExternalId(gladys, FEATURE.CO2),
          },
          { type: 'status', items: statusRows(getLastState()) },
          modeButton('away'),
          modeButton('home'),
          modeButton('boost'),
        ],
      };
    },

    // A tapped button: `params` were declared in the content above.
    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${UNIT_STATUS_WIDGET}.${actionKey}`);
      const mode = actionKey.startsWith('fan_mode_') ? actionKey.slice('fan_mode_'.length) : null;
      if (mode && FAN_MODE_LABELS[mode]) {
        await applyFanMode(config, mode);
        return FAN_MODE_LABELS[mode];
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (config change, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
