// Whole-house hybrid solar power, shared by the 3D plan, the wiring page and the solar page.
// The house has two panels: the backed-up panel (things that must stay on, the pumps included) and the
// main panel (everything else, fed by the main line). The hybrid inverter picks the backed-up panel's
// power by itself: the sun first, then the battery (only once the sun has filled it), and the main line
// when neither can. The bypass switch is the one part a person turns: it feeds the backed-up panel
// straight from the main line while the inverter is switched off for service.
// The settings are kept for this browser tab, like the pump switch, so all pages agree.
const POWER = {
  NAMES: { sun:'Solar panels', batt:'Battery', grid:'Main line', none:'No power' },
  COLORS: { sun:'#ffd23f', batt:'#5fe08a', grid:'#ff6b6b', none:'#777' },
  load() {
    let p = {};
    try { p = JSON.parse(sessionStorage.getItem('pumpPower')) || {}; } catch {}
    const batt = ['empty', 'low', 'half', 'full'].includes(p.batt) ? p.batt : 'full';
    return { sun: p.sun === 'night' ? 'night' : 'day', batt, grid: p.grid === 'off' ? 'off' : 'on',
      bypass: p.bypass === true, onBatt: typeof p.onBatt === 'boolean' ? p.onBatt : batt !== 'empty' };
  },
  save(s) { try { sessionStorage.setItem('pumpPower', JSON.stringify({ sun:s.sun, batt:s.batt, grid:s.grid, bypass:s.bypass, onBatt:s.onBatt })); } catch {} },
  // Returns src (what feeds the backed-up panel), main (what feeds the main panel: the sun can only reach
  // it while the main line is on), charging, exporting, why, and todo (what a person should do, if anything).
  // Updates s.onBatt, the inverter's memory: back on the battery only once it is full again,
  // like the tank float waiting for "low" before the pump starts.
  pick(s) {
    if (s.batt === 'full') s.onBatt = true;
    if (s.batt === 'empty') s.onBatt = false;
    const sun = s.sun === 'day', grid = s.grid === 'on';
    if (s.bypass) return { src: grid ? 'grid' : 'none', main: grid ? 'grid' : 'none', charging:false, exporting:false,
      why: grid ? 'The bypass switch is on Main line, so the backed-up panel runs straight from the main line and the inverter can be serviced. There is no backup while it stays like this.'
        : 'Power cut while the bypass switch is on Main line. The inverter is cut out, so the battery and the panels cannot help.',
      todo: grid ? 'When the work is finished, turn the bypass switch back to Inverter. Otherwise the next power cut turns everything off.'
        : 'If nobody is working on the inverter and it is healthy, turn the bypass switch back to Inverter. If it is faulty, wait for the main line and call the installer.' };
    const charging = sun && s.batt !== 'full';
    let src, why, todo = '';
    if (s.onBatt && sun) [src, why] = ['sun', 'The sun is up, so the solar panels run the backed-up panel. ' +
      (charging ? 'Spare sun charges the battery.' : 'The battery is full and waits for the night.')];
    else if (s.onBatt) [src, why] = ['batt', 'No sun, so the battery runs the backed-up panel with the sun it stored.'];
    else if (grid) [src, why] = ['grid', sun ? 'The battery ran empty and the sun is filling it again. Until it is full, the inverter keeps the backed-up panel on the main line.'
      : s.batt === 'empty' ? 'There is no stored energy left and no sun, so the inverter switched to the main line by itself.'
      : 'The battery has not been filled since it last ran empty, so the main line runs the backed-up panel until the sun fills it.'];
    else if (sun) [src, why, todo] = ['sun', 'Power cut. The solar panels run the backed-up panel while the sun is up, and spare sun charges the battery.',
      'The battery has little to lean on, so go easy: a passing cloud can switch things off. Let it fill before dark.'];
    else if (s.batt !== 'empty') [src, why] = ['batt', 'Power cut and no sun. The inverter uses what is left in the battery, even though it is not full.'];
    else [src, why, todo] = ['none', 'Power cut, no sun and an empty battery: there is nothing left to switch to, so the whole house is dark.',
      'Switch off the big things and keep the fridge closed. Nothing else needs flipping: the house comes back by itself when the sun is up or the main line returns. Boil any drinking water, because the UV lamp is off.'];
    if (!grid && s.onBatt) why += ' The main line is off, but the backed-up panel does not need it.';
    if (src === 'batt' && !grid) todo = s.batt === 'low' ? 'The battery is low: keep only the fridge, a few lights and the phones on until the sun is up.'
      : 'Use less than usual so the battery lasts the night. The main panel stays dark until the main line is back.';
    const exporting = grid && s.onBatt && sun && !charging;
    if (exporting) why += ' What is left over runs the main panel, and the rest goes out through the meter.';
    return { src, why, charging, exporting, main: exporting ? 'sun' : grid ? 'grid' : 'none', todo };
  },
};

