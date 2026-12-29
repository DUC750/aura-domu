// `status` and `switches` of a blind in `rooms`: on the tile and in the popup
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const home = (cover, device_class = 'blind') => cardWith(makeHass({
  areas:[{id:'living', name:'Living room'}],
  entities:[
    {id:'cover.venetian', name:'Venetian', state:'open', area:'living', platform:'mqtt', attrs:{device_class, supported_features:15, current_position:40}},
    {id:'sensor.shade_status', name:'Shade status', state:'Paused', area:'living', platform:'mqtt'},
    {id:'switch.shade_auto', name:'Auto', state:'on', area:'living', platform:'mqtt'},
    {id:'button.shade_resume', name:'Resume', state:'unknown', area:'living', platform:'mqtt'},
    {id:'lock.front', name:'Front door', state:'locked', area:'living', platform:'mqtt'},
  ],
}), {rooms:[{id:'living', name:'Living room', covers:[{entity:'cover.venetian', ...cover}]}]});
const extras = {status:'sensor.shade_status', switches:[{entity:'switch.shade_auto', name:'Automatic'}, {entity:'button.shade_resume', name:'Resume now'}, {entity:'lock.front', name:'Lock'}]};
const tile = card => card.blindTile({entity:'cover.venetian'});
const controls = card => card.deviceParts(card.row('cover.venetian')).controls;

test('the status is on the tile and in the popup, the switches only in the popup', () => {
  const card = home(extras);
  assert.match(tile(card), /<small class="blind-note">Paused<\/small>/);
  assert.doesNotMatch(tile(card), /switch\.shade_auto/);
  assert.match(controls(card), /<small class="blind-note">Paused<\/small>/);
  assert.match(controls(card), /data-act="toggle" data-id="switch\.shade_auto" aria-pressed="true"[^>]*>.*Automatic<\/button>/);
  assert.match(controls(card), /data-act="press" data-id="button\.shade_resume"/);
});

test('other domains are not offered, a lock never', () => {
  assert.doesNotMatch(controls(home(extras)), /lock\.front/);
});

test('without status and switches nothing changes', () => {
  assert.doesNotMatch(tile(home({})) + controls(home({})), /blind-note|blind-extras/);
});

test('a gate gets neither', () => {
  assert.doesNotMatch(controls(home(extras, 'gate')), /blind-note|blind-extras/);
});

test('the tile in the room shows the status too', () => {
  const room = card => card.coverTile({entity:'cover.venetian'});
  assert.match(room(home(extras)), /<span class="entity-state">[^<]* · Paused<\/span>/);
  assert.doesNotMatch(room(home({})), / · Paused/);
  for (const other of ['gate', 'door', 'garage', 'awning', 'window']) assert.doesNotMatch(room(home(extras, other)), / · Paused/, other);
});

// the round menu of the room
const ringHome = (cover, tilt = 0, more = []) => {
  const card = cardWith(makeHass({
    areas:[{id:'living', name:'Living room'}],
    entities:[
      {id:'cover.venetian', name:'Venetian', state:'closed', area:'living', platform:'mqtt', attrs:{device_class:'blind', supported_features:255, current_position:0, current_tilt_position:tilt}},
      {id:'cover.roller', name:'Roller', state:'open', area:'living', platform:'mqtt', attrs:{device_class:'shutter', supported_features:15, current_position:100}},
      {id:'sensor.shade_status', name:'Shade status', state:'Paused', area:'living', platform:'mqtt'},
      {id:'switch.shade_auto', name:'Auto', state:'on', area:'living', platform:'mqtt'},
      {id:'button.shade_resume', name:'Resume', state:'unknown', area:'living', platform:'mqtt'},
    ],
  }), {room_menu:true, rooms:[{id:'living', name:'Living room', covers:[...(cover ? [{entity:'cover.venetian', ...cover}] : []), ...more]}]});
  card.sent = [];
  card.call = (key, domain, service, data) => { card.sent.push([service, data]); };
  card.toggle = id => { card.sent.push(['toggle', id]); };
  return card;
};
const ring = card => card.ringOptions('blinds', card.ringRoom('living'));
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
const keys = card => ring(card).map(o => o.key);

