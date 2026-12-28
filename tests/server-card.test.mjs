import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// #445: Server card. Names and values are invented; the keys are the translation keys the integrations use
const pct = {unit_of_measurement: '%'}, gib = {unit_of_measurement: 'GiB', device_class: 'data_size'}, deg = {unit_of_measurement: '°C', device_class: 'temperature'};
const plain = v => JSON.parse(JSON.stringify(v));
const make = ({devices, entities, ui = {}, language = 'en'}) => {
  const h = makeHass({language, devices, entities});
  for (const d of devices) h.devices[d.id].via_device_id = d.via || null;
  for (const e of entities) if (h.entities[e.id]) h.entities[e.id].translation_key = e.key ?? null;
  const c = cardWith(h, {}), prefs = {entities: {}, rooms: {}, cameras: {}, energy: {}, ui};
  c.prefs = () => prefs;
  c.setPrefs = change => { change(prefs); c.model = null; };
  c.queue = () => {};
  return {c, h, prefs, one: () => c.serverList()[0]};
};
const proxmox = (platform = 'proxmoxve_custom', over = {}) => {
  const e = (id, device, key, state, attrs = {}) => ({id, device, platform, key, state: String(over[id] ?? state), attrs, category: 'diagnostic'});
  return {
    devices: [{id: 'n1', name: 'Node box', model: 'CPU'}, {id: 'g1', name: 'Files', model: 'QEMU', via: 'n1'}, {id: 'g2', name: 'DNS', model: 'LXC', via: 'n1'}, {id: 's1', name: 'Backups', model: 'Storage', via: 'n1'}],
    entities: [e('sensor.n_status', 'n1', 'node_status', 'online'), e('sensor.n_cpu', 'n1', 'cpu_used', 23.4, pct), e('sensor.n_ram', 'n1', 'memory_used_perc', 61, pct),
      e('sensor.n_used', 'n1', 'memory_used', 19.5, gib), e('sensor.n_total', 'n1', 'memory_total', 32, gib), e('sensor.n_disk', 'n1', 'disk_used_perc', 40, pct), e('sensor.n_temp', 'n1', null, 52, deg),
      e('sensor.n_boot', 'n1', 'uptime', new Date(Date.now() - 3 * 864e5 - 36e5).toISOString(), {device_class: 'timestamp'}), e('sensor.n_vms', 'n1', 'qemu_on', 1), e('sensor.n_lxc', 'n1', 'lxc_on', 0),
      e('sensor.s_disk', 's1', 'disk_used_perc', 92, pct),
      e('binary_sensor.g1_status', 'g1', 'status', 'on', {device_class: 'running'}), e('sensor.g1_cpu', 'g1', 'cpu_used', 5, pct), e('binary_sensor.g2_status', 'g2', 'status', 'off', {device_class: 'running'}), e('sensor.g2_cpu', 'g2', 'cpu_used', 0, pct)],
  };
};

test('Proxmox: one server with its storage and machines, under both domains of the HACS integration', () => {
  for (const platform of ['proxmoxve', 'proxmoxve_custom']) {
    const {c} = make(proxmox(platform)), list = c.serverList(), s = list[0];
    assert.equal(list.length, 1, 'virtual machines are not servers');
    assert.equal(s.name, 'Node box');
    assert.equal(s.cpu, 'sensor.n_cpu');
    assert.deepEqual([...s.disk], ['sensor.n_disk', 'sensor.s_disk']);
    assert.deepEqual([...s.temp], ['sensor.n_temp']);
    assert.deepEqual(plain(c.serverGuests(s).map(g => [g.name, g.up, g.cpu])), [['DNS', false, null], ['Files', true, 5]]);
    assert.equal(c.serverUptime(s), '3 days');
    assert.equal(c.serverRam(s).note, '19.5 of 32 GiB');
  }
});

