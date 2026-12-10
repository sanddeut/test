const test = require('node:test');
const assert = require('node:assert/strict');
const { SCENARIO, BRANCHES } = require('../../final/js/script.js');
const { createEngine, screenOf, goToScreen, fareOf, backLabel } = require('../../final/js/engine.js');

const fresh = (mode) => createEngine(SCENARIO, { mode });
const step = (e) => SCENARIO.steps[e.getState().stepIndex];

test('starts on screen 1, START text → screen 2 in text mode', () => {
  const e = fresh();
  assert.equal(screenOf(e.getState()), 1);
  e.dispatch({ type: 'START', mode: 'text' });
  assert.equal(e.getState().mode, 'text');
  assert.equal(screenOf(e.getState()), 2);
});

test('origin step is wrong until fixed', () => {
  const e = fresh('voice');
  goToScreen(e, 4);
  assert.equal(e.getState().facts.origin, 'wrong');
  assert.equal(step(e).viz.type, 'place');
  assert.match(step(e).say, /용산역/);
  e.dispatch({ type: 'CHIP', action: 'fixOrigin' });
  assert.equal(screenOf(e.getState()), 5);
  e.dispatch({ type: 'NEXT' });
  assert.equal(e.getState().facts.origin, 'fixed');
});

test('coupon missed on 8 and applied by chip', () => {
  const e = fresh('voice');
  goToScreen(e, 8);
  assert.equal(e.getState().facts.coupon, false);
  assert.match(step(e).say, /쿠폰은 적용하지 않았어요/);
  assert.equal(fareOf(e.getState()), 18000);
  e.dispatch({ type: 'CHIP', action: 'applyCoupon' });
  assert.equal(e.getState().facts.coupon, true);
  assert.equal(fareOf(e.getState()), 16000);
});

test('every screen 1..16 reachable by goToScreen', () => {
  for (let n = 1; n <= 16; n++) {
    const e = fresh('voice');
    goToScreen(e, n);
    assert.equal(screenOf(e.getState()), n, `screen ${n}`);
  }
});

test('overlay pauses and resume restarts step', () => {
  const e = fresh('voice');
  goToScreen(e, 4);
  const { stepIndex, epoch } = e.getState();
  e.dispatch({ type: 'OPEN', overlay: 'stopped' });
  assert.equal(screenOf(e.getState()), 12);
  e.dispatch({ type: 'CLOSE' });
  assert.equal(screenOf(e.getState()), 4);
  assert.equal(e.getState().stepIndex, stepIndex);
  assert.ok(e.getState().epoch > epoch);
});

test('goToScreen branch then close returns to parent', () => {
  const e = fresh('voice');
  goToScreen(e, 12);
  e.dispatch({ type: 'CLOSE' });
  assert.equal(screenOf(e.getState()), 4);
  goToScreen(e, 13);
  e.dispatch({ type: 'BACK_CHOICE', choice: 'continue' });
  assert.equal(screenOf(e.getState()), 6);
});

test('back undo on 6 returns to destination step start', () => {
  const e = fresh('voice');
  goToScreen(e, 7);
  e.dispatch({ type: 'OPEN', overlay: 'back' });
  e.dispatch({ type: 'BACK_CHOICE', choice: 'undo' });
  assert.equal(screenOf(e.getState()), 6);
  assert.equal(e.getState().overlay, null);
});

test('back label follows current step', () => {
  const e = fresh('voice');
  goToScreen(e, 6);
  assert.equal(backLabel(e.getState()), '목적지 정하기');
  goToScreen(e, 8);
  assert.equal(backLabel(e.getState()), '금액 확인');
  goToScreen(e, 1);
  assert.equal(backLabel(e.getState()), null);
});

test('listening forces voice mode', () => {
  const e = fresh('text');
  goToScreen(e, 16);
  assert.equal(e.getState().mode, 'voice');
});

test('history records AI and user lines as flow advances', () => {
  const e = fresh('voice');
  goToScreen(e, 10);
  const h = e.getState().history;
  assert.ok(h.some((x) => x.who === 'user'));
  assert.ok(h.some((x) => x.who === 'ai' && /용산역/.test(x.text)));
});

test('branches table names existing parent steps', () => {
  for (const n of [12, 13, 14, 15, 16]) {
    assert.ok(SCENARIO.steps.some((s) => s.id === BRANCHES[n].parent), `branch ${n}`);
  }
});
