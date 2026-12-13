// The day log: every catch written down with its weight and worth, the
// running totals that answer "what was today worth?", and save/load.

export function emptySave() {
  return {
    version: 1,
    day: 1,
    coins: 40,
    totalEarned: 0,
    totalCaught: 0,
    ownedLevels: { rod: 0, line: 0, lure: 0, basket: 0 },
    unlockedSpots: ["dock", "reeds"],
    album: {},
    bestCatch: null,
    daysPlayed: 0,
  };
}

export function emptyDayLog(dayNumber) {
  return { day: dayNumber, entries: [], escaped: 0, snapped: 0, casts: 0 };
}

// Record a landed fish. Returns the entry plus whether the species is
// new to the album and whether it beats the player's heaviest catch.
export function recordCatch(save, dayLog, fish, weightKg, price, clockLabel, spotName) {
  const entry = {
    fishId: fish.id, name: fish.name, rarity: fish.rarity,
    weightKg, price, clock: clockLabel, spot: spotName,
  };
  dayLog.entries.push(entry);
  const isNewSpecies = !save.album[fish.id];
  const albumEntry = save.album[fish.id] || { count: 0, bestKg: 0 };
  albumEntry.count += 1;
  albumEntry.bestKg = Math.max(albumEntry.bestKg, weightKg);
  save.album[fish.id] = albumEntry;
  save.totalCaught += 1;
  const isPersonalBest = !save.bestCatch || weightKg > save.bestCatch.weightKg;
  if (isPersonalBest) save.bestCatch = { name: fish.name, weightKg, day: save.day };
  return { entry, isNewSpecies, isPersonalBest };
}

export function dayTotals(dayLog) {
  const count = dayLog.entries.length;
  const value = dayLog.entries.reduce((sum, entry) => sum + entry.price, 0);
  const weightKg = Math.round(dayLog.entries.reduce((sum, entry) => sum + entry.weightKg, 0) * 100) / 100;
  const heaviest = dayLog.entries.reduce((best, entry) => (!best || entry.weightKg > best.weightKg ? entry : best), null);
  const species = new Set(dayLog.entries.map((entry) => entry.fishId)).size;
  return { count, value, weightKg, heaviest, species };
}

// The one-line verdict shown when the lanterns come on at day's end.
export function dayVerdict(totals) {
  if (totals.count === 0) return "No fish, but the lake was beautiful. That counts for something.";
  if (totals.value >= 900) return "A legendary day. The shopkeeper is telling stories about you.";
  if (totals.value >= 450) return "A fine day's fishing. The basket groaned all the way home.";
  if (totals.value >= 180) return "A good, honest day on the water.";
  return "A quiet day. The fish were thinking it over.";
}

const SAVE_KEY = "lantern-lake-save-v1";

export function loadSave(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw);
    if (parsed.version !== 1) return emptySave();
    return { ...emptySave(), ...parsed, ownedLevels: { ...emptySave().ownedLevels, ...parsed.ownedLevels } };
  } catch {
    return emptySave();
  }
}

export function storeSave(storage, save) {
  try { storage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode: play on unsaved */ }
}

// The in-game clock: one day runs 06:00 to 22:00 in about seven real
// minutes, dawn gold to lantern-lit night.
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 22;
export const DAY_LENGTH_SECONDS = 420;

export function hourAt(dayProgress) {
  return DAY_START_HOUR + (DAY_END_HOUR - DAY_START_HOUR) * Math.min(1, Math.max(0, dayProgress));
}

export function clockLabel(hour) {
  const whole = Math.floor(hour);
  const minutes = Math.floor((hour - whole) * 60);
  return `${String(whole).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function phaseOfDay(hour) {
  if (hour < 8) return { id: "dawn", label: "Dawn", nightBonus: 0.25 };
  if (hour < 11.5) return { id: "morning", label: "Morning", nightBonus: 0 };
  if (hour < 15) return { id: "midday", label: "Midday", nightBonus: 0 };
  if (hour < 18.5) return { id: "afternoon", label: "Afternoon", nightBonus: 0.1 };
  if (hour < 20.5) return { id: "dusk", label: "Dusk", nightBonus: 0.55 };
  return { id: "night", label: "Lantern night", nightBonus: 1 };
}

// Weather is dealt once per day from the day number, so a day always
// has the same sky however often the game is reopened.
export function weatherForDay(dayNumber) {
  const table = ["clear", "breeze", "clear", "rain", "mist", "breeze", "clear", "rain"];
  const id = table[(dayNumber * 3 + 1) % table.length];
  const labels = { clear: "Clear sky", breeze: "Soft breeze", rain: "Gentle rain — fish are biting!", mist: "Lake mist" };
  return { id, label: labels[id] };
}
