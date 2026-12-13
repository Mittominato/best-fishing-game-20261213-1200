// Lantern Lake game loop: owns the state, the clock, the input, and
// the frame. Mechanics live in cast-and-reel.js, fish in fish-catalog.js,
// money in economy-and-shop.js, the lake in water-scene.js.

import { FISH_CATALOG, FISHING_SPOTS, spotById, rollSpecies, rollWeightKg, priceForCatch, isTrophy, formatWeight, rarityOf } from "./fish-catalog.js";
import { gearSummary, baitById, dailyOrder, saleReceipt, nextLevel } from "./economy-and-shop.js";
import { FIGHT_PHASES, powerMeterAt, castQuality, bobberLandingX, biteDelaySeconds, hookWindowSeconds, startFight, stepFight, tensionZone, fightGrade } from "./cast-and-reel.js";
import { loadSave, storeSave, emptyDayLog, recordCatch, dayTotals, hourAt, clockLabel, phaseOfDay, weatherForDay, DAY_LENGTH_SECONDS } from "./day-log.js";
import { createAudioSynth, scheduleAmbience } from "./audio-synth.js";
import { SCENE, drawSky, drawHillsAndForest, drawWater, drawSpotDressing, drawDockAndAngler, drawRodAndLine, drawBobber, drawFishPortrait, drawSplashParticles, makeSplash, stepParticles, drawDriftingMotes } from "./water-scene.js";
import { buildCatchCard, buildLogbook, buildShop, buildAlbum, buildDaySummary } from "./panels-and-cards.js";

const canvas = document.getElementById("lake-canvas");
const ctx = canvas.getContext("2d");
const synth = createAudioSynth();

const state = {
  save: loadSave(window.localStorage),
  dayLog: null,
  basket: [],
  order: null,
  weather: null,
  spotId: "dock",
  baitId: "worm",
  dayProgress: 0.04,
  phase: FIGHT_PHASES.IDLE,
  aimStartedAt: 0,
  castPower: 0,
  castLuck: 0,
  bobber: null,
  shadows: [],
  biteAt: 0,
  biteWindowEnds: 0,
  nibbleAt: 0,
  hookedFish: null,
  hookedWeight: 0,
  fight: null,
  reeling: false,
  particles: [],
  toast: "",
  toastUntil: 0,
  panel: null,
  catchCard: null,
  daySummary: null,
  time: 0,
  lastFrame: performance.now(),
  ambienceTimer: 0,
  reelClickTimer: 0,
  shotMode: new URLSearchParams(window.location.search).get("shot"),
};

function gear() { return gearSummary(state.save.ownedLevels); }
function hour() { return hourAt(state.dayProgress); }
function phaseOfNow() { return phaseOfDay(hour()); }

function toast(message, seconds) {
  state.toast = message;
  state.toastUntil = state.time + (seconds || 3.2);
  renderHud();
}

function startDay(dayNumber, progress) {
  state.save.day = dayNumber;
  state.dayLog = emptyDayLog(dayNumber);
  state.basket = [];
  state.order = dailyOrder(dayNumber, FISH_CATALOG);
  state.weather = weatherForDay(dayNumber);
  state.dayProgress = progress === undefined ? 0.02 : progress;
  state.phase = FIGHT_PHASES.IDLE;
  state.bobber = null;
  state.fight = null;
  state.hookedFish = null;
  state.panel = null;
  state.catchCard = null;
  state.daySummary = null;
  storeSave(window.localStorage, state.save);
  renderAll();
}

// ---------- casting, waiting, hooking ----------

function beginAim() {
  if (state.phase !== FIGHT_PHASES.IDLE || state.panel || state.catchCard || state.daySummary) return;
  if (state.basket.length >= gear().basketCapacity) {
    toast("🧺 Basket full! Sell your catch at the shop (B).");
    return;
  }
  const bait = baitById(state.baitId);
  if (bait.cost > state.save.coins) {
    toast(`Not enough coins for ${bait.name}. Switched to Garden Worm.`);
    state.baitId = "worm";
  }
  synth.unlock();
  state.phase = FIGHT_PHASES.AIMING;
  state.aimStartedAt = state.time;
  renderHud();
}

