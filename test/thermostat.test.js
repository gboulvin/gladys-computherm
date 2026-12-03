import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createClient, normalizeThermostat } from '../src/computherm.js';
import { normalizeConfig } from '../src/config.js';
import { createService } from '../src/devices/index.js';
import { buildDevice } from '../src/devices/thermostat.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS, thermostatItem } from '../src/widgets.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

// A fake Computherm cloud: records the calls, answers from `state`.
function fakeCloud() {
  const cloud = {
    calls: [],
    heating: false,
    online: true,
    fetchImpl: async (url, init) => {
      const { pathname } = new URL(url);
      cloud.calls.push({ method: init.method, pathname, body: init.body && JSON.parse(init.body) });
      const json = (body, status = 200) =>
        new Response(JSON.stringify(body), {
          status,
          headers: { 'content-type': 'application/json' },
        });
      if (pathname === '/api/auth/login') {
        const { password } = JSON.parse(init.body);
        return password === 'good' ? json({ token: 'tok' }) : json({}, 401);
      }
      if (init.headers.Authorization !== 'Bearer tok') return json({}, 401);
      if (pathname === '/api/devices') {
        return json([
          {
            id: 7,
            serial_number: 'SN1',
            name: 'Living room',
            online: cloud.online,
            relays: [
              { mode: 'schedule', manual_set_point: 21, relay_state: cloud.heating ? 'ON' : 'OFF' },
            ],
          },
        ]);
      }
      if (pathname === '/api/devices/7/sensors')
        return json([{ type: 'TEMPERATURE', reading: 19.5 }]);
      if (pathname === '/api/devices/7/cmd') return json({});
      return json({}, 404);
    },
  };
  return cloud;
}

async function setup(password = 'good') {
  const cloud = fakeCloud();
  const gladys = createFakeGladys();
  const service = createService(gladys, { fetchImpl: cloud.fetchImpl });
  service.configure(normalizeConfig({ email: 'a@b.c', password }));
  return { cloud, gladys, service };
}

test('normalizeThermostat reads the known fields and leaves the unknown ones undefined', () => {
  const t = normalizeThermostat({ id: 1, serial_number: 'X' }, []);
  assert.equal(t.serial, 'X');
  assert.equal(t.temperature, undefined);
  assert.equal(t.heating, undefined);
  assert.equal(t.name, 'Computherm X');
});

test('the client logs in once, retries a 401 and surfaces bad credentials', async () => {
  const cloud = fakeCloud();
  const client = createClient({ email: 'a', password: 'good', fetchImpl: cloud.fetchImpl });
  await client.listThermostats();
  assert.equal(cloud.calls.filter((c) => c.pathname === '/api/auth/login').length, 1);
  const bad = createClient({ email: 'a', password: 'bad', fetchImpl: cloud.fetchImpl });
  await assert.rejects(bad.listThermostats(), /HTTP 401/);
});

test('buildDevice declares the mandatory feature fields and a serial-based id', () => {
  const gladys = createFakeGladys();
  const device = buildDevice(gladys, { serial: 'SN1', name: 'Living room' });
  assert.equal(device.external_id, gladys.externalIds('thermostat', 'SN1').device);
  for (const f of device.features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(f[key], undefined, `${f.name}.${key}`);
    }
  }
});

test('discovery publishes the thermostats and their states', async () => {
  const { gladys, service } = await setup();
  const devices = await service.discover();
  assert.equal(devices.length, 1);
  const states = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id, s.state]),
  );
  assert.equal(Object.values(states).length, 3);
  assert.ok(Object.values(states).includes(19.5));
  assert.ok(Object.values(states).includes(21));
});

test('heating_changed fires on a change only, went_offline when the device drops', async () => {
  const { cloud, gladys, service } = await setup();
  await service.refresh({ force: true });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read is not a change');
  cloud.heating = true;
  await service.refresh({ force: true });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    ['heating_changed'],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.state, 'on');
  cloud.online = false;
  await service.refresh({ force: true });
  assert.equal(gladys.fake.sceneEvents.at(-1).key, 'went_offline');
  for (const event of gladys.fake.sceneEvents) {
    assert.ok(manifest.scene_triggers.some((t) => t.key === event.key));
  }
});

test('refreshes are throttled unless forced', async () => {
  const { cloud, service } = await setup();
  await service.refresh();
  await service.refresh();
  assert.equal(cloud.calls.filter((c) => c.pathname === '/api/devices').length, 1);
  await service.refresh({ force: true });
  assert.equal(cloud.calls.filter((c) => c.pathname === '/api/devices').length, 2);
});

test('the scene actions command the cloud and return their outputs', async () => {
  const { cloud, gladys, service } = await setup();
  await service.refresh({ force: true });
  const device = gladys.externalIds('thermostat', 'SN1').device;
  assert.deepEqual(
    await SCENE_ACTIONS.set_target_temperature(service, { fields: { device, temperature: 22.04 } }),
    { target: 22 },
  );
  assert.deepEqual(cloud.calls.at(-1).body, { relay: 1, mode: 'MANUAL', manual_set_point: 22 });
  assert.deepEqual(await SCENE_ACTIONS.set_mode(service, { fields: { device, mode: 'OFF' } }), {
    mode: 'OFF',
  });
  assert.deepEqual(cloud.calls.at(-1).body, { relay: 1, mode: 'OFF' });
  assert.deepEqual(await SCENE_ACTIONS.refresh_thermostats(service), { count: 1 });
  await assert.rejects(
    SCENE_ACTIONS.set_mode(service, { fields: { device: 'nope', mode: 'OFF' } }),
  );
  await assert.rejects(SCENE_ACTIONS.set_mode(service, { fields: { device, mode: 'FAN' } }));
});

test('the widget asks for the account, then lists the thermostats', async () => {
  const gladys = createFakeGladys();
  const empty = createService(gladys);
  empty.configure(normalizeConfig());
  assert.equal((await WIDGETS.thermostats.get(empty)).components[0].type, 'text');

  const { service } = await setup();
  const content = await WIDGETS.thermostats.get(service);
  assert.equal(content.components[0].type, 'status');
  assert.equal(content.components[0].items[0].label, 'Living room');
  assert.match(content.components[0].items[0].value, /19\.5 °C → 21\.0 °C/);
  assert.ok((await WIDGETS.thermostats.action(service, { actionKey: 'refresh' })).en);
  await assert.rejects(WIDGETS.thermostats.action(service, { actionKey: 'x' }));
});

test('an offline thermostat reads as offline in the widget', () => {
  assert.equal(thermostatItem({ name: 'T', online: false }).color, 'danger');
});

test('a bad account fails the test action, a missing one is refused', async () => {
  const { service } = await setup('bad');
  await assert.rejects(service.test());
  const gladys = createFakeGladys();
  const none = createService(gladys);
  none.configure(normalizeConfig());
  assert.deepEqual(await none.discover(), []);
});
