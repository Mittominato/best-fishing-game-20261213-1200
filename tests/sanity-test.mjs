// Headless sanity checks for Lantern Lake's pure-logic modules:
// the fish table, catch math, the tension fight, and the economy.
// Run with: node tests/sanity-test.mjs

import { FISH_CATALOG, FISHING_SPOTS, rollSpecies, rollWeightKg, priceForCatch, speciesAtSpot, catalogProgress } from "../game/js/fish-catalog.js";
import { gearSummary, dailyOrder, saleReceipt, basketValue, nextLevel, BAITS } from "../game/js/economy-and-shop.js";
import { powerMeterAt, castQuality, bobberLandingX, biteDelaySeconds, startFight, stepFight, tensionZone } from "../game/js/cast-and-reel.js";
import { emptySave, emptyDayLog, recordCatch, dayTotals, weatherForDay, phaseOfDay } from "../game/js/day-log.js";

let failures = 0;
function check(label, condition) {
  if (condition) console.log(`  ok  ${label}`);
  else { failures += 1; console.log(`FAIL  ${label}`); }
}
function seeded(seed) {
  let value = seed;
  return () => { value = (value * 1103515245 + 12345) % 2147483648; return value / 2147483648; };
}

console.log("fish catalog");
check("24 species", FISH_CATALOG.length === 24);
check("4 spots, each with fish", FISHING_SPOTS.every((spot) => speciesAtSpot(spot.id).length >= 6));
check("every fish has a valid weight range and price", FISH_CATALOG.every((f) => f.maxKg > f.minKg && f.coinsPerKg > 0));
check("legendaries exist but are rare", FISH_CATALOG.filter((f) => f.rarity === "legend").length === 4);

const random = seeded(42);
const rarityCounts = {};
for (let i = 0; i < 20000; i += 1) {
  const fish = rollSpecies("channel", 0, 0, random);
  rarityCounts[fish.rarity] = (rarityCounts[fish.rarity] || 0) + 1;
}
check("commons dominate at base luck", rarityCounts.common > 9000);
check("legends stay under 2% at base luck", (rarityCounts.legend || 0) < 400);

const luckyRandom = seeded(42);
let luckyRarePlus = 0;
for (let i = 0; i < 20000; i += 1) {
  const fish = rollSpecies("channel", 1, 1, luckyRandom);
  if (["rare", "epic", "legend"].includes(fish.rarity)) luckyRarePlus += 1;
}
check("max luck + night at least doubles rare-plus bites", luckyRarePlus > (rarityCounts.rare + rarityCounts.epic + rarityCounts.legend) * 2);

console.log("catch math");
const carp = FISH_CATALOG.find((f) => f.id === "reed-carp");
let weightsOk = true;
let weightSum = 0;
const weightRandom = seeded(7);
for (let i = 0; i < 5000; i += 1) {
  const kg = rollWeightKg(carp, 0, weightRandom);
  if (kg < carp.minKg || kg > carp.maxKg) weightsOk = false;
  weightSum += kg;
}
check("rolled weights stay inside the species range", weightsOk);
check("average weight skews below the midpoint", weightSum / 5000 < (carp.minKg + carp.maxKg) / 2);
check("a trophy earns a premium over plain per-kilo price",
  priceForCatch(carp, carp.maxKg) > carp.maxKg * carp.coinsPerKg);
check("even the tiniest fish is worth at least 2 coins",
  priceForCatch(FISH_CATALOG[5], FISH_CATALOG[5].minKg) >= 2);

console.log("cast and fight");
check("power meter sweeps 0..1..0", powerMeterAt(0) === 0 && Math.abs(powerMeterAt(1 / 0.85) - 1) < 0.001);
check("perfect-cast band rewards luck", castQuality(0.8).luck > castQuality(0.3).luck);
const dock = FISHING_SPOTS[0];
check("stronger cast reaches farther", bobberLandingX(dock, 0.8, 1.55) > bobberLandingX(dock, 0.8, 1));
const gear = gearSummary({ rod: 0, line: 0, lure: 0, basket: 0 });
check("rain shortens the bite wait", biteDelaySeconds(gear, BAITS[0], "rain", seeded(3)) < biteDelaySeconds(gear, BAITS[0], "mist", seeded(3)));
check("tension zones escalate", tensionZone(0.3).id === "safe" && tensionZone(0.95).id === "danger");

// A patient player who eases off during surges lands a mid fish.
function simulateFight(fish, weightKg, ownedLevels, policy) {
  const fightGear = gearSummary(ownedLevels);
  const fight = startFight(fish, weightKg, fightGear);
  const fightRandom = seeded(99);
  let result = "fighting";
  let ticks = 0;
  while (result === "fighting" && ticks < 60 * 120) {
    result = stepFight(fight, fish, fightGear, policy(fight), 1 / 60, fightRandom);
    ticks += 1;
  }
  return { result, seconds: ticks / 60 };
}
const perch = FISH_CATALOG.find((f) => f.id === "dock-perch");
const patient = simulateFight(perch, 0.8, { rod: 0, line: 0, lure: 0, basket: 0 },
  (fight) => !fight.surging && fight.tension < 0.78);
check(`patient play lands a perch (${patient.seconds.toFixed(1)}s)`, patient.result === "landed");
const leviathan = FISH_CATALOG.find((f) => f.id === "old-lantern-leviathan");
const reckless = simulateFight(leviathan, 24, { rod: 0, line: 0, lure: 0, basket: 0 }, () => true);
check("holding reel through surges snaps the line on a leviathan", reckless.result === "snapped");
const equipped = simulateFight(leviathan, 24, { rod: 4, line: 4, lure: 4, basket: 4 },
  (fight) => !fight.surging && fight.tension < 0.85);
check(`top gear + patient play can land the leviathan (${equipped.seconds.toFixed(1)}s)`, equipped.result === "landed");

console.log("economy and day log");
const save = emptySave();
const dayLog = emptyDayLog(1);
const first = recordCatch(save, dayLog, carp, 1.8, priceForCatch(carp, 1.8), "09:12", "Whisper Reeds");
check("first catch is a new species and a personal best", first.isNewSpecies && first.isPersonalBest);
const second = recordCatch(save, dayLog, carp, 0.9, priceForCatch(carp, 0.9), "10:03", "Whisper Reeds");
check("repeat catch is neither", !second.isNewSpecies && !second.isPersonalBest);
const totals = dayTotals(dayLog);
check("day totals count and price the basket", totals.count === 2 && totals.value === basketValue(dayLog.entries));
check("album progress tracks found species", catalogProgress(Object.keys(save.album)).found === 1);

const order = dailyOrder(6, FISH_CATALOG);
check("daily order is deterministic", JSON.stringify(order) === JSON.stringify(dailyOrder(6, FISH_CATALOG)));
const orderBasket = Array.from({ length: order.count }, () => ({ fishId: order.fishId, price: 30, weightKg: 1 }));
const receipt = saleReceipt(order, orderBasket);
check("filling the order pays the bonus", receipt.bonus === order.count * order.bonusPerFish && receipt.total === receipt.base + receipt.bonus);
check("upgrades have a next level until maxed",
  nextLevel("rod", { rod: 0 }) !== null && nextLevel("rod", { rod: 4 }) === null);
check("weather and phase helpers answer for every day/hour",
  [1, 2, 3, 4, 5, 6, 7].every((d) => weatherForDay(d).id) && phaseOfDay(21).id === "night" && phaseOfDay(7).id === "dawn");

console.log(failures === 0 ? "\nAll sanity checks passed." : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