function releaseCast() {
  if (state.phase !== FIGHT_PHASES.AIMING) return;
  const bait = baitById(state.baitId);
  if (bait.cost > 0) state.save.coins -= bait.cost;
  state.castPower = powerMeterAt(state.time - state.aimStartedAt);
  const quality = castQuality(state.castPower);
  state.castLuck = quality.luck;
  const spot = spotById(state.spotId);
  const landX = bobberLandingX(spot, state.castPower, gear().castPower) * SCENE.width;
  const landY = 512 + quality.depth * 92;
  state.bobber = { x: 430, y: 300, targetX: landX, targetY: landY, t: 0, dip: 0 };
  state.phase = FIGHT_PHASES.FLYING;
  state.dayLog.casts += 1;
  synth.castWhoosh();
  toast(quality.label, 2.2);
  renderHud();
}

function bobberLanded() {
  state.phase = FIGHT_PHASES.WAITING;
  const bait = baitById(state.baitId);
  const delay = biteDelaySeconds(gear(), bait, state.weather.id, Math.random);
  state.biteAt = state.time + delay;
  state.nibbleAt = state.time + delay * (0.35 + Math.random() * 0.3);
  state.shadows = [];
  const shadowCount = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < shadowCount; i += 1) {
    state.shadows.push({
      angle: Math.random() * Math.PI * 2,
      radius: 90 + Math.random() * 150,
      speed: (0.25 + Math.random() * 0.4) * (Math.random() < 0.5 ? -1 : 1),
      size: 34 + Math.random() * 42,
      fish: FISH_CATALOG[Math.floor(Math.random() * FISH_CATALOG.length)],
    });
  }
  state.particles.push(...makeSplash(state.bobber.x, state.bobber.y, 16, 0.7, Math.random));
  synth.bobberPlop();
  renderHud();
}

function fishBites() {
  const bait = baitById(state.baitId);
  const luck = Math.min(1, gear().luck + bait.luck + state.castLuck);
  state.hookedFish = rollSpecies(state.spotId, luck, phaseOfNow().nightBonus, Math.random);
  state.hookedWeight = rollWeightKg(state.hookedFish, gear().sizeBonus, Math.random);
  state.phase = FIGHT_PHASES.BITING;
  state.biteWindowEnds = state.time + hookWindowSeconds(state.hookedFish, gear());
  state.particles.push(...makeSplash(state.bobber.x, state.bobber.y, 22, 0.9, Math.random));
  synth.biteAlarm();
  renderHud();
}

function hookFish() {
  if (state.phase !== FIGHT_PHASES.BITING) return;
  state.fight = startFight(state.hookedFish, state.hookedWeight, gear());
  state.phase = FIGHT_PHASES.FIGHTING;
  state.particles.push(...makeSplash(state.bobber.x, state.bobber.y, 34, 1.25, Math.random));
  synth.splash();
  toast(`Hooked! Something ${state.hookedWeight > 3 ? "BIG" : "lively"} is on the line!`, 2.4);
  renderHud();
}

function missBite() {
  state.phase = FIGHT_PHASES.IDLE;
  state.bobber = null;
  state.shadows = [];
  state.dayLog.escaped += 1;
  toast("Too slow — it took the bait and left a story.", 2.8);
  renderHud();
}

function landFish() {
  const fish = state.hookedFish;
  const price = priceForCatch(fish, state.hookedWeight);
  const recorded = recordCatch(state.save, state.dayLog, fish, state.hookedWeight, price, clockLabel(hour()), spotById(state.spotId).name);
  state.basket.push(recorded.entry);
  const grade = fightGrade(state.fight, state.dayLog.snapped);
  state.catchCard = {
    fish, weightKg: state.hookedWeight, price,
    isNewSpecies: recorded.isNewSpecies,
    isPersonalBest: recorded.isPersonalBest,
    grade, trophy: isTrophy(fish, state.hookedWeight),
  };
  state.phase = FIGHT_PHASES.LANDED;
  state.particles.push(...makeSplash(430, 500, 42, 1.4, Math.random));
  synth.catchFanfare(fish.rarity === "epic" || fish.rarity === "legend" || fish.rarity === "rare");
  storeSave(window.localStorage, state.save);
  renderAll();
}

function loseFish(reason) {
  if (reason === "snapped") {
    state.dayLog.snapped += 1;
    synth.lineSnap();
    toast("💥 The line snapped! Ease off during surges, or buy stronger line.", 3.6);
  } else {
    state.dayLog.escaped += 1;
    toast("It slipped the hook at the last moment…", 3);
  }
  state.phase = FIGHT_PHASES.IDLE;
  state.bobber = null;
  state.fight = null;
  state.hookedFish = null;
  state.shadows = [];
  renderHud();
}

