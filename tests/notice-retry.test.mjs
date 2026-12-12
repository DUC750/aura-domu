import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

for (const sync of [false,true]) test('HA notices retry after a '+(sync ? 'throw' : 'rejection')+' without a render loop', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let attempts = 0, closed = 0;
  const h = makeHass({});
  h.connection = {subscribeMessage(){
    if (++attempts === 1) {
      if (sync) throw Error('offline');
      return Promise.reject(Error('offline'));
    }
    return () => closed++;
  }};
  const c = cardWith(h);
  c.queue = () => c.subscribeNotices();
  c.subscribeNotices();
  await new Promise(resolve=>setImmediate(resolve));
  c.subscribeNotices();
  assert.equal(attempts,1);
  t.mock.timers.tick(31000);
  assert.equal(attempts,2);
  c.subscribeNotices();
  c.unsubscribeNotices();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(attempts,2);
  assert.equal(closed,1);
});

test('a late rejection cannot reset the next connection or restart after teardown', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let reject, retries = 0;
  const h = makeHass({});
  h.connection = {subscribeMessage:()=>new Promise((_,fail)=>{reject=fail;})};
  const c = cardWith(h);
  c.queue = () => retries++;
  c.subscribeNotices();
  h.connection = {subscribeMessage:()=>()=>{}};
  c.subscribeNotices();
  reject(Error('old'));
  await new Promise(resolve=>setImmediate(resolve));
  t.mock.timers.tick(31000);
  assert.equal(c.ntConn,h.connection);
  h.connection = {subscribeMessage:()=>Promise.reject(Error('offline'))};
  c.subscribeNotices();
  await new Promise(resolve=>setImmediate(resolve));
  c.unsubscribeNotices();
  t.mock.timers.tick(31000);
  assert.equal(retries,0);
});

test('permission failures wait for a new session instead of retrying on a timer', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  for (const error of [{code:'unauthorized'},{error:{code:'forbidden'}},{status:403}]) {
    const h = makeHass({});
    let attempts = 0;
    h.connection = {subscribeMessage(){
      attempts++;
      return attempts === 1 ? Promise.reject(error) : Promise.resolve(()=>{});
    }};
    const c = cardWith(h);
    c.queue = () => c.subscribeNotices();
    c.subscribeNotices();
    await new Promise(resolve=>setImmediate(resolve));
    t.mock.timers.tick(300000);
    c.subscribeNotices();
    assert.equal(attempts,1);
    h.user = {id:'another-user'};
    c.subscribeNotices();
    assert.equal(attempts,2);
    c.unsubscribeNotices();
  }
});
