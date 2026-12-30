import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('volume input survives a title change and seek is cancelled on a new track', () => {
  const id = 'media_player.radio';
  const c = cardWith(makeHass({entities:[{id,state:'paused',attrs:{
    media_title:'First',media_position:3,media_duration:80,volume_level:.4,supported_features:16447
  }}]}));
  c.ui.page = 'media';
  const row = c.row(id);
  c.playerRow = () => row;
  const dlg = {toggleAttribute(){},querySelector(){return null;}};
  const p = c.player = {id,dlg};
  c.renderPlayer();
  const input = p.adjusting = {dataset:{cmd:'volume_set'}};
  row.attrs.media_title = 'Second';
  c.renderPlayer();
  assert.equal(p.adjusting,input);
  p.adjusting = null;
  c.renderPlayer();
  assert.match(dlg.innerHTML,/Second/);
  p.adjusting = {dataset:{cmd:'media_seek'}};
  row.attrs.media_content_id = 'new-id';
  c.renderPlayer();
  assert.equal(p.adjusting,null);
  p.adjusting = {dataset:{cmd:'volume_set'}};
  row.attrs.supported_features = 4;
  c.renderPlayer();
  assert.equal(p.adjusting,null);
  assert.ok(c.playerActions(row).volume_set);
  assert.doesNotMatch(dlg.innerHTML,/data-cmd="volume_mute"/);
  p.adjusting = {dataset:{cmd:'volume_set'}};
  row.attrs.supported_features = 0;
  c.renderPlayer();
  assert.equal(p.adjusting,null);
});

test('active ranges stop accepting commands when access or capabilities change', async () => {
  const id = 'media_player.radio';
  for (const cmd of ['volume_set','media_seek']) {
    for (const reason of ['offline','unavailable','readonly','features']) {
      const h = makeHass({entities:[{id,state:'paused',attrs:{
        media_position:3,media_duration:80,volume_level:.4,supported_features:6
      }}]});
      const c = cardWith(h), row = c.row(id);
      c.playerRow = () => row;
      const dlg = {toggleAttribute(){},querySelector(){return null;}};
      const p = c.player = {id,dlg};
      c.renderPlayer();
      p.adjusting = {dataset:{cmd}};
      if (reason === 'offline') h.connected = false;
      if (reason === 'unavailable') row.state = 'unavailable';
      if (reason === 'readonly') c.readOnly = () => true;
      if (reason === 'features') row.attrs.supported_features = cmd === 'volume_set' ? 2 : 4;
      c.call = () => assert.fail('obsolete command sent');
      c.renderPlayer();
      assert.equal(p.adjusting,null,reason);
      assert.equal(c.playerActions(row)[cmd],undefined);
      await c.playerCommand(id,cmd,20);
    }
  }
});

test('the chosen cover size also applies to the player: hidden removes the picture, its frame and the backdrop', () => {
  const id = 'media_player.radio';
  const h = makeHass({entities:[{id,state:'playing',attrs:{media_title:'Song',media_artist:'Band',entity_picture:'/api/media_player_proxy/x',supported_features:1}}]});
  const c = cardWith(h), row = c.row(id);
  c.playerRow = () => row;
  const show = size => {
    c.libraryCovers = () => size;
    const dlg = {toggleAttribute(){},querySelector(){return null;}};
    c.player = {id,dlg};
    c.renderPlayer();
    return dlg.innerHTML;
  };
  for (const size of ['small','medium','large']) {
    const html = show(size);
    assert.ok(html.includes(`<div class="mp-panel" data-cover="${size}"><div class="mp-art">`));
    assert.match(html,/mp-backart/);
  }
  const hidden = show('hidden');
  assert.match(hidden,/data-cover="hidden"/);
  assert.doesNotMatch(hidden,/class="mp-art"|mp-backart|media_player_proxy/);
  assert.match(hidden,/Song/);
});
