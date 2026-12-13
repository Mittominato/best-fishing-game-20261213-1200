// Lantern Lake fish catalog: every species that can bite, where it lives,
// how heavy it grows, what the shop pays, and how hard it fights.
// Pure data plus small pure helpers, so the economy test can import it in Node.

export const RARITY_TIERS = [
  { id: "common", label: "Common", stars: 1, colour: "#9fd8c9" },
  { id: "uncommon", label: "Uncommon", stars: 2, colour: "#7fc7e8" },
  { id: "rare", label: "Rare", stars: 3, colour: "#c39be8" },
  { id: "epic", label: "Epic", stars: 4, colour: "#f2b04e" },
  { id: "legend", label: "Legend", stars: 5, colour: "#ff7d6b" },
];

export function rarityOf(fish) {
  return RARITY_TIERS.find((tier) => tier.id === fish.rarity) || RARITY_TIERS[0];
}

// body / belly / fin drive the canvas portrait; shape picks the silhouette.
// fight is 1 (sleepy) to 10 (a small submarine with opinions).
export const FISH_CATALOG = [
  { id: "sunny-minnow", name: "Sunny Minnow", rarity: "common", spots: ["dock", "reeds"], minKg: 0.08, maxKg: 0.35, coinsPerKg: 14, fight: 1, shape: "slim", body: "#f2c94c", belly: "#fdf0c0", fin: "#e08a2e", note: "Bites anything. Judges nothing." },
  { id: "dock-perch", name: "Dock Perch", rarity: "common", spots: ["dock"], minKg: 0.25, maxKg: 1.1, coinsPerKg: 18, fight: 2, shape: "round", body: "#6fae6a", belly: "#e9f2c9", fin: "#3d7a44", note: "Lives under the planks, rent free." },
  { id: "reed-carp", name: "Reed Carp", rarity: "common", spots: ["reeds", "dock"], minKg: 0.5, maxKg: 2.6, coinsPerKg: 16, fight: 3, shape: "round", body: "#b08954", belly: "#f0dfba", fin: "#7d5a33", note: "Slow, round, deeply unbothered." },
  { id: "silver-dace", name: "Silver Dace", rarity: "common", spots: ["dock", "channel", "falls"], minKg: 0.15, maxKg: 0.7, coinsPerKg: 20, fight: 2, shape: "slim", body: "#c8d6dd", belly: "#ffffff", fin: "#7fa3b5", note: "A coin that learned to swim." },
  { id: "mud-catfish", name: "Mud Catfish", rarity: "common", spots: ["reeds", "channel"], minKg: 0.8, maxKg: 4.2, coinsPerKg: 15, fight: 4, shape: "catfish", body: "#6b6259", belly: "#cfc4b2", fin: "#463f37", note: "Whiskers first, questions later." },
  { id: "lantern-guppy", name: "Lantern Guppy", rarity: "uncommon", spots: ["dock"], minKg: 0.05, maxKg: 0.2, coinsPerKg: 120, fight: 1, shape: "slim", body: "#ffb347", belly: "#fff3d6", fin: "#ff7d4d", note: "Glows faintly after dusk. Nobody knows why." },
  { id: "bluegill-boss", name: "Bluegill Boss", rarity: "uncommon", spots: ["reeds"], minKg: 0.4, maxKg: 1.5, coinsPerKg: 34, fight: 4, shape: "round", body: "#4e7fb8", belly: "#f4c95d", fin: "#2c4f7c", note: "Small fish, enormous confidence." },
  { id: "striped-pikelet", name: "Striped Pikelet", rarity: "uncommon", spots: ["reeds", "channel"], minKg: 0.7, maxKg: 3.4, coinsPerKg: 30, fight: 5, shape: "long", body: "#5d8a5a", belly: "#eef3d8", fin: "#35543a", note: "All teeth and bad intentions." },
  { id: "amber-trout", name: "Amber Trout", rarity: "uncommon", spots: ["falls", "channel"], minKg: 0.45, maxKg: 2.2, coinsPerKg: 42, fight: 5, shape: "slim", body: "#d98a4b", belly: "#fbe8c8", fin: "#9c5527", note: "Tastes like the waterfall sounds." },
  { id: "moon-eel", name: "Moon Eel", rarity: "uncommon", spots: ["channel"], minKg: 0.6, maxKg: 2.8, coinsPerKg: 38, fight: 5, shape: "eel", body: "#8d9bb5", belly: "#e8edf7", fin: "#55637e", note: "Only feeds when the moon is up." },
  { id: "koi-postman", name: "Koi Postman", rarity: "rare", spots: ["dock", "reeds"], minKg: 1.2, maxKg: 4.5, coinsPerKg: 55, fight: 5, shape: "round", body: "#f6f1e7", belly: "#ffffff", fin: "#e4572e", note: "Delivers luck. Late, but delivers." },
  { id: "glass-sturgeon", name: "Glass Sturgeon", rarity: "rare", spots: ["channel"], minKg: 2.5, maxKg: 9.0, coinsPerKg: 48, fight: 7, shape: "long", body: "#a8c8c0", belly: "#eefaf5", fin: "#5f8a80", note: "You can almost see its thoughts." },
  { id: "ember-salmon", name: "Ember Salmon", rarity: "rare", spots: ["falls"], minKg: 1.5, maxKg: 5.5, coinsPerKg: 62, fight: 7, shape: "slim", body: "#e0664d", belly: "#ffd9c4", fin: "#8f3325", note: "Swims up the falls for fun. Show-off." },
  { id: "violet-betta-giant", name: "Violet Giant Betta", rarity: "rare", spots: ["reeds"], minKg: 0.3, maxKg: 1.0, coinsPerKg: 95, fight: 4, shape: "round", body: "#7b5ea7", belly: "#d9c8f2", fin: "#4b3670", note: "A ballgown with a temper." },
  { id: "tide-bass", name: "Tide Bass", rarity: "rare", spots: ["channel", "dock"], minKg: 1.8, maxKg: 6.5, coinsPerKg: 44, fight: 7, shape: "round", body: "#3f7d8c", belly: "#dcefe8", fin: "#24525e", note: "Pulls like the lake is helping it." },
  { id: "golden-axolotl-fish", name: "Golden Axolotl", rarity: "epic", spots: ["falls", "reeds"], minKg: 0.2, maxKg: 0.6, coinsPerKg: 260, fight: 3, shape: "catfish", body: "#f7c948", belly: "#fff6da", fin: "#e08a2e", note: "Smiles at you. You smile back. It escapes." },
  { id: "storm-ray", name: "Storm Ray", rarity: "epic", spots: ["channel"], minKg: 3.0, maxKg: 11.0, coinsPerKg: 70, fight: 8, shape: "ray", body: "#4a5a7d", belly: "#cdd8ee", fin: "#2b3852", note: "A thundercloud that chose the lake." },
  { id: "prism-trout", name: "Prism Trout", rarity: "epic", spots: ["falls"], minKg: 0.9, maxKg: 3.2, coinsPerKg: 130, fight: 7, shape: "slim", body: "#7fd1c0", belly: "#f6e8ff", fin: "#b388e8", note: "Every scale a different sunset." },
  { id: "captain-whisker", name: "Captain Whisker", rarity: "epic", spots: ["dock", "channel"], minKg: 4.0, maxKg: 13.0, coinsPerKg: 58, fight: 9, shape: "catfish", body: "#54483d", belly: "#d8cbb4", fin: "#33291f", note: "Has sunk three bobbers. Keeps trophies." },
  { id: "paper-crane-fish", name: "Paper Crane Fish", rarity: "epic", spots: ["reeds", "falls"], minKg: 0.4, maxKg: 1.4, coinsPerKg: 170, fight: 5, shape: "slim", body: "#f2ede4", belly: "#ffffff", fin: "#d96b6b", note: "Folded by somebody's wish, long ago." },
  { id: "old-lantern-leviathan", name: "Old Lantern Leviathan", rarity: "legend", spots: ["channel"], minKg: 14.0, maxKg: 32.0, coinsPerKg: 90, fight: 10, shape: "long", body: "#2e4a5a", belly: "#9fc4bd", fin: "#ffb347", note: "The lantern on its head has never gone out." },
  { id: "dawn-queen-koi", name: "Dawn Queen Koi", rarity: "legend", spots: ["falls", "dock"], minKg: 3.5, maxKg: 8.0, coinsPerKg: 210, fight: 8, shape: "round", body: "#f7e8c9", belly: "#ffffff", fin: "#f2b04e", note: "Appears once, at first light, to the patient." },
  { id: "midnight-gar", name: "Midnight Gar", rarity: "legend", spots: ["channel", "reeds"], minKg: 2.2, maxKg: 7.5, coinsPerKg: 150, fight: 9, shape: "long", body: "#23283d", belly: "#8d9bb5", fin: "#4a5a8c", note: "A shadow with a spear for a face." },
  { id: "wishbone-perch", name: "Wishbone Perch", rarity: "legend", spots: ["dock", "reeds", "falls", "channel"], minKg: 0.9, maxKg: 2.4, coinsPerKg: 300, fight: 6, shape: "round", body: "#b8e6d5", belly: "#ffffff", fin: "#f2b04e", note: "Catch it and the lake owes you one." },
];

