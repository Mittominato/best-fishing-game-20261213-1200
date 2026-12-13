// DOM panels and cards: the shop shelf, the day logbook, the species
// album, the catch card and the end-of-day summary. The canvas shows
// the lake; these show what the day was worth.

import { FISH_CATALOG, FISHING_SPOTS, formatWeight, rarityOf, catalogProgress } from "./fish-catalog.js";
import { UPGRADE_TRACKS, BAITS, currentLevel, nextLevel, basketValue, basketWeightKg, orderProgress } from "./economy-and-shop.js";
import { dayTotals, dayVerdict } from "./day-log.js";
import { drawFishPortrait } from "./water-scene.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function fishPortraitCanvas(fish, width, height, silhouette) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.className = "fish-portrait";
  const ctx = canvas.getContext("2d");
  drawFishPortrait(ctx, fish, width / 2, height / 2, Math.min(width, height) * 0.62, 0, false, silhouette);
  return canvas;
}

export function rarityStars(fish) {
  const tier = rarityOf(fish);
  return "★".repeat(tier.stars) + "☆".repeat(5 - tier.stars);
}

// The catch card: the moment a fish lands, with its weight, its price,
// whether it is new to the album, and the running day total.
export function buildCatchCard(catchInfo, totals, onKeep) {
  const { fish, weightKg, price, isNewSpecies, isPersonalBest, grade, trophy } = catchInfo;
  const card = el("div", "catch-card");
  const tier = rarityOf(fish);
  card.style.setProperty("--rarity", tier.colour);

  const banner = el("div", "catch-banner", trophy ? "🏆 Trophy catch!" : isNewSpecies ? "✨ New species!" : "🎣 Caught!");
  card.appendChild(banner);
  card.appendChild(fishPortraitCanvas(fish, 340, 150, false));
  card.appendChild(el("div", "catch-name", fish.name));
  card.appendChild(el("div", "catch-stars", `${rarityStars(fish)}  ${tier.label}`));
  const stats = el("div", "catch-stats");
  stats.appendChild(el("span", "", `⚖ ${formatWeight(weightKg)}`));
  stats.appendChild(el("span", "catch-price", `🪙 ${price} coins`));
  stats.appendChild(el("span", "", grade));
  card.appendChild(stats);
  card.appendChild(el("div", "catch-note", `“${fish.note}”`));
  if (isPersonalBest) card.appendChild(el("div", "catch-best", "Your heaviest fish ever!"));
  card.appendChild(el("div", "catch-day-total", `Today: ${totals.count} fish · basket worth 🪙 ${totals.value}`));
  const keep = el("button", "big-button keep-button", "Into the basket  (Space)");
  keep.addEventListener("click", onKeep);
  card.appendChild(keep);
  return card;
}