test('the built-in Proxmox integration: node and machines by their own keys, running machines counted', () => {
  const e = (id, device, key, state, attrs = {}) => ({id, device, platform: 'proxmoxve', key, state: String(state), attrs});
  const {c, one} = make({devices: [{id: 'n', name: 'Node'}, {id: 'v', name: 'VM one', model: 'VM', via: 'n'}, {id: 'k', name: 'Box', model: 'Container', via: 'n'}, {id: 's', name: 'Storage (local)', model: 'Storage', via: 'n'}],
    entities: [e('sensor.cpu', 'n', 'node_cpu', 10, pct), e('sensor.ram', 'n', 'node_memory_percentage', 50, pct), e('sensor.boot', 'n', null, new Date(Date.now() - 36e5 * 2 - 1000).toISOString(), {device_class: 'uptime'}), e('binary_sensor.node', 'n', 'status', 'on'),
      e('sensor.vcpu', 'v', 'vm_cpu', 7, pct), e('binary_sensor.v', 'v', 'status', 'on'), e('binary_sensor.k', 'k', 'status', 'off'), e('sensor.store', 's', 'storage_used_percentage', 30, pct)]});
  assert.equal(c.serverList().length, 1);
  assert.equal(one().status, 'binary_sensor.node');
  assert.deepEqual([...one().disk], ['sensor.store']);
  assert.match(c.serverUptime(one()), /^2 h/);
  assert.equal(c.serverMachines(one()), 'Machines: 1 of 2');
});

test('System Monitor and Glances are found too; a sensor of another integration is not', () => {
  const {c} = make({devices: [{id: 'a', name: 'System Monitor'}, {id: 'b', name: 'nas'}, {id: 'c', name: 'Other'}], entities: [
    {id: 'sensor.a_cpu', device: 'a', platform: 'systemmonitor', key: 'processor_use', state: '12', attrs: pct}, {id: 'sensor.a_temp', device: 'a', platform: 'systemmonitor', key: 'processor_temperature', state: '48', attrs: deg},
    {id: 'sensor.b_cpu', device: 'b', platform: 'glances', key: 'cpu_usage', state: '5', attrs: pct}, {id: 'sensor.b_disk', device: 'b', platform: 'glances', key: 'disk_usage', state: '70', attrs: pct},
    {id: 'sensor.c_cpu', device: 'c', platform: 'demo', key: 'cpu_usage', state: '5', attrs: pct}]});
  assert.deepEqual(plain(c.serverList().map(s => s.name)), ['nas', 'System Monitor']);
  assert.equal(c.serverList()[1].temp[0], 'sensor.a_temp');
});

test('a missing reading is a dash, never zero or a guess', () => {
  const gone = Object.fromEntries(['sensor.n_cpu', 'sensor.n_ram', 'sensor.n_used', 'sensor.n_disk', 'sensor.s_disk', 'sensor.n_temp', 'sensor.n_boot', 'sensor.n_vms', 'sensor.n_lxc', 'sensor.n_status', 'binary_sensor.g1_status'].map(id => [id, 'unavailable']));
  const {c, one} = make(proxmox(undefined, gone)), html = c.serverHomeCard();
  assert.equal(c.serverUp(one().status), null);
  assert.match(html, /<span class="value">—<\/span>/);
  assert.equal(html.match(/<b>—<\/b>/g).length, 3);
  assert.doesNotMatch(html, />0%/);
  assert.equal(c.serverUptime(one()), '');
  assert.equal(c.serverMachines(one()), 'Machines: —');
  assert.match(c.serverDialog(), /No reading/);
});

test('a sensor that is not in percent does not become a percentage; memory is worked out only from used and total', () => {
  const {c, one, prefs} = make(proxmox(undefined, {'sensor.n_ram': 'unavailable', 'sensor.n_used': 16}));
  assert.equal(c.serverRam(one()).pct, 50);
  prefs.ui.servers = {'d:n1': {cpu: 'sensor.n_temp'}};
  assert.equal(c.serverPct(one().cpu), null);
});