export const FISHING_SPOTS = [
  { id: "dock", name: "Lantern Dock", blurb: "Warm planks, sleepy perch, lantern light on the water.", unlockCoins: 0, depthLabel: "Shallow", castRange: [0.42, 0.82] },
  { id: "reeds", name: "Whisper Reeds", blurb: "Tall reeds hide carp, bettas and things with whiskers.", unlockCoins: 0, depthLabel: "Reedy", castRange: [0.4, 0.8] },
  { id: "falls", name: "Waterfall Pool", blurb: "Cold, loud and full of trout that fight like athletes.", unlockCoins: 180, depthLabel: "Fast", castRange: [0.44, 0.84] },
  { id: "channel", name: "Deep Channel", blurb: "Boat water. Big shadows. Bring a strong line.", unlockCoins: 420, depthLabel: "Deep", castRange: [0.46, 0.86] },
];

export function spotById(spotId) {
  return FISHING_SPOTS.find((spot) => spot.id === spotId) || FISHING_SPOTS[0];
}

export function fishById(fishId) {
  return FISH_CATALOG.find((fish) => fish.id === fishId) || null;
}

// How likely each rarity is before bait, lure and weather bonuses.
// Legends stay legends: roughly one bite in two hundred at base luck.
const BASE_RARITY_WEIGHT = { common: 100, uncommon: 46, rare: 17, epic: 5.5, legend: 1.1 };