// The logbook: every catch today, in order, with the day's worth.
export function buildLogbook(dayLog, save, order) {
  const wrap = el("div", "panel-body");
  const totals = dayTotals(dayLog);
  const head = el("div", "panel-summary");
  head.appendChild(el("div", "summary-big", `Day ${dayLog.day} — ${totals.count} fish caught`));
  head.appendChild(el("div", "summary-line", `Basket worth 🪙 ${totals.value} · ${formatWeight(totals.weightKg)} of fish · ${totals.species} species today`));
  head.appendChild(el("div", "summary-line dim", `${dayLog.casts} casts · ${dayLog.escaped} escaped · ${dayLog.snapped} lines snapped`));
  wrap.appendChild(head);

  if (dayLog.entries.length === 0) {
    wrap.appendChild(el("div", "empty-note", "No fish yet today. The lake is waiting — cast a line!"));
  } else {
    const table = el("div", "log-table");
    const header = el("div", "log-row log-header");
    for (const label of ["Time", "Fish", "Weight", "Spot", "Worth"]) header.appendChild(el("span", "", label));
    table.appendChild(header);
    for (const entry of [...dayLog.entries].reverse()) {
      const row = el("div", "log-row");
      row.appendChild(el("span", "dim", entry.clock));
      const nameCell = el("span", "log-fish-name", entry.name);
      nameCell.style.color = rarityOf({ rarity: entry.rarity }).colour;
      row.appendChild(nameCell);
      row.appendChild(el("span", "", formatWeight(entry.weightKg)));
      row.appendChild(el("span", "dim", entry.spot));
      row.appendChild(el("span", "log-price", `🪙 ${entry.price}`));
      table.appendChild(row);
    }
    const foot = el("div", "log-row log-footer");
    foot.appendChild(el("span", "", ""));
    foot.appendChild(el("span", "", "Day's worth"));
    foot.appendChild(el("span", "", formatWeight(totals.weightKg)));
    foot.appendChild(el("span", "", ""));
    foot.appendChild(el("span", "log-price", `🪙 ${totals.value}`));
    table.appendChild(foot);
    wrap.appendChild(table);
  }

  const orderLine = el("div", "order-line");
  const progress = orderProgress(order, dayLog.entries);
  orderLine.textContent = `📋 ${order.villager}: ${order.count}× ${order.fishName} (+🪙${order.bonusPerFish} each) — ${progress.have}/${progress.need} in basket${progress.done ? " ✓" : ""}`;
  wrap.appendChild(orderLine);
  if (save.bestCatch) {
    wrap.appendChild(el("div", "summary-line dim", `Heaviest ever: ${save.bestCatch.name}, ${formatWeight(save.bestCatch.weightKg)} (Day ${save.bestCatch.day})`));
  }
  return wrap;
}

// The shop: sell the basket, buy gear levels, stock bait, unlock spots.
export function buildShop(state, actions) {
  const { save, basket, order, receipt, selectedBait } = state;
  const wrap = el("div", "panel-body");

  const sellBox = el("div", "sell-box");
  const sellText = el("div", "sell-text");
  sellText.appendChild(el("div", "summary-big", `🧺 Basket: ${basket.length} fish · ${formatWeight(basketWeightKg(basket))}`));
  sellText.appendChild(el("div", "summary-line", basket.length
    ? `Worth 🪙 ${receipt.base}${receipt.bonus ? ` + order bonus 🪙 ${receipt.bonus}` : ""} = 🪙 ${receipt.total}`
    : "Empty. Catch something first!"));
  sellText.appendChild(el("div", "summary-line dim", `📋 ${order.villager} wants ${order.count}× ${order.fishName} (+🪙${order.bonusPerFish} each)`));
  sellBox.appendChild(sellText);
  const sellButton = el("button", "big-button sell-button", basket.length ? `Sell all for 🪙 ${receipt.total}` : "Sell all");
  sellButton.disabled = basket.length === 0;
  sellButton.addEventListener("click", actions.onSell);
  sellBox.appendChild(sellButton);
  wrap.appendChild(sellBox);

  wrap.appendChild(el("div", "shop-heading", "Gear upgrades"));
  const grid = el("div", "shop-grid");
  for (const track of UPGRADE_TRACKS) {
    const owned = currentLevel(track.id, save.ownedLevels);
    const next = nextLevel(track.id, save.ownedLevels);
    const card = el("div", "shop-card");
    card.appendChild(el("div", "shop-card-title", `${track.name} · Lv ${owned.index + 1}`));
    card.appendChild(el("div", "shop-card-now", owned.level.name));
    card.appendChild(el("div", "shop-card-blurb", track.blurb));
    const pips = el("div", "level-pips");
    track.levels.forEach((level, i) => {
      pips.appendChild(el("span", i <= owned.index ? "pip pip-on" : "pip", "●"));
    });
    card.appendChild(pips);
    if (next) {
      const buy = el("button", "buy-button", `${next.level.name} — 🪙 ${next.level.cost}`);
      buy.disabled = save.coins < next.level.cost;
      buy.addEventListener("click", () => actions.onBuyUpgrade(track.id));
      card.appendChild(buy);
    } else {
      card.appendChild(el("div", "maxed", "Best in the village ★"));
    }
    grid.appendChild(card);
  }
  wrap.appendChild(grid);

  wrap.appendChild(el("div", "shop-heading", "Bait for the next cast"));
  const baitRow = el("div", "bait-row");
  for (const bait of BAITS) {
    const chip = el("button", bait.id === selectedBait ? "bait-chip bait-selected" : "bait-chip");
    chip.appendChild(el("span", "bait-name", bait.name));
    chip.appendChild(el("span", "bait-cost", bait.cost ? `🪙 ${bait.cost}` : "Free"));
    chip.appendChild(el("span", "bait-blurb", bait.blurb));
    chip.addEventListener("click", () => actions.onSelectBait(bait.id));
    baitRow.appendChild(chip);
  }
  wrap.appendChild(baitRow);

  wrap.appendChild(el("div", "shop-heading", "Fishing spots"));
  const spotRow = el("div", "spot-row");
  for (const spot of FISHING_SPOTS) {
    const unlocked = save.unlockedSpots.includes(spot.id);
    const card = el("div", "spot-card");
    card.appendChild(el("div", "shop-card-title", spot.name));
    card.appendChild(el("div", "shop-card-blurb", spot.blurb));
    if (unlocked) card.appendChild(el("div", "maxed", "Open ✓"));
    else {
      const buy = el("button", "buy-button", `Unlock — 🪙 ${spot.unlockCoins}`);
      buy.disabled = save.coins < spot.unlockCoins;
      buy.addEventListener("click", () => actions.onUnlockSpot(spot.id));
      card.appendChild(buy);
    }
    spotRow.appendChild(card);
  }
  wrap.appendChild(spotRow);
  return wrap;
}