test('the round menu has the slats and the automatic, six at most', () => {
  const card = ringHome(extras);
  same(keys(card), ['open', 'half', 'slats', 'close', 'switch.shade_auto', 'stop']);
  const auto = ring(card)[4];
  assert.equal(auto.state, card.stateText(card.row('switch.shade_auto')));
  assert.notEqual(auto.cap, 'Paused');
  assert.doesNotMatch(card.ringState('blinds', card.ringRoom('living')).text, /Paused/);
  assert.equal(auto.on, true);
  auto.run();
  same(card.sent, [['toggle', 'switch.shade_auto']]);
});

test('the slats button opens to 100, or to 50 for slats that close both ways, and closes to 0', () => {
  for (const [cover, tilt, on, sent] of [[{}, 0, false, 100], [{}, 100, true, 0], [{tilt_range:180}, 0, false, 50], [{tilt_range:180}, 100, false, 50], [{tilt_range:180}, 50, true, 0]]) {
    const card = ringHome(cover, tilt), slats = ring(card).find(o => o.key === 'slats');
    assert.equal(slats.on, on, JSON.stringify([cover, tilt]));
    slats.run();
    same(card.sent, [['set_cover_tilt_position', {entity_id:['cover.venetian'], tilt_position:sent}]]);
  }
});

test('a roller shutter keeps its four buttons', () => {
  same(keys(ringHome(null, 0, [{entity:'cover.roller'}])), ['open', 'half', 'close', 'stop']);
});

test('a roller shutter can have the automatic as well', () => {
  same(keys(ringHome(null, 0, [{entity:'cover.roller', ...extras}])), ['open', 'half', 'close', 'switch.shade_auto', 'stop']);
});

test('two blinds with their own automatic: the menu offers none', () => {
  assert.ok(!keys(ringHome(extras, 0, [{entity:'cover.roller', switches:[{entity:'switch.shade_auto'}]}])).includes('switch.shade_auto'));
});

// the same without YAML: Customise → the blind
const options = (card, kind) => card.pickOptions(kind, 'cover.venetian');
const own = card => card.prefs().entities['cover.venetian'];

test('status and buttons can be chosen in the device window', () => {
  const card = home({});
  options(card, 'coverstatus').apply('sensor.shade_status');
  options(card, 'coverswitches').save(['switch.shade_auto', 'button.shade_resume']);
  same(own(card), {cover_status:'sensor.shade_status', cover_switches:['switch.shade_auto', 'button.shade_resume']});
  assert.match(tile(card), /<small class="blind-note">Paused<\/small>/);
  assert.match(controls(card), /data-act="toggle" data-id="switch\.shade_auto"/);
  assert.match(controls(card), /data-act="press" data-id="button\.shade_resume"/);
  assert.match(card.coverExtraPick(card.row('cover.venetian'), 'coverstatus'), /aria-label="Dodatkowy stan: Shade status"><span>Shade status<\/span>/);
  assert.match(card.coverExtraPick(card.row('cover.venetian'), 'coverswitches'), /<span>Auto, Resume<\/span>/);
  options(card, 'coverstatus').apply('');
  options(card, 'coverswitches').save([]);
  assert.equal(own(card), undefined);
  assert.doesNotMatch(tile(card) + controls(card), /blind-note|blind-extras/);
});

test('the lists offer only what the blind can use', () => {
  const card = home({}), ids = kind => options(card, kind).options.map(([id]) => id);
  assert.ok(ids('coverstatus').includes('sensor.shade_status') && !ids('coverstatus').includes('lock.front'));
  same(ids('coverswitches').sort(), ['button.shade_resume', 'switch.shade_auto']);
  assert.equal(card.pickOptions('coverswitches', 'lock.front'), null);
});