// ---------- shop actions, panels, day end ----------

function sellBasket() {
  if (state.basket.length === 0) return;
  const receipt = saleReceipt(state.order, state.basket);
  state.save.coins += receipt.total;
  state.save.totalEarned += receipt.total;
  state.basket = [];
  // The day log keeps the record; sold fish leave the basket only.
  synth.coinChime();
  toast(`Sold for 🪙 ${receipt.total}${receipt.bonus ? ` (order bonus 🪙 ${receipt.bonus})` : ""}!`, 3.4);
  storeSave(window.localStorage, state.save);
  renderAll();
}

function buyUpgrade(trackId) {
  const next = nextLevel(trackId, state.save.ownedLevels);
  if (!next || state.save.coins < next.level.cost) return;
  state.save.coins -= next.level.cost;
  state.save.ownedLevels[trackId] = next.index;
  synth.coinChime();
  toast(`Bought the ${next.level.name}!`, 3);
  storeSave(window.localStorage, state.save);
  renderAll();
}

function unlockSpot(spotId) {
  const spot = spotById(spotId);
  if (state.save.unlockedSpots.includes(spotId) || state.save.coins < spot.unlockCoins) return;
  state.save.coins -= spot.unlockCoins;
  state.save.unlockedSpots.push(spotId);
  state.spotId = spotId;
  synth.catchFanfare(false);
  toast(`🚣 ${spot.name} is open!`, 3.4);
  storeSave(window.localStorage, state.save);
  renderAll();
}

function endDay() {
  const receipt = saleReceipt(state.order, state.basket);
  state.save.coins += receipt.total;
  state.save.totalEarned += receipt.total;
  state.save.daysPlayed += 1;
  state.basket = [];
  state.daySummary = { receipt, coinsAfter: state.save.coins };
  state.phase = FIGHT_PHASES.IDLE;
  state.bobber = null;
  state.fight = null;
  storeSave(window.localStorage, state.save);
  renderAll();
}

function togglePanel(panelId) {
  if (state.catchCard || state.daySummary) return;
  state.panel = state.panel === panelId ? null : panelId;
  synth.uiTap();
  renderAll();
}

// ---------- HUD and panels (DOM) ----------

const hud = {
  day: document.getElementById("hud-day"),
  clock: document.getElementById("hud-clock"),
  coins: document.getElementById("hud-coins"),
  caught: document.getElementById("hud-caught"),
  basket: document.getElementById("hud-basket"),
  toast: document.getElementById("toast"),
  prompt: document.getElementById("action-prompt"),
  powerWrap: document.getElementById("power-wrap"),
  powerFill: document.getElementById("power-fill"),
  tensionWrap: document.getElementById("tension-wrap"),
  tensionFill: document.getElementById("tension-fill"),
  tensionLabel: document.getElementById("tension-label"),
  staminaFill: document.getElementById("stamina-fill"),
  distanceFill: document.getElementById("distance-fill"),
  panelOverlay: document.getElementById("panel-overlay"),
  panelTitle: document.getElementById("panel-title"),
  panelContent: document.getElementById("panel-content"),
  cardOverlay: document.getElementById("card-overlay"),
  spotTabs: document.getElementById("spot-tabs"),
  orderChip: document.getElementById("order-chip"),
};

function actionPromptText() {
  switch (state.phase) {
    case FIGHT_PHASES.IDLE: return "Hold SPACE / press-and-hold to cast · B shop · L logbook · A album";
    case FIGHT_PHASES.AIMING: return "Release in the green band for a perfect cast!";
    case FIGHT_PHASES.FLYING: return "…";
    case FIGHT_PHASES.WAITING: return "Watch the bobber. Fish are circling…";
    case FIGHT_PHASES.BITING: return "❗ BITE! Press SPACE / tap NOW to hook it!";
    case FIGHT_PHASES.FIGHTING: return state.fight && state.fight.surging
      ? "⚠ It is SURGING — let go of SPACE or the line snaps!"
      : "Hold SPACE to reel · let go when tension climbs into the red";
    default: return "";
  }
}

