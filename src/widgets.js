// -----------------------------------------------------------------------------
// Dashboard widget: declarative content (no HTML), rendered by Gladys. Declared
// in the manifest `widgets`, registered by index.js under the same key.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'widgets' });

export const THERMOSTATS_WIDGET = 'thermostats';
const ACTIONS = { REFRESH: 'refresh' };

const OFFLINE = { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' };
const NO_ACCOUNT = {
  en: 'Enter your Computherm account in the configuration.',
  fr: 'Renseignez votre compte Computherm dans la configuration.',
  de: 'Geben Sie Ihr Computherm-Konto in der Konfiguration ein.',
  es: 'Introduzca su cuenta Computherm en la configuración.',
};
const NO_THERMOSTAT = {
  en: 'No thermostat found on this account.',
  fr: 'Aucun thermostat trouvé sur ce compte.',
  de: 'Kein Thermostat in diesem Konto gefunden.',
  es: 'No se encontró ningún termostato en esta cuenta.',
};

const degrees = (value) => (value === undefined ? '–' : `${value.toFixed(1)} °C`);

export function thermostatItem(thermostat) {
  const offline = thermostat.online === false;
  return {
    label: thermostat.name,
    icon: thermostat.heating ? 'flame' : 'thermometer',
    value: offline ? OFFLINE : `${degrees(thermostat.temperature)} → ${degrees(thermostat.target)}`,
    color: offline
      ? WIDGET_COLORS.DANGER
      : thermostat.heating
        ? WIDGET_COLORS.WARNING
        : WIDGET_COLORS.NEUTRAL,
  };
}

export const WIDGETS = {
  [THERMOSTATS_WIDGET]: {
    async get(service) {
      logger.debug(`onWidgetGet <- ${THERMOSTATS_WIDGET}`);
      if (!service.isConfigured()) {
        return { ttl_seconds: 60, components: [{ type: 'text', text: NO_ACCOUNT }] };
      }
      const thermostats = await service.refresh().catch(() => service.list());
      return {
        ttl_seconds: 60,
        components: [
          thermostats.length > 0
            ? { type: 'status', items: thermostats.map(thermostatItem) }
            : { type: 'text', text: NO_THERMOSTAT },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },
    async action(service, { actionKey }) {
      if (actionKey === ACTIONS.REFRESH) {
        await service.refresh({ force: true });
        return { en: 'Updated', fr: 'Mis à jour', de: 'Aktualisiert', es: 'Actualizado' };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now (fire-and-forget). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