test('the choice goes before `rooms`, keeps its names, and can hide its switches', () => {
  const card = home({status:'sensor.shade_status', switches:[{entity:'switch.shade_auto', name:'Automatic'}, {entity:'button.shade_resume', name:'Resume now'}]});
  same(options(card, 'coverswitches').selected, ['switch.shade_auto', 'button.shade_resume']);
  options(card, 'coverswitches').save(['switch.shade_auto']);
  assert.match(controls(card), /Automatic<\/button>/);
  assert.doesNotMatch(controls(card), /button\.shade_resume/);
  options(card, 'coverswitches').save([]);
  same(own(card), {cover_switches:[]});
  assert.doesNotMatch(controls(card), /data-id="(?:switch|button)\.shade/);
  options(card, 'coverswitches').save(['switch.shade_auto', 'button.shade_resume']);
  assert.equal(own(card), undefined);
});

test('the choice reaches the round menu', () => {
  const card = ringHome({});
  options(card, 'coverstatus').apply('sensor.shade_status');
  options(card, 'coverswitches').save(['button.shade_resume', 'switch.shade_auto']);
  same(keys(card), ['open', 'half', 'slats', 'close', 'switch.shade_auto', 'stop']);
  assert.doesNotMatch(card.ringState('blinds', card.ringRoom('living')).text, /Paused/);
});

test('a stored choice of another kind of entity is dropped', () => {
  const card = home({});
  card.setPrefs(p => { p.entities['cover.venetian'] = {cover_status:'lock.front', cover_switches:['lock.front']}; });
  assert.equal(own(card), undefined);
});

test('a switch taken out and put back is where it was', () => {
  const card = home({switches:['switch.shade_auto', 'button.shade_resume']});
  options(card, 'coverswitches').save(['button.shade_resume']);
  options(card, 'coverswitches').save(['button.shade_resume', 'switch.shade_auto']);
  assert.equal(own(card), undefined);
});

test('a new state changes the text in the open round menu without building it again', () => {
  const card = ringHome(extras);
  let builds = 0, html = '', items = [];
  const part = () => ({textContent:'', innerHTML:'', dataset:{}, setAttribute(){}});
  const hub = {...part(), querySelector:part};
  const dlg = {open:true, setAttribute(){}, querySelector:() => hub, querySelectorAll:() => items,
    get innerHTML() { return html; },
    set innerHTML(v) {
      builds++; html = v;
      items = [...v.matchAll(/<span class="ring-cap">([^<]*)<\/span>(?:<small class="ring-state">([^<]*))?/g)].map(m => {
        const cap = {...part(), textContent:m[1]}, state = m[2] ? {...part(), textContent:m[2]} : null, face = part();
        return {dataset:{}, setAttribute(){}, querySelector:s => s === '.ring-cap' ? cap : s === '.ring-state' ? state : face};
      });
    }};
  card.$ = s => s === '.ring-dialog' ? dlg : null;
  card.placeRing = () => {};
  card.roomMenu = () => true;
  card.ring = {kind:'blinds', id:'living', page:card.ui.page, ready:true};
  card.ringSig = null;
  card.renderRing();
  const shown = () => items[4].querySelector('.ring-state').textContent;
  assert.equal(shown(), card.ringOptions('blinds', card.ringRoom('living'))[4].state);
  const options = card.ringOptions('blinds', card.ringRoom('living'));
  card.ringOptions = () => options.map((o, i) => i === 4 ? {...o, state:'Changed'} : o);
  card.renderRing();
  assert.equal(shown(), 'Changed');
  assert.equal(builds, 1);
  card.ringOptions = () => options.slice(0, 5);
  card.renderRing();
  assert.equal(builds, 2);
});

test('the switches of the blind are at the top of the list with their names, also one taken out', () => {
  const card = home({switches:[{entity:'switch.shade_auto', name:'Automatic'}, 'button.shade_resume']});
  options(card, 'coverswitches').save(['button.shade_resume']);
  const list = options(card, 'coverswitches').options;
  assert.equal(list[0][0], 'switch.shade_auto');
  assert.match(list[0][1], /^Automatic · /);
});

test('a button asks for a second tap only when `confirm_toggles` covers it', () => {
  const card = home(extras), resume = () => controls(card).match(/<button[^>]*button\.shade_resume[^>]*>.*?<\/button>/)[0];
  assert.doesNotMatch(resume(), /data-confirm/);
  card.config.confirm_toggles = ['button.shade_resume'];
  assert.match(resume(), /data-confirm="1"[^>]*>.*Resume now/); assert.doesNotMatch(resume(), /data-armed/);
  card.lockArm = 'confirm:button.shade_resume';
  assert.match(resume(), /class="mini arm"[^>]*data-armed="1"[^>]*>.*Stuknij ponownie/);
});