test('the user corrects, hides and adds servers without YAML; unknown values are not saved', () => {
  const {c, one, prefs} = make(proxmox());
  c.serverPickOptions('server|d:n1|cpu').apply('sensor.g1_cpu');
  assert.equal(one().cpu, 'sensor.g1_cpu');
  c.serverPickOptions('server|d:n1|ram').apply('none');
  assert.equal(one().ram, '');
  c.serverPickOptions('server|d:n1|disk').save([]);
  assert.equal(one().disk.length, 0, 'an empty choice stays empty');
  c.serverRename('d:n1', '  Basement  ');
  assert.equal(one().name, 'Basement');
  c.serverAction('server-reset', {dataset: {val: 'd:n1'}});
  assert.equal(one().cpu, 'sensor.n_cpu');
  assert.equal(one().name, 'Basement', 'the name stays');
  c.serverAction('server-hide', {dataset: {val: 'd:n1'}});
  assert.equal(c.serverList().length, 0);
  assert.equal(c.serverList(true).length, 1);
  c.serverAction('server-add', {dataset: {}});
  assert.equal(c.serverList().length, 0, 'a new server without sensors is not on Home');
  c.serverPickOptions('server|own1|cpu').apply('sensor.n_cpu');
  assert.equal(one().key, 'own1');
  c.serverAction('server-del', {dataset: {val: 'own1'}});
  assert.equal(prefs.ui.servers.own1, undefined);
  assert.equal(c.serverPickOptions('server|own1|cpu'), null);
  assert.equal(c.serverPickOptions('server|d:n1|constructor'), null);
});

test('saved servers are checked', () => {
  const cleanServers = loadCard().run('cleanServers');
  assert.equal(cleanServers([]), undefined);
  assert.deepEqual(plain(cleanServers({'d:n1': {name: ' A ', cpu: 'bad', ram: 'none', disk: ['sensor.a', 'sensor.a', 5], evil: 1}, own1: {}, own99: {cpu: 'sensor.a'}})), {'d:n1': {name: 'A', ram: 'none', disk: ['sensor.a']}, own1: {}});
});

test('off by default, read-only, and a stopped server is named on Home', () => {
  const {c} = make(proxmox(undefined, {'sensor.n_status': 'offline'}));
  assert.equal(c.homeCards().find(x => x.key === 'server').on, false);
  const html = c.serverHomeCard() + c.serverDialog();
  assert.match(html, /Not running/);
  assert.doesNotMatch(html, /data-act="(?:toggle|scene|call)/);
  assert.equal(c.serverUptime(c.serverList()[0]), '');
});

test('names from Home Assistant are escaped', () => {
  const data = proxmox();
  data.devices[0].name = '<img src=x>'; data.devices[1].name = '<b>x</b>';
  const {c} = make(data);
  assert.doesNotMatch(c.serverHomeCard() + c.serverDialog() + c.serverTile(), /<img|<b>x/);
});

test('#445: voltages and probes that are not connected are no temperatures, the tile shows the processor', () => {
  const data = proxmox(), add = (id, name, state, unit = deg) => data.entities.push({id, device: 'n1', platform: 'proxmoxve_custom', key: null, state: String(state), attrs: {...unit, friendly_name: `Node box ${name}`}, category: 'diagnostic'});
  data.entities = data.entities.filter(e => e.id !== 'sensor.n_temp');
  add('sensor.a', 'Nct6776 +3.3V', 3.4); add('sensor.b', 'Nct6776 AVCC', 3.4); add('sensor.c', 'Nct6776 3VSB', 3.4); add('sensor.d', 'Nct6776 Vbat', 3.3); add('sensor.e', 'Nct6776 in4', 1.2);
  add('sensor.f', 'Nct6776 AUXTIN', -27); add('sensor.g', 'Nct6776 PCH_CPU_TEMP', 0); add('sensor.h', 'Nct6776 SYSTIN', 56); add('sensor.i', 'Температура CPU 2', 45); add('sensor.j', 'Температура процессора', 44);
  const {c, one, prefs} = make(data);
  assert.deepEqual([...one().temp], ['sensor.h', 'sensor.i', 'sensor.j']);
  assert.equal(c.serverMainTemp(one()).v, 45);
  assert.match(c.serverHomeCard(), /45\s?°C/);
  // the user's own choice is never filtered, and without a processor the highest reading stays
  prefs.ui.servers = {'d:n1': {temp: ['sensor.f', 'sensor.h']}}; c.model = null;
  assert.deepEqual([...one().temp], ['sensor.f', 'sensor.h']);
  assert.equal(c.serverMainTemp(one()).v, 56);
});
