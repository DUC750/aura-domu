import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const speaker = 'media_player.kitchen_speaker', phone = 'media_player.mobile';
const card = (config = {}) => cardWith(makeHass({entities:[
  {id:speaker,name:'Kitchen speaker',state:'playing',attrs:{device_class:'speaker'}},
  {id:phone,name:'Alexa Mobile',state:'idle',attrs:{device_class:'speaker'}},
  {id:'sensor.temp',name:'Temperature',state:'21',attrs:{}},
]}),config);
const main = html => html.match(/<button class="entity-main"[^>]*>/)[0];

test('the name of a player in a room opens the same player window as on Media', () => {
  const c = card(), html = main(c.mediaTile({entity:speaker}));
  assert.match(html,/data-act="media-open"/);
  assert.match(html,/data-id="media_player\.kitchen_speaker"/);
  assert.match(html,/aria-haspopup="dialog"/);
  assert.equal(c.playerRow(speaker).id,speaker);
});

test('a player hidden on Media, popups: false and other entities keep the previous window', () => {
  const c = card();
  assert.match(main(c.mediaTile({entity:phone})),/data-act="details"/);
  assert.match(main(card({popups:false}).mediaTile({entity:speaker})),/data-act="details"/);
  const sensor = main(c.entityTile(c.row('sensor.temp')));
  assert.match(sensor,/data-act="details"/);
  assert.doesNotMatch(sensor,/aria-haspopup/);
});