function renderHud() {
  const totals = dayTotals(state.dayLog);
  hud.day.textContent = `🏮 Day ${state.save.day}`;
  hud.clock.textContent = `${phaseOfNow().label} ${clockLabel(hour())} · ${state.weather.label}`;
  hud.coins.textContent = `🪙 ${state.save.coins}`;
  hud.caught.textContent = `🎣 Caught today: ${totals.count}`;
  hud.basket.textContent = `🧺 Basket ${state.basket.length}/${gear().basketCapacity} · worth 🪙 ${state.basket.reduce((s, e) => s + e.price, 0)}`;
  hud.orderChip.textContent = `📋 ${state.order.villager}: ${state.order.count}× ${state.order.fishName} (+🪙${state.order.bonusPerFish} each)`;
  hud.toast.textContent = state.time < state.toastUntil ? state.toast : "";
  hud.toast.style.opacity = state.time < state.toastUntil ? "1" : "0";
  hud.prompt.textContent = actionPromptText();
  hud.prompt.classList.toggle("prompt-alarm", state.phase === FIGHT_PHASES.BITING);
  hud.powerWrap.style.display = state.phase === FIGHT_PHASES.AIMING ? "block" : "none";
  hud.tensionWrap.style.display = state.phase === FIGHT_PHASES.FIGHTING ? "block" : "none";
  renderSpotTabs();
}

function renderSpotTabs() {
  hud.spotTabs.innerHTML = "";
  for (const spot of FISHING_SPOTS) {
    const unlocked = state.save.unlockedSpots.includes(spot.id);
    const tab = document.createElement("button");
    tab.className = "spot-tab" + (spot.id === state.spotId ? " spot-active" : "") + (unlocked ? "" : " spot-locked");
    tab.textContent = unlocked ? spot.name : `🔒 ${spot.name} · 🪙${spot.unlockCoins}`;
    tab.title = spot.blurb;
    tab.addEventListener("click", () => {
      if (!unlocked) { toast(`Unlock ${spot.name} in the shop (B) for 🪙 ${spot.unlockCoins}.`); return; }
      if (state.phase !== FIGHT_PHASES.IDLE) { toast("Finish this cast first."); return; }
      state.spotId = spot.id;
      synth.uiTap();
      toast(`${spot.name} — ${spot.blurb}`, 2.8);
      renderHud();
    });
    hud.spotTabs.appendChild(tab);
  }
}

function renderPanel() {
  if (!state.panel) { hud.panelOverlay.style.display = "none"; return; }
  hud.panelOverlay.style.display = "flex";
  hud.panelContent.innerHTML = "";
  if (state.panel === "shop") {
    hud.panelTitle.textContent = `🛒 Dock Shop — purse 🪙 ${state.save.coins}`;
    hud.panelContent.appendChild(buildShop(
      { save: state.save, basket: state.basket, order: state.order, receipt: saleReceipt(state.order, state.basket), selectedBait: state.baitId },
      {
        onSell: sellBasket,
        onBuyUpgrade: buyUpgrade,
        onUnlockSpot: unlockSpot,
        onSelectBait: (baitId) => { state.baitId = baitId; synth.uiTap(); renderAll(); },
      },
    ));
  } else if (state.panel === "log") {
    hud.panelTitle.textContent = "📖 Day Logbook";
    hud.panelContent.appendChild(buildLogbook(state.dayLog, state.save, state.order));
  } else if (state.panel === "album") {
    hud.panelTitle.textContent = "🐟 Species Album";
    hud.panelContent.appendChild(buildAlbum(state.save));
  } else if (state.panel === "help") {
    hud.panelTitle.textContent = "🎣 How to fish Lantern Lake";
    hud.panelContent.innerHTML = HELP_HTML;
  }
}

const HELP_HTML = `
  <div class="help-body">
    <p><b>1. Cast.</b> Hold <b>SPACE</b> (or press-and-hold the lake) and release in the green band of the power meter. A perfect cast lands over deep water where rarer fish circle.</p>
    <p><b>2. Wait.</b> Fish shadows gather around your bobber. Little dips are nibbles — wait for the big splash and the <b>BITE!</b> prompt.</p>
    <p><b>3. Hook.</b> Press SPACE fast. Rare fish give you less time; shiny lures buy patience.</p>
    <p><b>4. Fight.</b> Hold SPACE to reel, let go to ease tension. When the fish <b>surges</b>, reeling winds tension into the red and the line snaps. Land it before it drags all the line out.</p>
    <p><b>5. Sell &amp; upgrade.</b> The shop (<b>B</b>) buys your basket, sells rods, line, lures and bigger baskets, stocks bait, and unlocks the Waterfall Pool and Deep Channel. Fill the villager's daily order for a bonus.</p>
    <p><b>Keys:</b> SPACE cast / hook / reel · B shop · L logbook · A album · H help · M mute · 1–4 change spot · Esc close panel.</p>
    <p>Dusk and lantern night wake the strange fish. Rain makes everything bite. A day runs 06:00–22:00, then the basket sells itself and tomorrow begins.</p>
  </div>`;

