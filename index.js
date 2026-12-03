// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The cloud
// and device logic lives in src/. Handlers are registered BEFORE connect().
// The Gladys supervisor provides GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN
// and GLADYS_INTEGRATION_SELECTOR; the SDK reads them itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createService } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService(gladys);
service.configure(normalizeConfig());

const message = (en, fr, de, es) => ({ en, fr, de, es });

// Discovery: the thermostats of the account.
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(await service.discover());
});

// Command: the user changes the target temperature.
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id}`);
  const serial = service.serialOf(device);
  if (!serial || !feature.external_id.endsWith(':target-temperature')) {
    throw new Error(`No command handler for ${feature.external_id}`);
  }
  const target = await service.setTarget(serial, value);
  // has_feedback: confirm the value the cloud accepted.
  await gladys.publishState(feature.external_id, target);
});

// Polling: Gladys polls the devices once a minute; the service throttles the
// cloud calls (one round-trip for the whole account).
gladys.onPoll(async () => {
  await service.refresh();
});

// Manifest action: the "Test the account" button of the Configuration screen.
gladys.onAction('test_account', async () => {
  try {
    const count = await service.test();
    return message(
      `Connected: ${count} thermostat(s) found.`,
      `Connecté : ${count} thermostat(s) trouvé(s).`,
      `Verbunden: ${count} Thermostat(e) gefunden.`,
      `Conectado: ${count} termostato(s) encontrado(s).`,
    );
  } catch (err) {
    logger.warn(`test_account failed: ${err.message}`);
    return message(
      'Connection failed: check the e-mail and the password.',
      'Connexion impossible : vérifiez l’e-mail et le mot de passe.',
      'Verbindung fehlgeschlagen: E-Mail und Passwort prüfen.',
      'Conexión fallida: compruebe el correo y la contraseña.',
    );
  }
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(service, { fields }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, () => widget.get(service));
  gladys.onWidgetAction(widgetKey, (actionKey, params) =>
    widget.action(service, { actionKey, params }),
  );
}

async function connectAccount() {
  if (!service.isConfigured()) {
    await gladys.setConnectionStatus(
      false,
      message(
        'Enter your Computherm account.',
        'Renseignez votre compte Computherm.',
        'Geben Sie Ihr Computherm-Konto ein.',
        'Introduzca su cuenta Computherm.',
      ),
    );
    return;
  }
  try {
    await gladys.publishDiscoveredDevices(await service.discover());
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error(`Computherm cloud connection failed: ${err.message}`);
    await gladys
      .setConnectionStatus(
        false,
        message(
          'Cannot reach the Computherm cloud, check the account.',
          'Cloud Computherm injoignable, vérifiez le compte.',
          'Computherm-Cloud nicht erreichbar, Konto prüfen.',
          'No se puede acceder a la nube Computherm, compruebe la cuenta.',
        ),
      )
      .catch(() => {});
  }
  refreshWidgets(gladys);
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  service.configure(normalizeConfig(newConfig));
  await connectAccount();
});

gladys.on('connected', async () => {
  try {
    service.configure(normalizeConfig(await gladys.getConfig()));
    await connectAccount();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Computherm integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
