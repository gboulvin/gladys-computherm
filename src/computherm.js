// -----------------------------------------------------------------------------
// Client of the Computherm B Series cloud (https://api.computhermbseries.com),
// the REST API behind the Computherm mobile app. Only REST is used: no
// dependency beyond the SDK, so no Socket.IO live stream.
//
// `fetch` is injected so the tests never touch the network.
// -----------------------------------------------------------------------------

export const API_BASE_URL = 'https://api.computhermbseries.com';
const REQUEST_TIMEOUT_MS = 10_000;

// Modes accepted by POST /api/devices/{id}/cmd (DevicesCommandsBody.mode).
export const MODES = ['OFF', 'MANUAL', 'SCHEDULE'];

export class ComputhermError extends Error {
  constructor(message, { status } = {}) {
    super(message);
    this.name = 'ComputhermError';
    this.status = status;
  }
}

const finite = (value) => {
  const number = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
  return Number.isFinite(number) ? number : undefined;
};

/**
 * Normalize one device of GET /api/devices, plus its sensors (GET
 * /api/devices/{id}/sensors). The payloads are only partly documented, so
 * every field is read defensively: an unknown value stays `undefined` and
 * nothing is published for it.
 */
export function normalizeThermostat(device, sensors = []) {
  const relay = Array.isArray(device.relays)
    ? device.relays[0]
    : Object.values(device.relays ?? {})[0];
  const temperatureSensor = (Array.isArray(sensors) ? sensors : []).find(
    (sensor) => String(sensor.type ?? 'TEMPERATURE').toUpperCase() === 'TEMPERATURE',
  );
  const mode = String(relay?.mode ?? device.mode ?? '').toUpperCase();
  const relayState = relay?.relay_state ?? device.relay_state;
  return {
    serial: String(device.serial_number),
    id: device.id,
    name: device.name || device.base_info?.name || `Computherm ${device.serial_number}`,
    online:
      device.online ?? (device.access_status ? device.access_status !== 'OFFLINE' : undefined),
    temperature: finite(
      temperatureSensor?.reading ?? temperatureSensor?.value ?? device.temperature,
    ),
    target: finite(relay?.manual_set_point ?? device.target_temperature),
    mode: MODES.includes(mode) ? mode : undefined,
    heating: relayState === undefined ? undefined : [true, 1, 'ON', 'on'].includes(relayState),
  };
}

export function createClient({ email, password, fetchImpl = fetch, baseUrl = API_BASE_URL }) {
  let token;

  async function request(method, path, { body, auth = true } = {}, retried = false) {
    if (auth && !token) {
      await login();
    }
    let response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new ComputhermError(`Computherm cloud unreachable: ${err.message}`);
    }
    if (response.status === 401 && auth && !retried) {
      // Expired token: log in again once.
      token = undefined;
      return request(method, path, { body, auth }, true);
    }
    if (!response.ok) {
      throw new ComputhermError(`Computherm cloud answered HTTP ${response.status}`, {
        status: response.status,
      });
    }
    const text = await response.text();
    return text ? JSON.parse(text) : undefined;
  }

  async function login() {
    if (!email || !password) {
      throw new ComputhermError('Computherm account not configured');
    }
    const result = await request('POST', '/api/auth/login', {
      body: { email, password },
      auth: false,
    });
    token = result?.token ?? result?.access_token;
    if (!token) {
      throw new ComputhermError('Computherm login returned no token');
    }
  }

  return {
    login,
    /** Every thermostat of the account, with its latest known values. */
    async listThermostats() {
      const devices = (await request('GET', '/api/devices')) ?? [];
      return Promise.all(
        devices
          .filter((device) => device.serial_number)
          .map(async (device) => {
            // A failing sensors call must not hide the device itself.
            const sensors = await request('GET', `/api/devices/${device.id}/sensors`).catch(
              () => [],
            );
            return normalizeThermostat(device, sensors);
          }),
      );
    },
    /** POST /api/devices/{id}/cmd with a DevicesCommandsBody. */
    sendCommand(deviceId, command) {
      return request('POST', `/api/devices/${deviceId}/cmd`, { body: { relay: 1, ...command } });
    },
  };
}
