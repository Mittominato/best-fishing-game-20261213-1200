// Lantern Lake economy: what upgrades cost, what they change, the bait
// shelf, and the villagers' daily orders. Pure data and pure helpers.

export const UPGRADE_TRACKS = [
  {
    id: "rod", name: "Rod", icon: "rod",
    blurb: "A better rod casts farther and lands bigger fish.",
    levels: [
      { name: "Bamboo Rod", cost: 0, castPower: 1, sizeBonus: 0 },
      { name: "Willow Rod", cost: 90, castPower: 1.12, sizeBonus: 0.14 },
      { name: "Carbon Rod", cost: 240, castPower: 1.24, sizeBonus: 0.3 },
      { name: "Moonwood Rod", cost: 560, castPower: 1.38, sizeBonus: 0.48 },
      { name: "Leviathan Rod", cost: 1150, castPower: 1.55, sizeBonus: 0.68 },
    ],
  },
  {
    id: "line", name: "Line", icon: "line",
    blurb: "Stronger line survives longer fights before it snaps.",
    levels: [
      { name: "Cotton Line", cost: 0, strength: 1 },
      { name: "Braided Line", cost: 70, strength: 1.3 },
      { name: "Silksteel Line", cost: 190, strength: 1.65 },
      { name: "Dragonhair Line", cost: 430, strength: 2.1 },
      { name: "Unbreakable-ish Line", cost: 900, strength: 2.7 },
    ],
  },
  {
    id: "lure", name: "Lure & Luck", icon: "lure",
    blurb: "Shinier lures call rarer fish and shorten the wait.",
    levels: [
      { name: "Bread Crust", cost: 0, luck: 0, biteSpeed: 1 },
      { name: "Copper Spoon", cost: 80, luck: 0.16, biteSpeed: 1.14 },
      { name: "Firefly Jig", cost: 210, luck: 0.34, biteSpeed: 1.3 },
      { name: "Prism Lure", cost: 480, luck: 0.55, biteSpeed: 1.48 },
      { name: "Wishbone Lure", cost: 980, luck: 0.8, biteSpeed: 1.7 },
    ],
  },
  {
    id: "basket", name: "Basket", icon: "basket",
    blurb: "A bigger basket holds more fish before you must sell.",
    levels: [
      { name: "Woven Basket", cost: 0, capacity: 8 },
      { name: "Deep Basket", cost: 60, capacity: 12 },
      { name: "Chilled Crate", cost: 170, capacity: 18 },
      { name: "Market Cart", cost: 380, capacity: 26 },
      { name: "Bottomless Hamper", cost: 760, capacity: 40 },
    ],
  },
];

export function upgradeTrack(trackId) {
  return UPGRADE_TRACKS.find((track) => track.id === trackId) || null;
}

export function currentLevel(trackId, ownedLevels) {
  const track = upgradeTrack(trackId);
  const index = Math.min(track.levels.length - 1, Math.max(0, ownedLevels[trackId] || 0));
  return { track, index, level: track.levels[index] };
}

export function nextLevel(trackId, ownedLevels) {
  const track = upgradeTrack(trackId);
  const index = (ownedLevels[trackId] || 0) + 1;
  if (index >= track.levels.length) return null;
  return { track, index, level: track.levels[index] };
}

// One flat summary of everything gear changes, used by casting, the
// fight, the bite timer and the shop's "your gear" strip alike.
export function gearSummary(ownedLevels) {
  const rod = currentLevel("rod", ownedLevels).level;
  const line = currentLevel("line", ownedLevels).level;
  const lure = currentLevel("lure", ownedLevels).level;
  const basket = currentLevel("basket", ownedLevels).level;
  return {
    castPower: rod.castPower,
    sizeBonus: rod.sizeBonus,
    lineStrength: line.strength,
    luck: lure.luck,
    biteSpeed: lure.biteSpeed,
    basketCapacity: basket.capacity,
    names: { rod: rod.name, line: line.name, lure: lure.name, basket: basket.name },
  };
}

export const BAITS = [
  { id: "worm", name: "Garden Worm", cost: 0, luck: 0, biteSpeed: 1, blurb: "Free, wiggly, honest." },
  { id: "corn", name: "Sweet Corn", cost: 6, luck: 0.06, biteSpeed: 1.12, blurb: "Carp cannot resist it." },
  { id: "shrimp", name: "River Shrimp", cost: 14, luck: 0.14, biteSpeed: 1.22, blurb: "For fish with expensive taste." },
  { id: "glow", name: "Glow Grub", cost: 26, luck: 0.24, biteSpeed: 1.3, blurb: "A tiny lantern, but edible." },
];

export function baitById(baitId) {
  return BAITS.find((bait) => bait.id === baitId) || BAITS[0];
}

// Villagers leave one order on the dock board each morning. Fill it from
// the day's basket for a bonus on top of the fish's normal price.
export const VILLAGERS = [
  { name: "Mira the Baker", wants: "Something golden for the festival pies." },
  { name: "Old Tomas", wants: "A fish with a story. Big. Stubborn. Like me." },
  { name: "Pip & Juno", wants: "The shiniest fish you can find, please!" },
  { name: "Chef Sari", wants: "Firm flesh, clean water, no excuses." },
  { name: "Widow Anka", wants: "One for the cat, one for the soup." },
  { name: "Ferryman Bo", wants: "Paying double. Do not ask why." },
];

// Deterministic per day so the board never rerolls by reopening the game.
export function dailyOrder(dayNumber, catalog) {
  const seed = (dayNumber * 2654435761) % 4294967296;
  const villager = VILLAGERS[seed % VILLAGERS.length];
  const pool = catalog.filter((fish) => fish.rarity !== "legend");
  const fish = pool[Math.floor(seed / 7) % pool.length];
  const count = 1 + (Math.floor(seed / 13) % 3);
  const bonusPerFish = Math.round(fish.coinsPerKg * 0.9) + 18;
  return { villager: villager.name, wants: villager.wants, fishId: fish.id, fishName: fish.name, count, bonusPerFish };
}

export function orderProgress(order, basket) {
  const matching = basket.filter((entry) => entry.fishId === order.fishId).length;
  return { have: Math.min(matching, order.count), need: order.count, done: matching >= order.count };
}

export function basketValue(basket) {
  return basket.reduce((sum, entry) => sum + entry.price, 0);
}

export function basketWeightKg(basket) {
  return Math.round(basket.reduce((sum, entry) => sum + entry.weightKg, 0) * 100) / 100;
}

// Selling pays the basket's value plus the order bonus for matching fish.
export function saleReceipt(order, basket) {
  const base = basketValue(basket);
  const progress = orderProgress(order, basket);
  const bonus = progress.have * order.bonusPerFish;
  return { base, bonus, total: base + bonus, orderFish: progress.have };
}

export function canAfford(coins, cost) {
  return coins >= cost;
}