export function speciesAtSpot(spotId) {
  return FISH_CATALOG.filter((fish) => fish.spots.includes(spotId));
}

// Pick which species bites. luckBonus (0..1) fattens the rare end of the
// table; nightBonus does the same after dark, when the strange fish feed.
export function rollSpecies(spotId, luckBonus, nightBonus, random) {
  const pool = speciesAtSpot(spotId);
  const luck = Math.max(0, Math.min(1, luckBonus || 0));
  const night = Math.max(0, Math.min(1, nightBonus || 0));
  let total = 0;
  const weights = pool.map((fish) => {
    const tierBoost = { common: 1, uncommon: 1 + luck * 0.6, rare: 1 + luck * 1.6 + night, epic: 1 + luck * 2.6 + night * 1.6, legend: 1 + luck * 4 + night * 2.4 }[fish.rarity];
    const weight = BASE_RARITY_WEIGHT[fish.rarity] * tierBoost;
    total += weight;
    return weight;
  });
  let roll = random() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

// Weight skews small: most fish are ordinary, a few are stories.
// sizeBonus from better rods nudges the whole curve upward.
export function rollWeightKg(fish, sizeBonus, random) {
  const skew = Math.pow(random(), 1.65 - Math.min(0.55, (sizeBonus || 0) * 0.55));
  const kg = fish.minKg + (fish.maxKg - fish.minKg) * skew;
  return Math.round(kg * 100) / 100;
}

// The shop pays per kilo, with a small premium for a fish near its
// species maximum: a trophy is worth more than its meat.
export function priceForCatch(fish, weightKg) {
  const trophyShare = (weightKg - fish.minKg) / Math.max(0.01, fish.maxKg - fish.minKg);
  const premium = 1 + Math.max(0, trophyShare - 0.72) * 1.15;
  return Math.max(2, Math.round(weightKg * fish.coinsPerKg * premium));
}

export function isTrophy(fish, weightKg) {
  return weightKg >= fish.minKg + (fish.maxKg - fish.minKg) * 0.82;
}

export function formatWeight(weightKg) {
  if (weightKg < 1) return `${Math.round(weightKg * 1000)} g`;
  return `${weightKg.toFixed(2)} kg`;
}

export function catalogProgress(caughtIds) {
  const seen = new Set(caughtIds);
  return { found: FISH_CATALOG.filter((fish) => seen.has(fish.id)).length, total: FISH_CATALOG.length };
}