function renderCard() {
  hud.cardOverlay.innerHTML = "";
  if (state.catchCard) {
    hud.cardOverlay.style.display = "flex";
    hud.cardOverlay.appendChild(buildCatchCard(state.catchCard, dayTotals(state.dayLog), dismissCatchCard));
  } else if (state.daySummary) {
    hud.cardOverlay.style.display = "flex";
    hud.cardOverlay.appendChild(buildDaySummary(state.dayLog, state.daySummary.receipt, state.daySummary.coinsAfter, () => startDay(state.save.day + 1)));
  } else {
    hud.cardOverlay.style.display = "none";
  }
}

function dismissCatchCard() {
  state.catchCard = null;
  state.phase = FIGHT_PHASES.IDLE;
  state.bobber = null;
  state.fight = null;
  state.hookedFish = null;
  state.shadows = [];
  synth.uiTap();
  renderAll();
}

function renderAll() {
  renderHud();
  renderPanel();
  renderCard();
}

// ---------- per-frame update ----------

function update(dt) {
  state.time += dt;
  state.particles = stepParticles(state.particles, dt);

  if (!state.shotMode && !state.panel && !state.catchCard && !state.daySummary) {
    state.dayProgress += dt / DAY_LENGTH_SECONDS;
    if (state.dayProgress >= 1) { endDay(); return; }
  }

  state.ambienceTimer -= dt;
  if (state.ambienceTimer <= 0) {
    state.ambienceTimer = 6;
    scheduleAmbience(synth, phaseOfNow().id, state.weather.id, Math.random);
  }

  if (state.phase === FIGHT_PHASES.AIMING) {
    hud.powerFill.style.width = `${powerMeterAt(state.time - state.aimStartedAt) * 100}%`;
  }
  if (state.phase === FIGHT_PHASES.FLYING && state.bobber) {
    state.bobber.t += dt * 1.9;
    const t = Math.min(1, state.bobber.t);
    state.bobber.x = 430 + (state.bobber.targetX - 430) * t;
    state.bobber.y = 300 + (state.bobber.targetY - 300) * t - Math.sin(t * Math.PI) * 150;
    if (t >= 1) bobberLanded();
  }
  if (state.phase === FIGHT_PHASES.WAITING) {
    for (const shadow of state.shadows) {
      shadow.angle += shadow.speed * dt;
      shadow.radius = Math.max(46, shadow.radius - dt * 9);
    }
    if (state.bobber) {
      const nibble = state.time > state.nibbleAt && state.time < state.nibbleAt + 0.5;
      state.bobber.dip = nibble ? 0.45 : Math.max(0, state.bobber.dip - dt * 3);
      if (nibble && !state.nibblePlayed) { synth.nibbleTick(); state.nibblePlayed = true; }
    }
    if (state.time >= state.biteAt) fishBites();
  }
  if (state.phase === FIGHT_PHASES.BITING) {
    if (state.bobber) state.bobber.dip = 1;
    if (state.time > state.biteWindowEnds) missBite();
  }
  if (state.phase === FIGHT_PHASES.FIGHTING && state.fight) {
    const result = stepFight(state.fight, state.hookedFish, gear(), state.reeling, dt, Math.random);
    if (state.reeling) {
      state.reelClickTimer -= dt;
      if (state.reelClickTimer <= 0) { state.reelClickTimer = 0.09; synth.reelClick(); }
      if (Math.random() < dt * 7) {
        const fishPos = fightFishPosition();
        state.particles.push(...makeSplash(fishPos.x, Math.min(fishPos.y + 30, 640), 5, 0.8, Math.random));
      }
    }
    const zone = tensionZone(state.fight.tension);
    hud.tensionFill.style.width = `${Math.min(100, state.fight.tension * 100)}%`;
    hud.tensionFill.style.background = zone.colour;
    hud.tensionLabel.textContent = state.fight.surging ? "⚠ SURGE! Let go!" : `Line tension — ${zone.label}`;
    hud.staminaFill.style.width = `${Math.max(0, Math.min(100, state.fight.stamina * 100))}%`;
    hud.distanceFill.style.width = `${Math.max(0, 100 - state.fight.distance * 100)}%`;
    if (result === "landed") landFish();
    else if (result === "snapped" || result === "escaped") loseFish(result);
    else renderHudPromptOnly();
  }
  if (state.toast && state.time >= state.toastUntil) renderHud();
}