// Every case the switching has to cover. The solar page's buttons and table are both built from this list.
const POWER_CASES = [
  ['Sunny, battery full', { sun:'day', batt:'full', grid:'on', bypass:false, onBatt:true }],
  ['Sunny, battery charging', { sun:'day', batt:'half', grid:'on', bypass:false, onBatt:true }],
  ['Night, battery has charge', { sun:'night', batt:'full', grid:'on', bypass:false, onBatt:true }],
  ['Night, battery empty', { sun:'night', batt:'empty', grid:'on', bypass:false, onBatt:false }],
  ['Next morning, battery refilling', { sun:'day', batt:'low', grid:'on', bypass:false, onBatt:false }],
  ['Power cut, sunny', { sun:'day', batt:'half', grid:'off', bypass:false, onBatt:true }],
  ['Power cut at night', { sun:'night', batt:'half', grid:'off', bypass:false, onBatt:true }],
  ['Power cut, sunny, battery empty', { sun:'day', batt:'empty', grid:'off', bypass:false, onBatt:false }],
  ['Power cut, no sun, battery empty', { sun:'night', batt:'empty', grid:'off', bypass:false, onBatt:false }],
  ['Bypass for service', { sun:'day', batt:'full', grid:'on', bypass:true, onBatt:true }],
  ['Bypass and a power cut', { sun:'day', batt:'full', grid:'off', bypass:true, onBatt:true }],
];

// Sizing estimate for the solar page. Loads: [name, how many, watts each, hours a day, backed up?, start-up push (x running watts)].
// Every number is an assumption to be replaced by nameplates and the electric bill.
const LOADS = [
  ['LED lights', 10, 10, 6, true, 1],
  ['Fridge (compressor runs about a third of the day)', 1, 150, 8, true, 4],
  ['Electric fans', 3, 50, 10, true, 1],
  ['Wi-Fi and phone charging', 1, 30, 24, true, 1],
  ['TV', 1, 100, 5, true, 1],
  ['Laptop', 1, 60, 6, true, 1],
  ['Deep well pump (1 HP assumed)', 1, 1100, 1.5, true, 4],
  ['Pressure pump (half HP assumed)', 1, 550, 1, true, 4],
  ['UV lamp for drinking water', 1, 40, 24, true, 1],
  ['Aircon (1 HP inverter type, average)', 1, 600, 6, false, 1],
  ['Shower water heater', 1, 3500, 0.25, false, 1],
  ['Rice cooker and kettle', 1, 1000, 0.7, false, 1],
  ['Washing machine', 1, 500, 0.5, false, 3],
  ['Clothes iron', 1, 1000, 0.2, false, 1],
];
const ASSUME = { sun:4.6, lowSun:3.3, loss:75, panelW:550, cutHours:24, usable:90, invEff:93, module:5.12, reserve:30 };
function sizeSystem(loads, a) {
  const up = (list, v) => list.find(x => x >= v) ?? list.at(-1);
  const sum = f => loads.reduce((t, l) => t + f(l), 0);
  const wh = ([, n, w, h]) => n * w * h, backed = l => l[4];
  const backedKwh = sum(l => backed(l) ? wh(l) : 0) / 1000, dayKwh = sum(wh) / 1000;
  const runW = sum(l => backed(l) ? l[1] * l[2] : 0);
  // Worst moment: everything backed up is running and the hardest starter kicks in last.
  const surgeW = runW + Math.max(0, ...loads.filter(backed).map(l => l[1] ? l[2] * (l[5] - 1) : 0));
  const perKwp = a.sun * a.loss / 100;
  const pvKwp = dayKwh / perKwp, panels = Math.ceil(pvKwp * 1000 / a.panelW), arrayKwp = panels * a.panelW / 1000;
  const keep = a.usable / 100 * a.invEff / 100;
  const battKwh = backedKwh * a.cutHours / 24 / keep, modules = Math.ceil(battKwh / a.module), bankKwh = modules * a.module;
  const avgKw = backedKwh / 24, floor = (100 - a.usable) / 100;
  // Inverter: a quarter above the running load, half the start-up push (a common 2x short-time rating),
  // and not much smaller than the panels it serves.
  const needKw = Math.max(runW * 1.25 / 1000, surgeW / 2000, arrayKwp / 1.3), invKw = up([3, 5, 6, 8, 10, 12, 15], needKw);
  return { backedKwh, dayKwh, monthKwh: dayKwh * 30, runW, surgeW, perKwp, pvKwp, panels, arrayKwp,
    makesKwh: arrayKwp * perKwp, lowKwh: arrayKwp * a.lowSun * a.loss / 100,
    battKwh, modules, bankKwh, lastsH: avgKw ? bankKwh * keep / avgKw : 0,
    reserveH: avgKw ? bankKwh * Math.max(0, a.reserve / 100 - floor) * a.invEff / 100 / avgKw : 0,
    needKw, invKw, tooBig: needKw > invKw, acAmps: invKw * 1000 / 230, battAmps: invKw * 1000 / 48 / (a.invEff / 100) };
}
if (typeof module !== 'undefined') module.exports = { POWER, POWER_CASES, LOADS, ASSUME, sizeSystem };
