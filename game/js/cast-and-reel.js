// Cast-and-reel mechanics: the power meter, the wait for a bite, the
// hook timing window, and the tension fight. Pure step functions: the
// game loop feeds in time and input, these decide what happens.

export const FIGHT_PHASES = { IDLE: "idle", AIMING: "aiming", FLYING: "flying", WAITING: "waiting", BITING: "biting", FIGHTING: "fighting", LANDED: "landed", ESCAPED: "escaped" };

// The power meter sweeps up and down; stopping it in the sweet band
// drops the bobber over the deepest water, where shadows gather.
export function powerMeterAt(elapsedSeconds) {
  const cycle = (elapsedSeconds * 0.85) % 2;
  return cycle <= 1 ? cycle : 2 - cycle;
}

export function castQuality(power) {
  if (power >= 0.68 && power <= 0.9) return { label: "Perfect cast!", luck: 0.22, depth: 1 };
  if (power > 0.9) return { label: "Too far — into the far shallows", luck: -0.05, depth: 0.55 };
  if (power >= 0.45) return { label: "Good cast", luck: 0.08, depth: 0.8 };
  return { label: "Short cast, near the dock", luck: 0, depth: 0.45 };
}

// Where the bobber lands along the water, as a share of canvas width.
export function bobberLandingX(spot, power, castPower) {
  const [near, far] = spot.castRange;
  const reach = Math.min(1, power * (0.82 + castPower * 0.18));
  return near + (far - near) * reach;
}

// Seconds until a fish commits, shortened by lure, bait and weather.
// Rain wakes the lake up; a flat calm makes fish suspicious.
export function biteDelaySeconds(gear, bait, weather, random) {
  const weatherFactor = { clear: 1, breeze: 0.92, rain: 0.74, mist: 1.12 }[weather] || 1;
  const base = 3.2 + random() * 5.5;
  return Math.max(1.1, (base * weatherFactor) / (gear.biteSpeed * bait.biteSpeed));
}

// The bite window: press inside it to hook. Rarer fish give you less
// time, but a good lure buys a little patience back.
export function hookWindowSeconds(fish, gear) {
  const byRarity = { common: 1.5, uncommon: 1.3, rare: 1.1, epic: 0.95, legend: 0.8 }[fish.rarity];
  return byRarity + gear.luck * 0.35;
}

// A fresh fight: distance to reel in, fish stamina, line tension.
// Bigger, feistier fish start farther out with more stamina.
export function startFight(fish, weightKg, gear) {
  const bulk = Math.min(1, weightKg / Math.max(1, fish.maxKg));
  return {
    fishId: fish.id,
    weightKg,
    distance: 0.72 + bulk * 0.28,
    stamina: 0.55 + fish.fight * 0.075 + bulk * 0.35,
    tension: 0.32,
    surgeTimer: 1.2,
    surging: false,
    strugglePhase: 0,
    seconds: 0,
  };
}

// One tick of the fight. Holding REEL pulls the fish closer and drains
// stamina but winds tension up; letting go eases tension while the fish
// claws distance back. Surges are telegraphed: reel through one on a
// weak line and the line snaps. Returns "fighting" | "landed" | "snapped" | "escaped".
export function stepFight(fight, fish, gear, reeling, dt, random) {
  fight.seconds += dt;
  fight.strugglePhase += dt * (1.6 + fish.fight * 0.35);

  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0) {
    fight.surging = !fight.surging;
    fight.surgeTimer = fight.surging ? 0.85 + random() * 0.7 : 1.5 + random() * (2.6 - fish.fight * 0.14);
  }

  const pull = 0.16 + gear.castPower * 0.045;
  const fishPull = 0.028 + fish.fight * 0.0095 + (fight.surging ? 0.075 + fish.fight * 0.008 : 0);

  if (reeling) {
    fight.distance -= pull * dt * (fight.surging ? 0.42 : 1);
    fight.stamina -= dt * (0.085 + gear.castPower * 0.02);
    fight.tension += dt * (fight.surging ? 0.62 : 0.24) / gear.lineStrength;
  } else {
    fight.distance += fishPull * dt;
    fight.stamina -= dt * 0.012;
    fight.tension -= dt * 0.55;
  }
  fight.tension += Math.sin(fight.strugglePhase * 2.1) * dt * 0.05;
  fight.tension = Math.max(0.04, Math.min(1.25, fight.tension));
  fight.distance = Math.max(0, Math.min(1.15, fight.distance));

  if (fight.tension >= 1) return "snapped";
  if (fight.distance <= 0.02 || fight.stamina <= 0) return "landed";
  if (fight.distance >= 1.12) return "escaped";
  return "fighting";
}

// Tension zones for the meter UI: green is work, amber is warning,
// red is one surge from a snapped line and a story about the one that got away.
export function tensionZone(tension) {
  if (tension < 0.55) return { id: "safe", label: "Safe", colour: "#57c98a" };
  if (tension < 0.8) return { id: "tight", label: "Tight!", colour: "#f2b04e" };
  return { id: "danger", label: "LINE ABOUT TO SNAP", colour: "#ff6b5e" };
}

// A gentle score for the catch card: fast, clean fights earn a star.
export function fightGrade(fight, snappedCount) {
  if (fight.seconds < 9 && snappedCount === 0) return "Flawless fight ★";
  if (fight.seconds < 16) return "Clean fight";
  if (fight.seconds < 26) return "Hard-won";
  return "An epic. The dock applauds.";
}