let lastPrompt = "";
function renderHudPromptOnly() {
  const prompt = actionPromptText();
  if (prompt !== lastPrompt) { lastPrompt = prompt; hud.prompt.textContent = prompt; }
}

// Where the fighting fish is: distance maps from the dock out to the
// bobber water, and it leaps clear when it surges.
function fightFishPosition() {
  const fight = state.fight;
  const baseX = 470 + fight.distance * 470;
  const surfaceY = 545 + fight.distance * 60;
  const leap = fight.surging ? Math.abs(Math.sin(state.time * 3.4)) * 118 : Math.abs(Math.sin(state.time * 2.2)) * 26;
  return { x: baseX, y: surfaceY - leap, surfaceY, leaping: leap > 55 };
}

// ---------- drawing the frame ----------

function draw() {
  const phaseId = phaseOfNow().id;
  drawSky(ctx, phaseId, hour(), state.time);
  drawHillsAndForest(ctx, phaseId);
  drawWater(ctx, phaseId, hour(), state.time, state.weather.id);
  drawSpotDressing(ctx, state.spotId, phaseId, state.time);

  // Fish shadows circling the bobber while waiting.
  if ((state.phase === FIGHT_PHASES.WAITING || state.phase === FIGHT_PHASES.BITING) && state.bobber) {
    for (const shadow of state.shadows) {
      const sx = state.bobber.x + Math.cos(shadow.angle) * shadow.radius;
      const sy = state.bobber.y + 26 + Math.sin(shadow.angle) * shadow.radius * 0.24;
      const heading = shadow.angle + (shadow.speed > 0 ? Math.PI / 2 : -Math.PI / 2);
      drawFishPortrait(ctx, shadow.fish, sx, sy, shadow.size, Math.sin(heading) * 0.22, Math.cos(heading) < 0, true);
    }
  }

  const fighting = state.phase === FIGHT_PHASES.FIGHTING && state.fight;
  const lean = fighting ? -0.05 - state.fight.tension * 0.09 : state.phase === FIGHT_PHASES.AIMING ? -0.07 : 0.015;
  const hand = drawDockAndAngler(ctx, phaseId, state.time, { lean, basketCount: state.basket.length });

  let lineEnd = null;
  let taut = false;
  let bend = 0.06;
  let tipAngle = -0.62;
  if (state.phase === FIGHT_PHASES.AIMING) {
    tipAngle = -0.62 - powerMeterAt(state.time - state.aimStartedAt) * 0.55;
    bend = 0.3;
  }
  if (state.bobber && state.phase !== FIGHT_PHASES.FIGHTING && state.phase !== FIGHT_PHASES.LANDED) {
    lineEnd = { x: state.bobber.x, y: state.bobber.y - 14 };
    tipAngle = -0.5;
    bend = 0.1;
  }
  let fishPos = null;
  if (fighting) {
    fishPos = fightFishPosition();
    lineEnd = { x: fishPos.x + 26, y: fishPos.y - 6 };
    taut = true;
    bend = 0.35 + state.fight.tension * 0.75;
    tipAngle = -0.58;
    // Splash ring where the fish breaks the surface.
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 2.4;
    const ringR = 34 + Math.sin(state.time * 6) * 9;
    ctx.beginPath(); ctx.ellipse(fishPos.x, fishPos.surfaceY + 8, ringR * 1.7, ringR * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
  }
  drawRodAndLine(ctx, hand, tipAngle, bend, lineEnd, taut);

  if (state.bobber && (state.phase === FIGHT_PHASES.WAITING || state.phase === FIGHT_PHASES.BITING)) {
    drawBobber(ctx, state.bobber.x, state.bobber.y, state.bobber.dip, state.time);
    if (state.phase === FIGHT_PHASES.BITING) {
      ctx.fillStyle = "#ff6b5e";
      ctx.font = "900 54px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(20,16,12,0.85)";
      ctx.lineWidth = 7;
      const bounce = Math.abs(Math.sin(state.time * 9)) * 12;
      ctx.strokeText("!", state.bobber.x, state.bobber.y - 58 - bounce);
      ctx.fillText("!", state.bobber.x, state.bobber.y - 58 - bounce);
    }
  }
  if (state.phase === FIGHT_PHASES.FLYING && state.bobber) {
    ctx.fillStyle = "#e4572e";
    ctx.beginPath(); ctx.arc(state.bobber.x, state.bobber.y, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(state.bobber.x, state.bobber.y + 3, 5.5, 0, Math.PI); ctx.fill();
  }
  if (fighting && fishPos) {
    const size = 62 + Math.min(68, state.hookedWeight * 6);
    const angle = state.fight.surging ? -0.42 + Math.sin(state.time * 5.2) * 0.3 : Math.sin(state.time * 3.1) * 0.24;
    drawFishPortrait(ctx, state.hookedFish, fishPos.x, fishPos.y, size, angle, true, false);
    if (fishPos.leaping) {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.font = "700 21px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.hookedFish.name + "!", fishPos.x, fishPos.y - size * 0.72);
    }
  }
  drawSplashParticles(ctx, state.particles);
  drawDriftingMotes(ctx, phaseId, state.time);
}

function frame(now) {
  const dt = state.shotMode ? 0 : Math.min(0.05, (now - state.lastFrame) / 1000);
  state.lastFrame = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---------- input ----------

function pressAction() {
  synth.unlock();
  if (state.catchCard) { dismissCatchCard(); return; }
  if (state.daySummary) { startDay(state.save.day + 1); return; }
  if (state.panel) return;
  if (state.phase === FIGHT_PHASES.IDLE) beginAim();
  else if (state.phase === FIGHT_PHASES.BITING) hookFish();
  else if (state.phase === FIGHT_PHASES.FIGHTING) state.reeling = true;
}

function releaseAction() {
  if (state.phase === FIGHT_PHASES.AIMING) releaseCast();
  state.reeling = false;
}

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === " ") { event.preventDefault(); pressAction(); }
  else if (key === "b") togglePanel("shop");
  else if (key === "l") togglePanel("log");
  else if (key === "a") togglePanel("album");
  else if (key === "h") togglePanel("help");
  else if (key === "m") { synth.setMuted(!synth.isMuted()); toast(synth.isMuted() ? "🔇 Sound off" : "🔊 Sound on", 1.6); }
  else if (key === "escape") { state.panel = null; renderAll(); }
  else if (["1", "2", "3", "4"].includes(key)) {
    const spot = FISHING_SPOTS[Number(key) - 1];
    if (state.save.unlockedSpots.includes(spot.id) && state.phase === FIGHT_PHASES.IDLE) {
      state.spotId = spot.id;
      renderHud();
    }
  }
});
window.addEventListener("keyup", (event) => {
  if (event.key === " ") releaseAction();
});
canvas.addEventListener("pointerdown", (event) => { event.preventDefault(); pressAction(); });
window.addEventListener("pointerup", releaseAction);

