// The lake itself, drawn fresh every frame on canvas: sky by the hour,
// layered hills and pines, the lantern dock, reeds, waterfall, deep
// channel buoy, living water, fish shadows, the angler, rod and line.
// Everything is vector shapes in code — no image files at all.

export const SCENE = { width: 1280, height: 720, horizonY: 392, dockEndX: 352, dockY: 468 };

const SKY_STOPS = {
  dawn: ["#2c3e63", "#7d5a7e", "#e8906f", "#ffd9a0"],
  morning: ["#5aa7d6", "#9fd3e8", "#d8f0e8", "#fdf3d0"],
  midday: ["#3f96d8", "#8fd0f0", "#cdeef5", "#fff8dc"],
  afternoon: ["#4a8fc4", "#a8c8e0", "#f2d9a8", "#ffe9c0"],
  dusk: ["#2a2f5a", "#6b4a7d", "#d96b6b", "#ffb347"],
  night: ["#0d1530", "#1c2a52", "#2e4470", "#4a5a8c"],
};

function lerp(a, b, t) { return a + (b - a) * t; }

function hexMix(hexA, hexB, t) {
  const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = parse(hexA); const b = parse(hexB);
  const mixed = a.map((v, i) => Math.round(lerp(v, b[i], t)));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

export function skyPalette(phaseId) {
  return SKY_STOPS[phaseId] || SKY_STOPS.morning;
}

export function drawSky(ctx, phaseId, hour, time) {
  const stops = skyPalette(phaseId);
  const grad = ctx.createLinearGradient(0, 0, 0, SCENE.horizonY + 30);
  stops.forEach((colour, i) => grad.addColorStop(i / (stops.length - 1), colour));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE.width, SCENE.horizonY + 30);

  // Sun arcs across the day; the moon takes the night shift.
  const dayT = Math.min(1, Math.max(0, (hour - 6) / 14));
  if (hour < 20.4) {
    const sunX = lerp(150, 1130, dayT);
    const sunY = 330 - Math.sin(dayT * Math.PI) * 235;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    glow.addColorStop(0, "rgba(255,236,180,0.95)");
    glow.addColorStop(0.25, "rgba(255,200,110,0.45)");
    glow.addColorStop(1, "rgba(255,190,100,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = "#f4f0dc";
    ctx.beginPath(); ctx.arc(1058, 108, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = skyPalette(phaseId)[0];
    ctx.beginPath(); ctx.arc(1074, 98, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 173) % SCENE.width;
      const y = (i * 97) % 300;
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.4 + i));
      ctx.globalAlpha = twinkle;
      ctx.fillRect(x, y, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
  }

  // Slow clouds, tinted by the hour.
  ctx.fillStyle = phaseId === "night" ? "rgba(40,52,92,0.75)" : "rgba(255,255,255,0.82)";
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 263 + time * (6 + i * 2)) % 1500) - 110;
    const cy = 58 + (i % 3) * 52;
    const s = 0.75 + (i % 3) * 0.28;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 6, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 8, 46 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function pineTree(ctx, x, baseY, height, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x - 3, baseY - height * 0.18, 6, height * 0.18);
  for (let tier = 0; tier < 3; tier += 1) {
    const w = height * (0.46 - tier * 0.11);
    const y = baseY - height * (0.14 + tier * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x, y - height * 0.4);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawHillsAndForest(ctx, phaseId) {
  const dark = phaseId === "night" || phaseId === "dusk" || phaseId === "dawn";
  const far = dark ? "#33406b" : "#7fa8a0";
  const near = dark ? "#1e2a47" : "#4a7d63";
  ctx.fillStyle = far;
  ctx.beginPath();
  ctx.moveTo(0, SCENE.horizonY);
  ctx.quadraticCurveTo(240, 210, 520, 330);
  ctx.quadraticCurveTo(760, 190, 1010, 315);
  ctx.quadraticCurveTo(1170, 255, 1280, 330);
  ctx.lineTo(1280, SCENE.horizonY);
  ctx.closePath(); ctx.fill();
  // Snowy cap on the far peak.
  ctx.fillStyle = dark ? "rgba(220,228,250,0.85)" : "rgba(255,255,255,0.95)";
  ctx.beginPath();
  ctx.moveTo(716, 232); ctx.quadraticCurveTo(760, 192, 806, 234);
  ctx.quadraticCurveTo(782, 224, 760, 240); ctx.quadraticCurveTo(738, 226, 716, 232);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = near;
  ctx.beginPath();
  ctx.moveTo(0, SCENE.horizonY + 6);
  ctx.quadraticCurveTo(300, 300, 640, 378);
  ctx.quadraticCurveTo(980, 305, 1280, 372);
  ctx.lineTo(1280, SCENE.horizonY + 6);
  ctx.closePath(); ctx.fill();

  const pine = dark ? "#14213a" : "#2e5d43";
  for (let i = 0; i < 46; i += 1) {
    const x = (i * 61) % 1300 - 10;
    const ridgeY = 386 - Math.abs(Math.sin(i * 1.7)) * 46 - (i % 5) * 4;
    pineTree(ctx, x, ridgeY + 14, 44 + ((i * 37) % 52), pine);
  }
}

export function drawWater(ctx, phaseId, hour, time, weatherId) {
  const palettes = {
    dawn: ["#7d6a8c", "#4a5a86", "#2e3d63"],
    morning: ["#7fc7d9", "#3f96b8", "#256b8c"],
    midday: ["#8fd8e8", "#45a8cc", "#2a7ba8"],
    afternoon: ["#7fb8c9", "#3f8cab", "#2a6784"],
    dusk: ["#8c5a7d", "#4a4a86", "#2a3463"],
    night: ["#2e4470", "#1c2f55", "#101f3d"],
  };
  const stops = palettes[phaseId] || palettes.morning;
  const grad = ctx.createLinearGradient(0, SCENE.horizonY, 0, SCENE.height);
  stops.forEach((colour, i) => grad.addColorStop(i / (stops.length - 1), colour));
  ctx.fillStyle = grad;
  ctx.fillRect(0, SCENE.horizonY, SCENE.width, SCENE.height - SCENE.horizonY);

  // Sun / moon glitter path.
  const glitterX = hour < 20.4 ? lerp(150, 1130, Math.min(1, Math.max(0, (hour - 6) / 14))) : 1058;
  ctx.fillStyle = phaseId === "night" ? "rgba(220,232,255,0.5)" : "rgba(255,226,160,0.55)";
  for (let i = 0; i < 46; i += 1) {
    const y = SCENE.horizonY + 8 + i * 7;
    const spread = 14 + i * 2.6;
    const wobble = Math.sin(time * 2.2 + i * 1.9) * spread * 0.45;
    const w = 12 + ((i * 29) % 34) * (0.5 + i / 60);
    ctx.globalAlpha = 0.16 + 0.5 * Math.abs(Math.sin(time * 1.7 + i * 2.3));
    ctx.beginPath();
    ctx.ellipse(glitterX + wobble, y, w, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Gentle wave strokes everywhere else.
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let row = 0; row < 9; row += 1) {
    const y = SCENE.horizonY + 26 + row * 34;
    for (let i = 0; i < 11; i += 1) {
      const x = ((i * 137 + row * 61 + Math.sin(time * 0.9 + row + i) * 14) % 1330) - 25;
      const len = 26 + ((i * 41 + row * 17) % 42);
      ctx.globalAlpha = 0.1 + row * 0.035;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y - 3.5, x + len, y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  if (weatherId === "rain") {
    ctx.strokeStyle = "rgba(210,230,250,0.5)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 149 + time * 340) % 1340 - 30;
      const y = (i * 211 + time * 560) % 740;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 22; i += 1) {
      const x = (i * 197) % 1260 + 10;
      const y = SCENE.horizonY + 30 + ((i * 83) % 280);
      const r = 3 + ((time * 22 + i * 7) % 9);
      ctx.globalAlpha = 1 - r / 13;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (weatherId === "mist") {
    ctx.fillStyle = "rgba(240,246,250,0.20)";
    for (let i = 0; i < 5; i += 1) {
      const y = SCENE.horizonY - 26 + i * 34;
      const x = Math.sin(time * 0.16 + i * 2) * 60;
      ctx.beginPath(); ctx.ellipse(640 + x, y, 760, 20, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawSpotDressing(ctx, spotId, phaseId, time) {
  const dark = phaseId === "night" || phaseId === "dusk";
  if (spotId === "reeds") {
    for (let clump = 0; clump < 9; clump += 1) {
      const baseX = 470 + clump * 92 + ((clump * 37) % 30);
      for (let blade = 0; blade < 7; blade += 1) {
        const x = baseX + blade * 7 - 20;
        const h = 92 + ((clump * 31 + blade * 47) % 78);
        const sway = Math.sin(time * 1.3 + clump + blade * 0.7) * 7;
        ctx.strokeStyle = dark ? "#1e4636" : "#3d7a4e";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(x, 560);
        ctx.quadraticCurveTo(x + sway * 0.4, 560 - h * 0.6, x + sway, 560 - h);
        ctx.stroke();
        if (blade % 3 === 0) {
          ctx.fillStyle = "#7d5a33";
          ctx.beginPath(); ctx.ellipse(x + sway, 560 - h - 8, 5, 15, sway * 0.02, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    // Lily pads with one brave flower.
    for (let i = 0; i < 8; i += 1) {
      const x = 520 + i * 96 + ((i * 53) % 40);
      const y = 596 + ((i * 71) % 70);
      ctx.fillStyle = dark ? "#24503c" : "#4a9464";
      ctx.beginPath(); ctx.ellipse(x, y, 30, 10, 0, 0.25, Math.PI * 2 - 0.25); ctx.fill();
    }
    ctx.fillStyle = "#f7a8c4";
    for (let petal = 0; petal < 5; petal += 1) {
      const angle = (petal / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(712 + Math.cos(angle) * 8, 622 + Math.sin(angle) * 4, 8, 5, angle, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.arc(712, 622, 5, 0, Math.PI * 2); ctx.fill();
  }
  if (spotId === "falls") {
    // Cliff and falling water on the right.
    ctx.fillStyle = dark ? "#2a3350" : "#6b7d8c";
    ctx.beginPath();
    ctx.moveTo(1020, 720); ctx.lineTo(1052, 300); ctx.quadraticCurveTo(1150, 238, 1280, 268);
    ctx.lineTo(1280, 720); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark ? "#1e2742" : "#55697a";
    ctx.beginPath();
    ctx.moveTo(1108, 720); ctx.lineTo(1128, 330); ctx.quadraticCurveTo(1200, 290, 1280, 316);
    ctx.lineTo(1280, 720); ctx.closePath(); ctx.fill();
    const fallGrad = ctx.createLinearGradient(0, 300, 0, 620);
    fallGrad.addColorStop(0, "rgba(235,248,255,0.95)");
    fallGrad.addColorStop(1, "rgba(170,220,245,0.75)");
    ctx.fillStyle = fallGrad;
    ctx.beginPath();
    ctx.moveTo(1136, 306); ctx.quadraticCurveTo(1178, 292, 1218, 308);
    ctx.lineTo(1236, 618); ctx.quadraticCurveTo(1178, 640, 1122, 618);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i += 1) {
      const x = 1148 + i * 13;
      const dash = (time * 260 + i * 60) % 300;
      ctx.beginPath(); ctx.moveTo(x, 320 + dash); ctx.lineTo(x + 3, 368 + dash); ctx.stroke();
    }
    // Foam and spray where the falls land.
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 26; i += 1) {
      const x = 1096 + ((i * 47) % 170);
      const y = 612 + ((i * 31) % 34) + Math.sin(time * 5 + i) * 3;
      ctx.beginPath(); ctx.ellipse(x, y, 13 + (i % 4) * 6, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    pineTree(ctx, 1086, 330, 96, dark ? "#14213a" : "#2e5d43");
    pineTree(ctx, 1246, 322, 78, dark ? "#14213a" : "#2e5d43");
  }
  if (spotId === "channel") {
    // Channel buoys bobbing in the deep water.
    for (const [bx, by, phase] of [[700, 520, 0], [940, 580, 2.1], [1120, 500, 4.2]]) {
      const bob = Math.sin(time * 1.8 + phase) * 5;
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(bx, by + 16, 30, 7, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#e4572e";
      ctx.beginPath();
      ctx.moveTo(bx - 15, by + 14 + bob); ctx.lineTo(bx + 15, by + 14 + bob);
      ctx.lineTo(bx + 8, by - 16 + bob); ctx.lineTo(bx - 8, by - 16 + bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bx - 12, by - 2 + bob, 24, 7);
      ctx.fillStyle = dark ? "#ffd166" : "#8c8c8c";
      ctx.beginPath(); ctx.arc(bx, by - 24 + bob, 5.5, 0, Math.PI * 2); ctx.fill();
      if (dark) {
        const glow = ctx.createRadialGradient(bx, by - 24 + bob, 2, bx, by - 24 + bob, 42);
        glow.addColorStop(0, "rgba(255,209,102,0.8)");
        glow.addColorStop(1, "rgba(255,209,102,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(bx - 44, by - 68 + bob, 88, 88);
      }
    }
  }
}

function lantern(ctx, x, y, lit, time, phase) {
  if (lit) {
    const flicker = 0.9 + Math.sin(time * 7 + phase) * 0.1;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 86 * flicker);
    glow.addColorStop(0, "rgba(255,205,110,0.85)");
    glow.addColorStop(0.4, "rgba(255,170,80,0.32)");
    glow.addColorStop(1, "rgba(255,160,70,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 92, y - 92, 184, 184);
  }
  ctx.fillStyle = "#3a2c22";
  ctx.fillRect(x - 13, y - 20, 26, 6);
  ctx.fillRect(x - 13, y + 14, 26, 6);
  ctx.fillStyle = lit ? "#ffd98c" : "#e8e2d2";
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 14); ctx.lineTo(x + 10, y - 14);
  ctx.lineTo(x + 12, y + 14); ctx.lineTo(x - 12, y + 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = lit ? "#ff9e45" : "#b8b0a0";
  ctx.beginPath(); ctx.ellipse(x, y + 2, 4.5, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#3a2c22";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 11, y - 14, 22, 28);
}

export function drawDockAndAngler(ctx, phaseId, time, pose) {
  const lit = phaseId === "dusk" || phaseId === "night" || phaseId === "dawn";
  const { dockEndX, dockY } = SCENE;
  // Dock reflection shimmer.
  ctx.fillStyle = "rgba(30,24,20,0.22)";
  ctx.fillRect(0, dockY + 42, dockEndX + 24, 16);
  // Posts.
  ctx.fillStyle = "#4a3626";
  for (const px of [36, 150, 262, dockEndX - 16]) {
    ctx.fillRect(px, dockY + 8, 15, 96);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath(); ctx.ellipse(px + 7, dockY + 100, 24, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4a3626";
  }
  // Planks with grain lines and nail dots.
  for (let i = 0; i < 9; i += 1) {
    const x = i * 42 - 8;
    ctx.fillStyle = i % 2 ? "#8a6844" : "#97744d";
    ctx.fillRect(x, dockY, 40, 17);
    ctx.strokeStyle = "rgba(70,48,28,0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 4, dockY + 6); ctx.lineTo(x + 36, dockY + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 4, dockY + 12); ctx.lineTo(x + 36, dockY + 13); ctx.stroke();
  }
  ctx.fillStyle = "#6e5236";
  ctx.fillRect(0, dockY + 17, dockEndX + 18, 12);
  // Crates, basket and a coiled rope: the day's workplace.
  ctx.fillStyle = "#a67c52";
  ctx.fillRect(52, dockY - 42, 52, 42);
  ctx.strokeStyle = "#6e5236"; ctx.lineWidth = 3; ctx.strokeRect(52, dockY - 42, 52, 42);
  ctx.beginPath(); ctx.moveTo(52, dockY - 42); ctx.lineTo(104, dockY); ctx.moveTo(104, dockY - 42); ctx.lineTo(52, dockY); ctx.stroke();
  ctx.fillStyle = "#b08954";
  ctx.beginPath();
  ctx.moveTo(122, dockY); ctx.lineTo(132, dockY - 34); ctx.lineTo(172, dockY - 34); ctx.lineTo(182, dockY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7d5a33"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(126 + i * 3, dockY - 10 - i * 9); ctx.lineTo(178 - i * 3, dockY - 10 - i * 9); ctx.stroke(); }
  // A caught fish tail poking out of the basket when the day is going well.
  if (pose.basketCount > 0) {
    ctx.fillStyle = "#7fc7c9";
    ctx.save();
    ctx.translate(152, dockY - 36);
    ctx.rotate(-0.5 + Math.sin(time * 6) * 0.14);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-16, -18); ctx.lineTo(-4, -4); ctx.lineTo(-18, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = "#c9b18c"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(222, dockY - 3, 24, 7, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(222, dockY - 6, 16, 5, 0, 0, Math.PI * 2); ctx.stroke();

  // Lantern posts along the dock.
  for (const [lx, phase] of [[96, 0], [318, 2.4]]) {
    ctx.fillStyle = "#3a2c22";
    ctx.fillRect(lx - 4, dockY - 118, 8, 118);
    ctx.fillRect(lx - 4, dockY - 126, 34, 7);
    lantern(ctx, lx + 26, dockY - 98, lit, time, phase);
    if (lit) {
      ctx.fillStyle = "rgba(255,190,100,0.20)";
      ctx.beginPath(); ctx.ellipse(lx + 26, dockY + 62, 26, 40, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // The angler: straw hat, teal coat, red scarf. Pose leans with the fight.
  const ax = 272;
  const ay = dockY;
  const lean = pose.lean || 0;
  const bob = Math.sin(time * 1.8) * 1.6;
  ctx.save();
  ctx.translate(ax, ay + bob);
  ctx.rotate(lean);
  // Boots and legs.
  ctx.fillStyle = "#3d4a63";
  ctx.fillRect(-13, -52, 11, 50);
  ctx.fillRect(4, -52, 11, 50);
  ctx.fillStyle = "#2c2119";
  ctx.fillRect(-16, -5, 17, 7);
  ctx.fillRect(2, -5, 17, 7);
  // Coat.
  ctx.fillStyle = "#1f7a72";
  ctx.beginPath();
  ctx.moveTo(-19, -48); ctx.lineTo(-15, -108); ctx.quadraticCurveTo(0, -118, 16, -108);
  ctx.lineTo(21, -48); ctx.quadraticCurveTo(0, -40, -19, -48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#17635c";
  ctx.fillRect(-3, -108, 6, 60);
  ctx.fillStyle = "#ffd166";
  for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.arc(0, -96 + i * 17, 2.6, 0, Math.PI * 2); ctx.fill(); }
  // Scarf.
  ctx.fillStyle = "#e4572e";
  ctx.beginPath(); ctx.ellipse(1, -110, 15, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(-11, -106);
  ctx.rotate(0.5 + Math.sin(time * 2.6) * 0.16);
  ctx.fillRect(-4, 0, 9, 34);
  ctx.restore();
  // Head and hat.
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath(); ctx.arc(2, -128, 15.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2c2119";
  ctx.beginPath(); ctx.arc(9, -130, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b87a4e"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(7, -122, 5, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  ctx.fillStyle = "#e8c97a";
  ctx.beginPath(); ctx.ellipse(1, -141, 27, 7.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1, -146, 15.5, 10.5, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1f7a72";
  ctx.fillRect(-14.5, -148, 31, 5);
  ctx.restore();
  return { handX: ax + 34 + lean * 120, handY: ay - 88 + bob };
}

// The rod is drawn from the angler's hands to a tip that bends under
// tension; the line sags to the bobber or pulls straight to the fish.
export function drawRodAndLine(ctx, hand, tipAngle, bend, lineEnd, taut) {
  const rodLength = 268;
  const tipX = hand.handX + Math.cos(tipAngle) * rodLength;
  const tipY = hand.handY + Math.sin(tipAngle) * rodLength + bend * 46;
  const midX = hand.handX + Math.cos(tipAngle) * rodLength * 0.55;
  const midY = hand.handY + Math.sin(tipAngle) * rodLength * 0.55 + bend * 14;
  // Arms reaching to the grip.
  ctx.strokeStyle = "#1f7a72";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(hand.handX - 26, hand.handY - 16); ctx.lineTo(hand.handX + 4, hand.handY + 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hand.handX - 24, hand.handY - 4); ctx.lineTo(hand.handX + 22, hand.handY - 8); ctx.stroke();
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath(); ctx.arc(hand.handX + 5, hand.handY + 2, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hand.handX + 23, hand.handY - 8, 6.5, 0, Math.PI * 2); ctx.fill();
  // Rod blank with guide rings.
  ctx.strokeStyle = "#5a4030";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(hand.handX - 16, hand.handY + 10);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 2;
  for (const t of [0.35, 0.58, 0.8, 0.97]) {
    const gx = (1 - t) * (1 - t) * (hand.handX - 16) + 2 * (1 - t) * t * midX + t * t * tipX;
    const gy = (1 - t) * (1 - t) * (hand.handY + 10) + 2 * (1 - t) * t * midY + t * t * tipY;
    ctx.beginPath(); ctx.arc(gx, gy + 4, 4, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel.
  ctx.fillStyle = "#8c8c96";
  ctx.beginPath(); ctx.arc(hand.handX + 14, hand.handY + 12, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5a5a66";
  ctx.beginPath(); ctx.arc(hand.handX + 14, hand.handY + 12, 4, 0, Math.PI * 2); ctx.fill();
  // Line.
  if (lineEnd) {
    ctx.strokeStyle = taut ? "rgba(255,240,210,0.95)" : "rgba(240,248,255,0.8)";
    ctx.lineWidth = taut ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    if (taut) ctx.lineTo(lineEnd.x, lineEnd.y);
    else ctx.quadraticCurveTo((tipX + lineEnd.x) / 2, Math.max(tipY, lineEnd.y) + 46, lineEnd.x, lineEnd.y);
    ctx.stroke();
  }
  return { tipX, tipY };
}

export function drawBobber(ctx, x, y, dip, time) {
  const bobY = y + Math.sin(time * 2.4) * 2.4 + dip * 13;
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const r = 13 + ((time * 17 + i * 13) % 30);
    ctx.globalAlpha = Math.max(0, 0.65 - r / 55);
    ctx.beginPath(); ctx.ellipse(x, y + 5, r * 1.65, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#e4572e";
  ctx.beginPath(); ctx.arc(x, bobY, 8.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(x, bobY, 8.5, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = "#8c3a22"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, bobY, 8.5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#3a2c22"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x, bobY - 8); ctx.lineTo(x, bobY - 19); ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(x, bobY - 20, 3.4, 0, Math.PI * 2); ctx.fill();
  return bobY;
}

// One fish portrait, drawn from the catalog's colours and silhouette.
// Used for the leaping fight fish, the catch card, the album and the
// shadows that circle the bobber (drawn dark and flat there).
export function drawFishPortrait(ctx, fish, x, y, size, angle, flip, silhouette) {
  const body = silhouette ? "rgba(16,32,52,0.55)" : fish.body;
  const belly = silhouette ? "rgba(16,32,52,0.55)" : fish.belly;
  const fin = silhouette ? "rgba(16,32,52,0.55)" : fish.fin;
  const proportions = {
    slim: { len: 1.55, tall: 0.42 }, round: { len: 1.18, tall: 0.62 },
    long: { len: 1.9, tall: 0.34 }, catfish: { len: 1.5, tall: 0.46 },
    eel: { len: 2.15, tall: 0.24 }, ray: { len: 1.45, tall: 0.3 },
  }[fish.shape] || { len: 1.4, tall: 0.45 };
  const len = size * proportions.len;
  const tall = size * proportions.tall;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  ctx.scale(flip ? -1 : 1, 1);

  // Tail fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.72, -tall * 0.95, -len * 0.78, -tall * 1.05);
  ctx.quadraticCurveTo(-len * 0.62, 0, -len * 0.78, tall * 1.05);
  ctx.quadraticCurveTo(-len * 0.72, tall * 0.95, -len * 0.42, 0);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.22, -tall * 0.72);
  ctx.quadraticCurveTo(len * 0.05, -tall * 1.5, len * 0.3, -tall * 0.62);
  ctx.quadraticCurveTo(len * 0.02, -tall * 0.42, -len * 0.22, -tall * 0.72);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -tall, 0, tall);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.quadraticCurveTo(-len * 0.18, -tall, len * 0.24, -tall * 0.82);
  ctx.quadraticCurveTo(len * 0.52, -tall * 0.42, len * 0.54, 0);
  ctx.quadraticCurveTo(len * 0.52, tall * 0.46, len * 0.22, tall * 0.84);
  ctx.quadraticCurveTo(-len * 0.2, tall, -len * 0.5, 0);
  ctx.fill();
  if (!silhouette) {
    // Scale arcs.
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = Math.max(1, size * 0.022);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        const sx = -len * 0.3 + col * len * 0.15 + (row % 2) * len * 0.07;
        const sy = -tall * 0.42 + row * tall * 0.42;
        ctx.beginPath(); ctx.arc(sx, sy, tall * 0.3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    }
    // Gill curve and pectoral fin.
    ctx.strokeStyle = "rgba(40,40,50,0.3)";
    ctx.lineWidth = Math.max(1.2, size * 0.03);
    ctx.beginPath(); ctx.arc(len * 0.3, 0, tall * 0.62, -0.42 * Math.PI, 0.42 * Math.PI); ctx.stroke();
    ctx.fillStyle = fin;
    ctx.save();
    ctx.translate(len * 0.12, tall * 0.34);
    ctx.rotate(0.75);
    ctx.beginPath(); ctx.ellipse(0, tall * 0.3, tall * 0.2, tall * 0.44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Eye with a highlight, and a small determined mouth.
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(len * 0.38, -tall * 0.28, tall * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#22303f";
    ctx.beginPath(); ctx.arc(len * 0.4, -tall * 0.28, tall * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(len * 0.43, -tall * 0.34, tall * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(40,40,50,0.55)";
    ctx.lineWidth = Math.max(1.2, size * 0.028);
    ctx.beginPath(); ctx.arc(len * 0.47, tall * 0.14, tall * 0.17, 0.1 * Math.PI, 0.72 * Math.PI); ctx.stroke();
    if (fish.shape === "catfish") {
      ctx.strokeStyle = fin;
      ctx.lineWidth = Math.max(1.4, size * 0.03);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.48, tall * 0.16 * side);
        ctx.quadraticCurveTo(len * 0.72, tall * 0.4 * side, len * 0.86, tall * 0.28 * side);
        ctx.stroke();
      }
    }
    if (fish.id === "old-lantern-leviathan" || fish.id === "lantern-guppy") {
      ctx.strokeStyle = fin;
      ctx.lineWidth = Math.max(1.6, size * 0.035);
      ctx.beginPath();
      ctx.moveTo(len * 0.36, -tall * 0.7);
      ctx.quadraticCurveTo(len * 0.52, -tall * 1.35, len * 0.68, -tall * 1.05);
      ctx.stroke();
      const glow = ctx.createRadialGradient(len * 0.68, -tall * 1.02, 1, len * 0.68, -tall * 1.02, size * 0.42);
      glow.addColorStop(0, "rgba(255,220,150,0.95)");
      glow.addColorStop(1, "rgba(255,190,90,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(len * 0.68, -tall * 1.02, size * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd98c";
      ctx.beginPath(); ctx.arc(len * 0.68, -tall * 1.02, size * 0.09, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawSplashParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.size, p.size * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function makeSplash(x, y, count, power, random) {
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (random() - 0.5) * 1.7;
    const speed = (90 + random() * 240) * (power || 1);
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + random() * 4.6,
      life: 0.55 + random() * 0.55,
      colour: random() < 0.3 ? "#ffffff" : "#cdeef8",
    });
  }
  return particles;
}

export function stepParticles(particles, dt) {
  for (const p of particles) {
    p.life -= dt;
    p.vy += 640 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  return particles.filter((p) => p.life > 0);
}

// Fireflies / drifting pollen depending on the hour.
export function drawDriftingMotes(ctx, phaseId, time) {
  const night = phaseId === "night" || phaseId === "dusk";
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 211 + Math.sin(time * 0.5 + i * 2.2) * 46 + 1280) % 1280;
    const y = 300 + ((i * 89) % 300) + Math.cos(time * 0.7 + i) * 16;
    ctx.globalAlpha = night ? 0.35 + 0.6 * Math.abs(Math.sin(time * 1.6 + i * 1.3)) : 0.32;
    ctx.fillStyle = night ? "#ffe9a3" : "#ffffff";
    ctx.beginPath(); ctx.arc(x, y, night ? 2.6 : 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export { hexMix, lerp };
