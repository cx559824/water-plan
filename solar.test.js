// Run with: node solar.test.js
const assert = require('node:assert');
const { POWER, POWER_CASES, LOADS, ASSUME, sizeSystem } = require('./solar.js');

// Every combination, checked against the rules in plain form.
for (const sun of ['day', 'night']) for (const batt of ['empty', 'low', 'half', 'full']) for (const grid of ['on', 'off'])
for (const bypass of [false, true]) for (const was of [false, true]) {
  const s = { sun, batt, grid, bypass, onBatt: was }, r = POWER.pick(s), at = JSON.stringify({ sun, batt, grid, bypass, was });
  const on = grid === 'on', day = sun === 'day', onBatt = batt === 'full' || (was && batt !== 'empty');
  assert.equal(s.onBatt, onBatt, at);
  const want = bypass ? (on ? 'grid' : 'none') : onBatt ? (day ? 'sun' : 'batt') : on ? 'grid' : day ? 'sun' : batt !== 'empty' ? 'batt' : 'none';
  assert.equal(r.src, want, at);
  assert.equal(r.main === 'none', !on, 'main panel is dark exactly in a power cut ' + at);
  assert.ok(!r.exporting || (on && !bypass), 'never feeds the street in a power cut or bypass ' + at);
  assert.ok(r.src !== 'none' || r.todo, 'dark house must say what to do ' + at);
  assert.ok(!(bypass && r.charging), at);
}
// The named cases, and that none of them relies on a battery memory the state cannot have.
const src = POWER_CASES.map(([, s]) => { const c = { ...s }, r = POWER.pick(c); assert.deepEqual(c, s); return r.src; });
assert.deepEqual(src, ['sun', 'sun', 'batt', 'grid', 'grid', 'sun', 'batt', 'sun', 'none', 'grid', 'none']);

// The 3D plan draws this many panels and battery modules: change buildSolar() in index.html if this changes.
const z = sizeSystem(LOADS, ASSUME);
assert.deepEqual([z.panels, z.modules, z.invKw], [8, 2, 5]);
assert.ok(z.lowKwh > z.backedKwh, 'the darkest month still covers the backed-up loads');
const empty = sizeSystem([], ASSUME);
assert.ok(Object.values(empty).every(v => typeof v === 'boolean' || Number.isFinite(v)));
console.log('ok', Object.fromEntries(Object.entries(z).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(2) : v])));
