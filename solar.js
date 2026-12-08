// Hybrid solar power for the well pump, shared by the 3D plan and the wiring page.
// The hybrid inverter picks the pump's power by itself: the sun first, then the battery
// (only once the sun has filled it), and the main line from the house when neither can.
// The settings are kept for this browser tab, like the pump switch, so both pages agree.
const POWER = {
  NAMES: { sun:'Solar panels', batt:'Battery', grid:'Main line', none:'No power' },
  COLORS: { sun:'#ffd23f', batt:'#5fe08a', grid:'#ff6b6b', none:'#777' },
  load() {
    let p = {};
    try { p = JSON.parse(sessionStorage.getItem('pumpPower')) || {}; } catch {}
    const batt = ['empty', 'low', 'half', 'full'].includes(p.batt) ? p.batt : 'full';
    return { sun: p.sun === 'night' ? 'night' : 'day', batt, grid: p.grid === 'off' ? 'off' : 'on',
      onBatt: typeof p.onBatt === 'boolean' ? p.onBatt : batt !== 'empty' };
  },
  save(s) { try { sessionStorage.setItem('pumpPower', JSON.stringify({ sun:s.sun, batt:s.batt, grid:s.grid, onBatt:s.onBatt })); } catch {} },
  // Updates s.onBatt, the inverter's memory: back on the battery only once it is full again,
  // like the tank float waiting for "low" before the pump starts.
  pick(s) {
    if (s.batt === 'full') s.onBatt = true;
    if (s.batt === 'empty') s.onBatt = false;
    const sun = s.sun === 'day', grid = s.grid === 'on', charging = sun && s.batt !== 'full';
    let src, why;
    if (s.onBatt && sun) [src, why] = ['sun', 'The sun is up, so the solar panels run the pump. ' +
      (charging ? 'Spare sun charges the battery.' : 'The battery is full and waits for the night.')];
    else if (s.onBatt) [src, why] = ['batt', 'No sun, so the battery runs the pump with the sun it stored.'];
    else if (grid) [src, why] = ['grid', sun ? 'The battery ran empty and the sun is filling it again. Until it is full, the inverter keeps the pump on the main line.'
      : s.batt === 'empty' ? 'The battery is empty and there is no sun, so the inverter switched to the main line by itself.'
      : 'The battery has not been filled since it last ran empty, so the main line runs the pump until the sun fills it.'];
    else if (sun) [src, why] = ['sun', 'Power cut. The solar panels run the pump while the sun is up, and spare sun charges the battery.'];
    else if (s.batt !== 'empty') [src, why] = ['batt', 'Power cut and no sun. The inverter uses what is left in the battery, even though it is not full.'];
    else [src, why] = ['none', 'Power cut, no sun and an empty battery: there is no power, so the pump cannot run until the sun comes up or the main line is back.'];
    if (!grid && s.onBatt) why += ' The main line is off, but the pump does not need it.';
    return { src, why, charging };
  },
};