// The album: every species, found ones in colour with your best weight,
// missing ones as silhouettes with a hint about where they live.
export function buildAlbum(save) {
  const wrap = el("div", "panel-body");
  const progress = catalogProgress(Object.keys(save.album));
  wrap.appendChild(el("div", "summary-big", `Species album — ${progress.found} of ${progress.total} found`));
  wrap.appendChild(el("div", "summary-line dim", "Rarer fish bite at dusk and lantern night, and love shiny lures."));
  const grid = el("div", "album-grid");
  for (const fish of FISH_CATALOG) {
    const record = save.album[fish.id];
    const cell = el("div", record ? "album-cell" : "album-cell album-missing");
    cell.appendChild(fishPortraitCanvas(fish, 150, 74, !record));
    cell.appendChild(el("div", "album-name", record ? fish.name : "???"));
    const tier = rarityOf(fish);
    const stars = el("div", "album-stars", rarityStars(fish));
    stars.style.color = tier.colour;
    cell.appendChild(stars);
    cell.appendChild(el("div", "album-meta", record
      ? `×${record.count} · best ${formatWeight(record.bestKg)}`
      : fish.spots.map((s) => FISHING_SPOTS.find((spot) => spot.id === s).name).join(" · ")));
    grid.appendChild(cell);
  }
  wrap.appendChild(grid);
  return wrap;
}

// End of day: the lanterns come on, the basket is sold, tomorrow waits.
export function buildDaySummary(dayLog, receipt, coinsAfter, onNextDay) {
  const totals = dayTotals(dayLog);
  const card = el("div", "catch-card day-summary-card");
  card.appendChild(el("div", "catch-banner", `🏮 Day ${dayLog.day} is done`));
  card.appendChild(el("div", "summary-big", `${totals.count} fish · ${formatWeight(totals.weightKg)}`));
  if (totals.heaviest) {
    card.appendChild(el("div", "summary-line", `Heaviest: ${totals.heaviest.name} at ${formatWeight(totals.heaviest.weightKg)}`));
  }
  card.appendChild(el("div", "summary-line", `Basket sold for 🪙 ${receipt.total}${receipt.bonus ? ` (including 🪙 ${receipt.bonus} order bonus)` : ""}`));
  card.appendChild(el("div", "summary-line", `Purse: 🪙 ${coinsAfter} coins`));
  card.appendChild(el("div", "catch-note", dayVerdict(totals)));
  const next = el("button", "big-button keep-button", "Sleep, then fish Day " + (dayLog.day + 1) + "  (Space)");
  next.addEventListener("click", onNextDay);
  card.appendChild(next);
  return card;
}

export function basketSummaryLine(basket) {
  return `${basket.length} fish · 🪙 ${basketValue(basket)}`;
}