document.getElementById("btn-shop").addEventListener("click", () => togglePanel("shop"));
document.getElementById("btn-log").addEventListener("click", () => togglePanel("log"));
document.getElementById("btn-album").addEventListener("click", () => togglePanel("album"));
document.getElementById("btn-help").addEventListener("click", () => togglePanel("help"));
document.getElementById("btn-sound").addEventListener("click", () => {
  synth.setMuted(!synth.isMuted());
  document.getElementById("btn-sound").textContent = synth.isMuted() ? "🔇" : "🔊";
});
document.getElementById("panel-close").addEventListener("click", () => { state.panel = null; renderAll(); });

// ---------- staged screenshot states (?shot=1..4) ----------
// Real game states, seeded deterministically, so the store screenshots
// show exactly what a player sees: the fight, the logbook, the shop,
// and a dawn cast at the waterfall.

function seedBasket(entries) {
  state.basket = entries;
  state.dayLog.entries = [...entries];
}

function entry(fishId, weightKg, clock, spot) {
  const fish = FISH_CATALOG.find((f) => f.id === fishId);
  return { fishId, name: fish.name, rarity: fish.rarity, weightKg, price: priceForCatch(fish, weightKg), clock, spot };
}

function stageShot(shot) {
  state.save = {
    ...state.save, day: 6, coins: 486, totalCaught: 41, totalEarned: 1930,
    ownedLevels: { rod: 1, line: 1, lure: 1, basket: 1 },
    unlockedSpots: ["dock", "reeds", "falls"],
    album: Object.fromEntries(FISH_CATALOG.slice(0, 14).map((f, i) => [f.id, { count: 1 + (i % 4), bestKg: Math.round((f.minKg + (f.maxKg - f.minKg) * 0.55) * 100) / 100 }])),
    bestCatch: { name: "Captain Whisker", weightKg: 8.4, day: 4 },
  };
  startDay(6, 0.78);
  state.weather = { id: "clear", label: "Clear sky" };
  const todays = [
    entry("dock-perch", 0.82, "07:12", "Lantern Dock"),
    entry("silver-dace", 0.44, "08:03", "Lantern Dock"),
    entry("koi-postman", 2.9, "09:47", "Whisper Reeds"),
    entry("amber-trout", 1.62, "11:20", "Waterfall Pool"),
    entry("reed-carp", 1.95, "13:05", "Whisper Reeds"),
    entry("lantern-guppy", 0.14, "17:38", "Lantern Dock"),
    entry("tide-bass", 3.7, "18:41", "Lantern Dock"),
  ];
  seedBasket(todays);
  state.dayLog.casts = 11;
  state.dayLog.escaped = 2;
  state.dayLog.snapped = 1;

  if (shot === "1") {
    // Cover: dusk, a Captain Whisker leaping on a tight line.
    state.spotId = "dock";
    state.dayProgress = 0.82;
    state.hookedFish = FISH_CATALOG.find((f) => f.id === "captain-whisker");
    state.hookedWeight = 7.6;
    state.fight = { ...startFight(state.hookedFish, 7.6, gear()), distance: 0.52, stamina: 0.46, tension: 0.71, surging: true, seconds: 11 };
    state.phase = FIGHT_PHASES.FIGHTING;
    state.time = 40.2;
    state.particles = makeSplash(714, 600, 46, 1.35, seededRandom(7));
    toast("Captain Whisker is surging — ease off the reel!", 99);
  } else if (shot === "2") {
    state.spotId = "dock";
    state.dayProgress = 0.84;
    state.panel = "log";
    state.time = 12;
  } else if (shot === "3") {
    state.spotId = "reeds";
    state.dayProgress = 0.42;
    state.panel = "shop";
    state.time = 9;
  } else if (shot === "4") {
    // Dawn at the waterfall pool, bobber out, shadows circling.
    state.spotId = "falls";
    state.dayProgress = 0.07;
    state.phase = FIGHT_PHASES.WAITING;
    state.bobber = { x: 842, y: 566, targetX: 842, targetY: 566, t: 1, dip: 0.2 };
    state.biteAt = 1e9;
    state.nibbleAt = 1e9;
    state.time = 22.5;
    state.shadows = [
      { angle: 0.6, radius: 120, speed: 0.3, size: 58, fish: FISH_CATALOG.find((f) => f.id === "ember-salmon") },
      { angle: 2.7, radius: 86, speed: -0.4, size: 44, fish: FISH_CATALOG.find((f) => f.id === "amber-trout") },
      { angle: 4.4, radius: 158, speed: 0.22, size: 70, fish: FISH_CATALOG.find((f) => f.id === "prism-trout") },
    ];
    toast("Dawn at the Waterfall Pool — something is circling…", 99);
  }
  renderAll();
  if (state.phase === FIGHT_PHASES.FIGHTING) {
    hud.tensionFill.style.width = "71%";
    hud.tensionFill.style.background = "#f2b04e";
    hud.tensionLabel.textContent = "⚠ SURGE! Let go!";
    hud.staminaFill.style.width = "46%";
    hud.distanceFill.style.width = "48%";
  }
}

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value / 2147483648;
  };
}

// ---------- boot ----------

if (state.shotMode) {
  stageShot(state.shotMode);
} else {
  startDay(state.save.day, 0.04);
  toast("🏮 Welcome to Lantern Lake! Hold SPACE to cast. Press H for help.", 5);
}
requestAnimationFrame(frame);

// Exposed for the headless sanity checks and curious players alike.
window.LanternLake = { state, startDay, beginAim, releaseCast, hookFish, rarityOf, formatWeight };
