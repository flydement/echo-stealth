(function (global) {
  "use strict";

  const NS = (global.EchoStealth = global.EchoStealth || {});
  const W = NS.WORLD_W;
  const H = NS.WORLD_H;
  const RAY_COUNT = 108;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const renderer = new NS.Renderer(canvas, ctx);
  const sound = new NS.SoundEngine();

  function setupCanvasDPR() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setupCanvasDPR();
  window.addEventListener("resize", setupCanvasDPR);

  // DOM Elements
  const levelSelect = document.getElementById("levelSelect");
  const btnEndless = document.getElementById("btnEndless");
  const btnReset = document.getElementById("btnReset");
  const btnGuide = document.getElementById("btnGuide");
  const btnPause = document.getElementById("btnPause");
  const btnMute = document.getElementById("btnMute");

  const hudLevel = document.getElementById("hudLevel");
  const hudKeys = document.getElementById("hudKeys");
  const hudPebbles = document.getElementById("hudPebbles");
  const hudTimer = document.getElementById("hudTimer");
  const hudAlert = document.getElementById("hudAlert");
  const hudStars = document.getElementById("hudStars");

  const overlay = document.getElementById("overlay");
  const modalBadge = document.getElementById("modalBadge");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const modalStats = document.getElementById("modalStats");
  const btnModalAction = document.getElementById("btnModalAction");
  const btnModalRetry = document.getElementById("btnModalRetry");

  const guideOverlay = document.getElementById("guideOverlay");
  const btnCloseGuide = document.getElementById("btnCloseGuide");

  const btnTouchEcho = document.getElementById("btnTouchEcho");
  const btnTouchPebble = document.getElementById("btnTouchPebble");
  const btnTouchStealth = document.getElementById("btnTouchStealth");

  // Save System (v2 with v1 migration)
  const STORE_KEY_V2 = "echo_stealth_save_v2";
  const STORE_KEY_V1 = "echo_stealth_save_v1";
  let save = { cleared: {}, bestTime: {}, bestRank: {}, endlessCleared: 0, muted: false };
  try {
    const rawV2 = localStorage.getItem(STORE_KEY_V2);
    if (rawV2) {
      const p = JSON.parse(rawV2);
      if (p && typeof p === "object") {
        save = {
          cleared: p.cleared || {},
          bestTime: p.bestTime || {},
          bestRank: p.bestRank || {},
          endlessCleared: p.endlessCleared || 0,
          muted: !!p.muted
        };
      }
    } else {
      const rawV1 = localStorage.getItem(STORE_KEY_V1);
      if (rawV1) {
        const p1 = JSON.parse(rawV1);
        if (p1 && typeof p1 === "object") {
          save.cleared = p1.cleared || {};
          save.bestTime = p1.bestTime || {};
          save.muted = !!p1.muted;
        }
      }
    }
  } catch (e) {}

  function persistSave() {
    try { localStorage.setItem(STORE_KEY_V2, JSON.stringify(save)); } catch (e) {}
  }

  sound.setMuted(save.muted);
  btnMute.textContent = save.muted ? "🔇" : "🔊";

  // Game State
  let levelIdx = 0;
  let currentLevel = null;
  let isEndlessMode = false;

  const state = {
    time: 0,
    level: null,
    player: { x: 0, y: 0, r: 11 },
    stealth: false,
    touchStealth: false,
    charging: false,
    chargeTime: 0,
    pebblesLeft: 3,
    keysList: [],
    switches: [],
    gates: [],
    relays: [],
    enemies: [],
    waves: [],
    echoTraces: [],
    pebblesFlying: [],
    particles: [],
    mouse: { x: W / 2, y: H / 2 },
    mouseInCanvas: false,
    gameState: "playing", // playing | paused | won | dead
    shake: 0,
    dangerLevel: 0,
    bannerTimer: 0,
    bannerTitle: "",
    bannerSub: "",
    getLightAt: null
  };

  let keysDown = {};
  let lastMoveDir = { x: 1, y: 0 };
  let stepCooldown = 0;
  let levelElapsed = 0;
  let alertTriggeredCount = 0;
  let echoCount = 0;
  let heartbeatTimer = 0;

  // Geometry helpers
  function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function getActiveObstacles() {
    const obs = currentLevel.walls.slice();
    for (const g of state.gates) {
      if (!g.open) obs.push(g);
    }
    return obs;
  }

  function rayRectDistance(ox, oy, dx, dy, rect) {
    let tmin = 0;
    let tmax = Infinity;

    if (Math.abs(dx) < 1e-8) {
      if (ox < rect.x || ox > rect.x + rect.w) return Infinity;
    } else {
      let tx1 = (rect.x - ox) / dx;
      let tx2 = (rect.x + rect.w - ox) / dx;
      if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
      tmin = Math.max(tmin, tx1);
      tmax = Math.min(tmax, tx2);
    }

    if (Math.abs(dy) < 1e-8) {
      if (oy < rect.y || oy > rect.y + rect.h) return Infinity;
    } else {
      let ty1 = (rect.y - oy) / dy;
      let ty2 = (rect.y + rect.h - oy) / dy;
      if (ty1 > ty2) { const tmp = ty1; ty1 = ty2; ty2 = tmp; }
      tmin = Math.max(tmin, ty1);
      tmax = Math.min(tmax, ty2);
    }

    if (tmax >= Math.max(0, tmin)) {
      return tmin > 0 ? tmin : tmax;
    }
    return Infinity;
  }

  function hasLineOfSight(x1, y1, x2, y2, obstacles) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;
    const ndx = dx / dist;
    const ndy = dy / dist;
    for (const r of obstacles) {
      const d = rayRectDistance(x1, y1, ndx, ndy, r);
      if (d < dist - 2) return false;
    }
    return true;
  }

  function resolveObstacles(ent, obstacles) {
    for (const w of obstacles) {
      const nx = Math.max(w.x, Math.min(ent.x, w.x + w.w));
      const ny = Math.max(w.y, Math.min(ent.y, w.y + w.h));
      const dx = ent.x - nx;
      const dy = ent.y - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 < ent.r * ent.r) {
        const d = Math.sqrt(d2) || 0.001;
        const push = ent.r - d;
        ent.x += (dx / d) * push;
        ent.y += (dy / d) * push;
      }
    }
  }

  function xToPan(x) {
    return (x / W) * 2 - 1;
  }

  function spawnParticles(x, y, color, count, speedMax) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * (speedMax || 90);
      state.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 1.5 + Math.random() * 2.4,
        alpha: 0.95,
        decay: 1.1 + Math.random() * 1.1,
        color
      });
    }
  }

  // Light query for renderer
  state.getLightAt = function (x, y) {
    const pDist = Math.hypot(x - state.player.x, y - state.player.y);
    const auraR = state.stealth ? 56 : 68;
    let best = pDist < auraR ? Math.max(0.2, 1 - pDist / auraR) : 0;

    for (const wv of state.waves) {
      const dx = x - wv.x;
      const dy = y - wv.y;
      const d = Math.hypot(dx, dy);
      if (Math.abs(d - wv.r) < 38) {
        let ang = Math.atan2(dy, dx);
        if (ang < 0) ang += Math.PI * 2;
        const idx = Math.floor((ang / (Math.PI * 2)) * wv.rays.length) % wv.rays.length;
        if (d <= wv.rays[idx].dist + 18) {
          best = Math.max(best, (1 - wv.r / wv.maxR) * 1.15);
        }
      }
    }
    return Math.min(1, best);
  };

  function emitWave(x, y, maxR, color, opts) {
    const options = opts || {};
    const obstacles = getActiveObstacles();
    const rays = new Array(RAY_COUNT);
    for (let i = 0; i < RAY_COUNT; i++) {
      const ang = (i / RAY_COUNT) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      let nearest = maxR;
      let hit = false;
      for (const ob of obstacles) {
        const d = rayRectDistance(x, y, cos, sin, ob);
        if (d < nearest) {
          nearest = d;
          hit = true;
        }
      }
      rays[i] = {
        cos, sin,
        dist: nearest,
        hit,
        hitX: x + cos * nearest,
        hitY: y + sin * nearest,
        triggered: false
      };
    }

    state.waves.push({
      x, y,
      r: 6,
      maxR,
      speed: options.speed || 305,
      color: color || "#5ef2ff",
      alertEnemies: !!options.alertEnemies,
      isHunter: !!options.isHunter,
      fromRelay: !!options.fromRelay,
      canTriggerSwitch: options.canTriggerSwitch !== false,
      hitRelays: new Set(),
      rays
    });

    if (!options.silentAudio) {
      if (options.isHunter) sound.playHunterPulse(xToPan(x));
      else if (options.fromRelay) sound.playRelay(xToPan(x));
      else sound.playSonar(maxR, xToPan(x));
    }
  }

  function initSelect() {
    levelSelect.innerHTML = "";
    NS.LEVELS.forEach((l, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      const rank = save.bestRank[i] ? `[${save.bestRank[i]}] ` : (save.cleared[i] ? "✓ " : "");
      const best = save.bestTime[i] ? ` (${save.bestTime[i].toFixed(1)}s)` : "";
      opt.textContent = rank + l.name + best;
      levelSelect.appendChild(opt);
    });
    if (!isEndlessMode) {
      levelSelect.value = levelIdx;
    }
    updateTotalStarsHUD();
  }

  function updateTotalStarsHUD() {
    let clearedCount = 0;
    let sCount = 0;
    NS.LEVELS.forEach((_, i) => {
      if (save.cleared[i]) clearedCount++;
      if (save.bestRank[i] === "S") sCount++;
    });
    hudStars.textContent = `${clearedCount}/${NS.LEVELS.length} · ${sCount}S`;
  }

  function decorateLevelFeatures(lv) {
    // Generate deterministic shard positions inside glass rects
    const glass = (lv.glass || []).map((g) => {
      const shards = [];
      const count = Math.max(5, Math.floor((g.w * g.h) / 900));
      for (let i = 0; i < count; i++) {
        shards.push({
          x: g.x + 10 + ((i * 37) % Math.max(12, g.w - 20)),
          y: g.y + 10 + ((i * 53) % Math.max(12, g.h - 20)),
          s: 3 + (i % 4)
        });
      }
      return { ...g, shards, memory: 0 };
    });
    const carpets = (lv.carpets || []).map((c) => ({ ...c, memory: 0 }));
    return { ...lv, glass, carpets };
  }

  function loadLevelData(lvObj) {
    currentLevel = decorateLevelFeatures(lvObj);
    state.level = currentLevel;
    state.player = { x: currentLevel.spawn.x, y: currentLevel.spawn.y, r: 11 };
    state.pebblesLeft = currentLevel.pebbles;
    state.keysList = (currentLevel.keys || []).map((k) => ({ ...k, taken: false }));
    state.switches = (currentLevel.switches || []).map((s) => ({ ...s, activated: false, memory: 0 }));
    state.gates = (currentLevel.gates || []).map((g) => ({ ...g, open: false, memory: 0 }));
    state.relays = (currentLevel.relays || []).map((r) => ({ ...r, cooldown: 0, flash: 0, memory: 0 }));
    state.enemies = (currentLevel.enemies || []).map((e) => ({
      type: e.type || "patrol",
      x: e.x, y: e.y, r: 13,
      homeX: e.x, homeY: e.y,
      pts: e.pts && e.pts.length ? e.pts : [{ x: e.x, y: e.y }],
      ptIdx: 0,
      speed: e.speed,
      sense: e.sense,
      state: "patrol", // patrol | alert | chase
      target: null,
      alertTimer: 0,
      revealAlpha: 0,
      pulseInterval: e.pulseInterval || 3.4,
      pulseRadius: e.pulseRadius || 215,
      pulseTimer: 1.8 + Math.random() * 1.2
    }));

    state.waves = [];
    state.echoTraces = [];
    state.pebblesFlying = [];
    state.particles = [];
    state.charging = false;
    state.chargeTime = 0;
    state.shake = 0;
    state.dangerLevel = 0;
    state.gameState = "playing";
    state.bannerTitle = currentLevel.name;
    state.bannerSub = currentLevel.subtitle || "";
    state.bannerTimer = 3.8;

    levelElapsed = 0;
    alertTriggeredCount = 0;
    echoCount = 0;
    stepCooldown = 0;

    overlay.classList.add("hidden");
    btnPause.textContent = "暂停";
    emitWave(state.player.x, state.player.y, 185, "#5ef2ff", { alertEnemies: false, canTriggerSwitch: false });
    updateHUD();
  }

  function loadLevel(idx) {
    isEndlessMode = false;
    levelIdx = idx;
    levelSelect.value = idx;
    btnEndless.classList.remove("active");
    loadLevelData(NS.LEVELS[idx]);
  }

  function loadEndlessLevel(seed) {
    isEndlessMode = true;
    btnEndless.classList.add("active");
    const lv = NS.generateProceduralLevel(seed);
    loadLevelData(lv);
  }

  function throwPebble(useFacing) {
    if (state.gameState !== "playing" || state.pebblesLeft <= 0) return;
    state.pebblesLeft--;
    let ang, dist;
    if (useFacing) {
      ang = Math.atan2(lastMoveDir.y, lastMoveDir.x);
      dist = 185;
    } else {
      ang = Math.atan2(state.mouse.y - state.player.y, state.mouse.x - state.player.x);
      dist = Math.min(235, Math.hypot(state.mouse.x - state.player.x, state.mouse.y - state.player.y));
    }
    const speed = 360;
    state.pebblesFlying.push({
      x: state.player.x,
      y: state.player.y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      remain: Math.max(0.14, dist / speed),
      bounced: false
    });
    sound.playPebbleThrow(xToPan(state.player.x));
    updateHUD();
  }

  function updateHUD() {
    hudLevel.textContent = isEndlessMode
      ? `无尽 #${currentLevel.seed}`
      : `${levelIdx + 1} / ${NS.LEVELS.length}`;
    const collected = state.keysList.filter((k) => k.taken).length;
    hudKeys.textContent = `${collected} / ${state.keysList.length}`;
    hudPebbles.textContent = state.pebblesLeft;
    hudTimer.textContent = `${levelElapsed.toFixed(1)}s`;

    const anyChase = state.enemies.some((e) => e.state === "chase");
    const anyAlert = state.enemies.some((e) => e.state === "alert");
    hudAlert.className = anyChase ? "chase" : anyAlert ? "alert" : "calm";
    hudAlert.textContent = anyChase ? "已被惊动！" : anyAlert ? "警觉搜寻" : (state.stealth ? "静步潜行" : "潜行中");
  }

  function computeRank() {
    const par = currentLevel.parTime || 30;
    const ghost = alertTriggeredCount === 0;
    if (ghost && levelElapsed <= par * 1.15) return { rank: "S", label: "幽灵大师 · S" };
    if (ghost || levelElapsed <= par * 1.35) return { rank: "A", label: "潜行专家 · A" };
    if (levelElapsed <= par * 1.9) return { rank: "B", label: "顺利脱险 · B" };
    return { rank: "C", label: "险象环生 · C" };
  }

  function rankValue(r) {
    return r === "S" ? 4 : r === "A" ? 3 : r === "B" ? 2 : r === "C" ? 1 : 0;
  }

  function showPauseModal() {
    state.gameState = "paused";
    btnPause.textContent = "继续";
    modalBadge.textContent = "PAUSED";
    modalBadge.className = "modal-badge";
    modalTitle.textContent = "游戏已暂停";
    modalDesc.textContent = `${currentLevel.name} — ${currentLevel.subtitle || "保持冷静，聆听回声。"}`;
    modalStats.textContent = `当前耗时 ${levelElapsed.toFixed(1)}s · 惊动次数 ${alertTriggeredCount} · 回声 ${echoCount} 次`;
    btnModalAction.textContent = "继续潜行";
    overlay.classList.remove("hidden");
  }

  function resumeGame() {
    if (state.gameState !== "paused") return;
    state.gameState = "playing";
    btnPause.textContent = "暂停";
    overlay.classList.add("hidden");
  }

  function update(dt) {
    state.time += dt;
    if (state.gameState !== "playing") return;

    levelElapsed += dt;
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 18);

    const obstacles = getActiveObstacles();

    // Stealth state
    state.stealth = !!(keysDown["ShiftLeft"] || keysDown["ShiftRight"] || state.touchStealth);

    if (state.charging) {
      state.chargeTime = Math.min(1.1, state.chargeTime + dt);
    }

    // Player movement
    let mx = 0, my = 0;
    if (keysDown["KeyW"] || keysDown["ArrowUp"]) my -= 1;
    if (keysDown["KeyS"] || keysDown["ArrowDown"]) my += 1;
    if (keysDown["KeyA"] || keysDown["ArrowLeft"]) mx -= 1;
    if (keysDown["KeyD"] || keysDown["ArrowRight"]) mx += 1;
    const isMoving = mx !== 0 || my !== 0;
    if (mx !== 0 && my !== 0) { mx *= Math.SQRT1_2; my *= Math.SQRT1_2; }
    if (isMoving) { lastMoveDir.x = mx; lastMoveDir.y = my; }

    let spd = 168;
    if (state.charging) spd = 92;
    else if (state.stealth) spd = 96;

    state.player.x += mx * spd * dt;
    state.player.y += my * spd * dt;
    resolveObstacles(state.player, obstacles);

    // Footstep acoustics
    if (isMoving) {
      stepCooldown -= dt;
      const onCarpet = currentLevel.carpets.some((c) => pointInRect(state.player.x, state.player.y, c));
      const onGlass = currentLevel.glass.some((g) => pointInRect(state.player.x, state.player.y, g));

      if (stepCooldown <= 0) {
        if (onGlass) {
          if (state.stealth) {
            emitWave(state.player.x, state.player.y, 130, "#ffd166", { alertEnemies: true, silentAudio: true });
            sound.playStep("stealth", xToPan(state.player.x));
            stepCooldown = 0.55;
          } else {
            emitWave(state.player.x, state.player.y, 275, "#ffd166", { alertEnemies: true, silentAudio: true });
            sound.playStep("glass", xToPan(state.player.x));
            spawnParticles(state.player.x, state.player.y, "#ffd166", 9, 85);
            state.shake = Math.max(state.shake, 4.5);
            stepCooldown = 0.44;
          }
        } else if (onCarpet) {
          // Silent carpet: tiny visual ripple, zero enemy alert
          emitWave(state.player.x, state.player.y, 48, "rgba(52, 211, 153, 0.5)", { alertEnemies: false, silentAudio: true, canTriggerSwitch: false });
          stepCooldown = 0.5;
        } else if (state.stealth) {
          // Tiptoe on normal floor: completely silent to enemies
          emitWave(state.player.x, state.player.y, 52, "rgba(52, 211, 153, 0.45)", { alertEnemies: false, silentAudio: true, canTriggerSwitch: false });
          sound.playStep("stealth", xToPan(state.player.x));
          stepCooldown = 0.55;
        } else {
          emitWave(state.player.x, state.player.y, 92, "rgba(94, 242, 255, 0.65)", { alertEnemies: true, silentAudio: true, canTriggerSwitch: false });
          sound.playStep("normal", xToPan(state.player.x));
          stepCooldown = 0.42;
        }
      }
    }

    // Pebbles with single wall bounce
    for (let i = state.pebblesFlying.length - 1; i >= 0; i--) {
      const pb = state.pebblesFlying[i];
      const nx = pb.x + pb.vx * dt;
      const ny = pb.y + pb.vy * dt;
      pb.remain -= dt;

      let hitWall = null;
      for (const ob of obstacles) {
        if (pointInRect(nx, ny, ob)) { hitWall = ob; break; }
      }

      if (hitWall) {
        if (!pb.bounced && pb.remain > 0.08) {
          pb.bounced = true;
          // Determine bounce axis
          const hitX = pointInRect(nx, pb.y, hitWall);
          const hitY = pointInRect(pb.x, ny, hitWall);
          if (hitX) pb.vx = -pb.vx * 0.65;
          if (hitY) pb.vy = -pb.vy * 0.65;
          emitWave(pb.x, pb.y, 130, "#c4b5fd", { alertEnemies: true, silentAudio: true });
          sound.playPebbleLand(xToPan(pb.x));
          spawnParticles(pb.x, pb.y, "#c4b5fd", 5, 55);
        } else {
          emitWave(pb.x, pb.y, 305, "#a78bfa", { alertEnemies: true, silentAudio: true });
          sound.playPebbleLand(xToPan(pb.x));
          spawnParticles(pb.x, pb.y, "#a78bfa", 10, 95);
          state.pebblesFlying.splice(i, 1);
          continue;
        }
      } else {
        pb.x = nx;
        pb.y = ny;
      }

      if (pb.remain <= 0) {
        emitWave(pb.x, pb.y, 305, "#a78bfa", { alertEnemies: true, silentAudio: true });
        sound.playPebbleLand(xToPan(pb.x));
        spawnParticles(pb.x, pb.y, "#a78bfa", 10, 95);
        state.pebblesFlying.splice(i, 1);
      }
    }

    // Relays cooldown & flash decay
    for (const rl of state.relays) {
      if (rl.cooldown > 0) rl.cooldown = Math.max(0, rl.cooldown - dt);
      if (rl.flash > 0) rl.flash = Math.max(0, rl.flash - dt * 2.2);
      if (rl.memory > 0) rl.memory = Math.max(0, rl.memory - dt * 0.12);
    }

    // Floor memory decay
    for (const g of currentLevel.glass) if (g.memory > 0) g.memory = Math.max(0, g.memory - dt * 0.1);
    for (const c of currentLevel.carpets) if (c.memory > 0) c.memory = Math.max(0, c.memory - dt * 0.1);
    for (const s of state.switches) if (s.memory > 0) s.memory = Math.max(0, s.memory - dt * 0.1);
    for (const g of state.gates) if (g.memory > 0) g.memory = Math.max(0, g.memory - dt * 0.1);

    // Update sound waves
    for (let i = state.waves.length - 1; i >= 0; i--) {
      const wv = state.waves[i];
      const prevR = wv.r;
      wv.r += wv.speed * dt;

      // Spawn neon wall contour segments when rays reach obstacle surfaces
      const rays = wv.rays;
      let lastHit = null;
      for (let k = 0; k < rays.length; k++) {
        const ray = rays[k];
        if (ray.hit && !ray.triggered && wv.r >= ray.dist) {
          ray.triggered = true;
          if (lastHit && Math.hypot(ray.hitX - lastHit.hitX, ray.hitY - lastHit.hitY) < 28) {
            state.echoTraces.push({
              type: "seg",
              x1: lastHit.hitX, y1: lastHit.hitY,
              x2: ray.hitX, y2: ray.hitY,
              alpha: 0.92,
              color: wv.color
            });
          } else {
            state.echoTraces.push({
              type: "dot",
              x: ray.hitX, y: ray.hitY,
              r: 2.3,
              alpha: 0.85,
              color: wv.color
            });
          }
          lastHit = ray;
        } else if (!ray.hit) {
          lastHit = null;
        }
      }

      // Illuminate terrain memory when wave passes over
      for (const g of currentLevel.glass) {
        const d = Math.hypot(g.x + g.w / 2 - wv.x, g.y + g.h / 2 - wv.y);
        if (d >= prevR - 10 && d <= wv.r + 10) g.memory = Math.max(g.memory, 0.52);
      }
      for (const c of currentLevel.carpets) {
        const d = Math.hypot(c.x + c.w / 2 - wv.x, c.y + c.h / 2 - wv.y);
        if (d >= prevR - 10 && d <= wv.r + 10) c.memory = Math.max(c.memory, 0.48);
      }

      // Trigger resonance switches
      if (wv.canTriggerSwitch && !wv.isHunter) {
        for (const sw of state.switches) {
          const d = Math.hypot(sw.x - wv.x, sw.y - wv.y);
          if (d >= prevR - 12 && d <= wv.r + 12) {
            sw.memory = 0.7;
            if (!sw.activated && hasLineOfSight(wv.x, wv.y, sw.x, sw.y, obstacles)) {
              sw.activated = true;
              const gate = state.gates.find((g) => g.id === sw.id);
              if (gate) {
                gate.open = true;
                gate.memory = 0.8;
                spawnParticles(gate.x + gate.w / 2, gate.y + gate.h / 2, "#4ade80", 16, 110);
              }
              sound.playSwitch(xToPan(sw.x));
              spawnParticles(sw.x, sw.y, "#4ade80", 12, 90);
              emitWave(sw.x, sw.y, 140, "#4ade80", { alertEnemies: false, silentAudio: true, canTriggerSwitch: false });
            }
          }
        }
      }

      // Trigger echo relays
      if (!wv.fromRelay && !wv.isHunter) {
        for (let rIdx = 0; rIdx < state.relays.length; rIdx++) {
          const rl = state.relays[rIdx];
          if (rl.cooldown > 0 || wv.hitRelays.has(rIdx)) continue;
          const d = Math.hypot(rl.x - wv.x, rl.y - wv.y);
          if (d >= prevR - 12 && d <= wv.r + 12 && hasLineOfSight(wv.x, wv.y, rl.x, rl.y, obstacles)) {
            wv.hitRelays.add(rIdx);
            rl.cooldown = 1.6;
            rl.flash = 1.0;
            rl.memory = 0.8;
            emitWave(rl.x, rl.y, rl.radius, "#38bdf8", {
              alertEnemies: false,
              fromRelay: true,
              canTriggerSwitch: true
            });
            spawnParticles(rl.x, rl.y, "#38bdf8", 8, 70);
          }
        }
      }

      // Hunter pulse checks if player is moving inside sweep
      if (wv.isHunter) {
        const pd = Math.hypot(state.player.x - wv.x, state.player.y - wv.y);
        if (pd >= prevR - 12 && pd <= wv.r + 12 && isMoving && !state.stealth && hasLineOfSight(wv.x, wv.y, state.player.x, state.player.y, obstacles)) {
          // Detected by hunter radar!
          for (const en of state.enemies) {
            if (en.type === "hunter" && Math.hypot(en.x - wv.x, en.y - wv.y) < 80) {
              if (en.state !== "chase") alertTriggeredCount++;
              en.state = "chase";
              en.target = { x: state.player.x, y: state.player.y };
              en.alertTimer = 4.6;
              en.revealAlpha = 1;
              sound.playAlert("chase", xToPan(en.x));
              state.shake = Math.max(state.shake, 3.5);
            }
          }
        }
      }

      // Alert enemies with wall attenuation
      if (wv.alertEnemies) {
        for (const en of state.enemies) {
          const d = Math.hypot(en.x - wv.x, en.y - wv.y);
          if (d >= prevR - 16 && d <= wv.r + 16) {
            const los = hasLineOfSight(wv.x, wv.y, en.x, en.y, obstacles);
            const effRange = wv.maxR * en.sense * (los ? 1.0 : 0.65);
            if (effRange >= d) {
              if (en.state !== "chase") {
                alertTriggeredCount++;
                sound.playAlert("chase", xToPan(en.x));
              }
              en.state = "chase";
              en.target = { x: wv.x, y: wv.y };
              en.alertTimer = en.type === "listener" ? 4.8 : 4.2;
              en.revealAlpha = 1;
              state.echoTraces.push({
                type: "dot",
                x: en.x, y: en.y,
                r: 6,
                alpha: 1,
                color: "#ff3b5c"
              });
            }
          }
        }
      }

      if (wv.r >= wv.maxR) state.waves.splice(i, 1);
    }

    // Decay echo traces
    for (let i = state.echoTraces.length - 1; i >= 0; i--) {
      state.echoTraces[i].alpha -= dt * 0.24;
      if (state.echoTraces[i].alpha <= 0) state.echoTraces.splice(i, 1);
    }
    if (state.echoTraces.length > 900) {
      state.echoTraces.splice(0, state.echoTraces.length - 900);
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.alpha -= pt.decay * dt;
      if (pt.alpha <= 0) state.particles.splice(i, 1);
    }

    // Collect energy cores
    for (const k of state.keysList) {
      if (!k.taken && Math.hypot(state.player.x - k.x, state.player.y - k.y) < state.player.r + 14) {
        k.taken = true;
        sound.playKeyPickup(xToPan(k.x));
        spawnParticles(k.x, k.y, "#ffd166", 16, 115);
        emitWave(k.x, k.y, 145, "#ffd166", { alertEnemies: false, silentAudio: true, canTriggerSwitch: false });
      }
    }

    // Update enemies & compute danger level
    let maxDanger = 0;
    for (const en of state.enemies) {
      if (en.revealAlpha > 0) en.revealAlpha = Math.max(0, en.revealAlpha - dt * 0.35);

      // Hunter periodic sonar pulse
      if (en.type === "hunter") {
        en.pulseTimer -= dt;
        if (en.pulseTimer <= 0) {
          en.pulseTimer = en.pulseInterval;
          en.revealAlpha = Math.max(en.revealAlpha, 0.85);
          emitWave(en.x, en.y, en.pulseRadius, "#ff4d6d", {
            alertEnemies: false,
            isHunter: true,
            speed: 250,
            canTriggerSwitch: false
          });
        }
      }

      let tx = en.x, ty = en.y, spdMul = 1;
      if (en.state === "chase" && en.target) {
        tx = en.target.x;
        ty = en.target.y;
        spdMul = en.type === "listener" ? 1.55 : 1.42;
        en.alertTimer -= dt;
        if (Math.hypot(en.x - tx, en.y - ty) < 14 || en.alertTimer <= 0) {
          en.state = "alert";
          en.alertTimer = 2.1;
          sound.playAlert("alert", xToPan(en.x));
        }
      } else if (en.state === "alert") {
        en.alertTimer -= dt;
        if (en.alertTimer <= 0) en.state = "patrol";
      } else {
        const pt = en.pts[en.ptIdx];
        tx = pt.x;
        ty = pt.y;
        if (Math.hypot(en.x - tx, en.y - ty) < 10) {
          en.ptIdx = (en.ptIdx + 1) % en.pts.length;
        }
      }

      const dx = tx - en.x;
      const dy = ty - en.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const step = en.speed * spdMul * dt;
        const prevX = en.x;
        const prevY = en.y;
        en.x += (dx / dist) * step;
        en.y += (dy / dist) * step;
        resolveObstacles(en, obstacles);

        // Simple wall-sliding fallback if stuck against a corner during chase
        if (en.state === "chase" && Math.hypot(en.x - prevX, en.y - prevY) < step * 0.25) {
          en.x = prevX + (Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dx || 1) * step * 0.9);
          en.y = prevY + (Math.abs(dy) >= Math.abs(dx) ? 0 : Math.sign(dy || 1) * step * 0.9);
          resolveObstacles(en, obstacles);
        }
      }

      const pDist = Math.hypot(en.x - state.player.x, en.y - state.player.y);
      if (en.state === "chase" || pDist < 145) {
        const dScore = Math.max(0, 1 - pDist / 210) * (en.state === "chase" ? 1.0 : 0.6);
        maxDanger = Math.max(maxDanger, dScore);
      }

      if (pDist < en.r + state.player.r - 2) {
        state.gameState = "dead";
        state.shake = 10;
        sound.playDeath();
        spawnParticles(state.player.x, state.player.y, "#ff3b5c", 22, 140);
        modalBadge.textContent = "CAPTURED";
        modalBadge.className = "modal-badge danger";
        modalTitle.textContent = "你被循声捕手抓住了";
        modalDesc.textContent = "试着按住 Shift 静步潜行、绕开碎玻璃，或用右键 / E 键投掷诱饵石子调虎离山。";
        modalStats.textContent = `本局存活 ${levelElapsed.toFixed(1)}s · 惊动 ${alertTriggeredCount} 次 · 发射回声 ${echoCount} 次`;
        btnModalAction.textContent = "立刻重试";
        overlay.classList.remove("hidden");
        break;
      }
    }

    state.dangerLevel += (maxDanger - state.dangerLevel) * Math.min(1, dt * 6);
    if (state.dangerLevel > 0.28) {
      heartbeatTimer -= dt;
      if (heartbeatTimer <= 0) {
        sound.playHeartbeat(state.dangerLevel);
        heartbeatTimer = Math.max(0.42, 1.05 - state.dangerLevel * 0.65);
      }
    } else {
      heartbeatTimer = 0.2;
    }

    // Victory check
    const allCollected = state.keysList.every((k) => k.taken);
    if (state.gameState === "playing" && allCollected && Math.hypot(state.player.x - currentLevel.exit.x, state.player.y - currentLevel.exit.y) < currentLevel.exit.r + state.player.r) {
      state.gameState = "won";
      sound.playWin();
      spawnParticles(currentLevel.exit.x, currentLevel.exit.y, "#4ade80", 28, 150);

      const { rank, label } = computeRank();
      let recordStr = "";

      if (isEndlessMode) {
        save.endlessCleared = (save.endlessCleared || 0) + 1;
        persistSave();
        recordStr = `无尽深渊累计通关 ${save.endlessCleared} 次`;
      } else {
        save.cleared[levelIdx] = true;
        const prevBest = save.bestTime[levelIdx];
        const isNewBest = !prevBest || levelElapsed < prevBest;
        if (isNewBest) save.bestTime[levelIdx] = levelElapsed;
        if (rankValue(rank) > rankValue(save.bestRank[levelIdx])) {
          save.bestRank[levelIdx] = rank;
        }
        persistSave();
        initSelect();
        recordStr = isNewBest ? "🏆 刷新最快纪录！" : `历史最佳 ${save.bestTime[levelIdx].toFixed(1)}s`;
      }

      modalBadge.textContent = label;
      modalBadge.className = `modal-badge rank-${rank.toLowerCase()}`;
      modalStats.textContent = `耗时 ${levelElapsed.toFixed(1)}s · 惊动 ${alertTriggeredCount} 次 · 剩余石子 ${state.pebblesLeft} · ${recordStr}`;

      if (isEndlessMode) {
        modalTitle.textContent = `逃出 ${currentLevel.name}！`;
        modalDesc.textContent = "黑暗迷宫已被征服，准备好进入下一层随机深渊了吗？";
        btnModalAction.textContent = "生成下一张随机迷宫";
      } else if (levelIdx < NS.LEVELS.length - 1) {
        modalTitle.textContent = `逃出 ${currentLevel.name}！`;
        modalDesc.textContent = alertTriggeredCount === 0
          ? "零惊动幽灵潜行！暗处捕手甚至未曾察觉你的存在。"
          : "你成功在漆黑中带走全部能源核心。";
        btnModalAction.textContent = "进入下一关";
      } else {
        modalTitle.textContent = "全 8 关完美潜行通关！";
        modalDesc.textContent = "你已精通回声潜行的全部奥义，欢迎挑战无尽深渊模式。";
        btnModalAction.textContent = "挑战无尽深渊";
      }
      overlay.classList.remove("hidden");
    }

    updateHUD();
  }

  let last = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    update(dt);
    renderer.render(state);
    requestAnimationFrame(loop);
  }

  function releaseCharge() {
    if (!state.charging) return;
    state.charging = false;
    const radius = 145 + state.chargeTime * 275;
    state.chargeTime = 0;
    echoCount++;
    emitWave(state.player.x, state.player.y, radius, "#5ef2ff", { alertEnemies: true });
  }

  // Input handlers
  window.addEventListener("blur", () => {
    keysDown = {};
    state.charging = false;
    state.chargeTime = 0;
  });

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === "Escape" || e.code === "KeyP") {
      if (!guideOverlay.classList.contains("hidden")) {
        guideOverlay.classList.add("hidden");
        return;
      }
      if (state.gameState === "playing") showPauseModal();
      else if (state.gameState === "paused") resumeGame();
      return;
    }
    if (e.code === "KeyH") {
      guideOverlay.classList.toggle("hidden");
      return;
    }
    if (e.code === "KeyM") {
      btnMute.click();
      return;
    }

    keysDown[e.code] = true;
    if (e.code === "Space" && !state.charging && state.gameState === "playing") {
      state.charging = true;
      state.chargeTime = 0;
    }
    if (e.code === "KeyE") throwPebble(false);
    if (e.code === "KeyR") {
      if (isEndlessMode) loadEndlessLevel(currentLevel.seed);
      else loadLevel(levelIdx);
    }
    if (e.code === "Enter" && state.gameState !== "playing") {
      btnModalAction.click();
    }
  });

  window.addEventListener("keyup", (e) => {
    keysDown[e.code] = false;
    if (e.code === "Space") releaseCharge();
  });

  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.x = ((e.clientX - r.left) / r.width) * W;
    state.mouse.y = ((e.clientY - r.top) / r.height) * H;
    state.mouseInCanvas = true;
  });
  canvas.addEventListener("mouseleave", () => {
    state.mouseInCanvas = false;
  });
  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0 && state.gameState === "playing") {
      state.charging = true;
      state.chargeTime = 0;
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) releaseCharge();
  });
  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    throwPebble(false);
  });

  // Touch controls
  const dirMap = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };
  document.querySelectorAll(".pad-btn").forEach((btn) => {
    const code = dirMap[btn.dataset.dir];
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); keysDown[code] = true; });
    btn.addEventListener("pointerup", () => { keysDown[code] = false; });
    btn.addEventListener("pointercancel", () => { keysDown[code] = false; });
    btn.addEventListener("pointerleave", () => { keysDown[code] = false; });
  });
  btnTouchEcho.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (state.gameState === "playing") { state.charging = true; state.chargeTime = 0; }
  });
  btnTouchEcho.addEventListener("pointerup", releaseCharge);
  btnTouchEcho.addEventListener("pointercancel", releaseCharge);
  btnTouchPebble.addEventListener("click", () => throwPebble(true));
  if (btnTouchStealth) {
    btnTouchStealth.addEventListener("click", () => {
      state.touchStealth = !state.touchStealth;
      btnTouchStealth.classList.toggle("active", state.touchStealth);
      btnTouchStealth.textContent = state.touchStealth ? "静步潜行：开" : "静步潜行：关";
    });
  }

  // UI buttons
  levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value)));
  btnEndless.addEventListener("click", () => loadEndlessLevel());
  btnReset.addEventListener("click", () => {
    if (isEndlessMode) loadEndlessLevel(currentLevel.seed);
    else loadLevel(levelIdx);
  });
  btnPause.addEventListener("click", () => {
    if (state.gameState === "playing") showPauseModal();
    else if (state.gameState === "paused") resumeGame();
  });
  btnGuide.addEventListener("click", () => guideOverlay.classList.remove("hidden"));
  btnCloseGuide.addEventListener("click", () => guideOverlay.classList.add("hidden"));
  guideOverlay.addEventListener("click", (e) => {
    if (e.target === guideOverlay) guideOverlay.classList.add("hidden");
  });

  btnMute.addEventListener("click", () => {
    save.muted = !save.muted;
    sound.setMuted(save.muted);
    btnMute.textContent = save.muted ? "🔇" : "🔊";
    persistSave();
  });

  btnModalAction.addEventListener("click", () => {
    if (state.gameState === "paused") {
      resumeGame();
      return;
    }
    if (state.gameState === "won") {
      if (isEndlessMode) {
        loadEndlessLevel();
      } else if (levelIdx < NS.LEVELS.length - 1) {
        loadLevel(levelIdx + 1);
      } else {
        loadEndlessLevel();
      }
    } else {
      if (isEndlessMode) loadEndlessLevel(currentLevel.seed);
      else loadLevel(levelIdx);
    }
  });

  btnModalRetry.addEventListener("click", () => {
    if (isEndlessMode) loadEndlessLevel(currentLevel.seed);
    else loadLevel(levelIdx);
  });

  initSelect();
  loadLevel(0);
  requestAnimationFrame(loop);
})(window);
