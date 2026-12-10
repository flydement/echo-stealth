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
  const btnDaily = document.getElementById("btnDaily");
  const btnEndless = document.getElementById("btnEndless");
  const btnEditor = document.getElementById("btnEditor");
  const btnReset = document.getElementById("btnReset");
  const btnPause = document.getElementById("btnPause");
  const btnGuide = document.getElementById("btnGuide");
  const btnMute = document.getElementById("btnMute");

  const editorBar = document.getElementById("editorBar");
  const btnEdPlay = document.getElementById("btnEdPlay");
  const btnEdClear = document.getElementById("btnEdClear");
  const btnEdExport = document.getElementById("btnEdExport");
  const btnEdImport = document.getElementById("btnEdImport");
  const btnEdClose = document.getElementById("btnEdClose");

  const hudLevel = document.getElementById("hudLevel");
  const hudKeys = document.getElementById("hudKeys");
  const hudPebbles = document.getElementById("hudPebbles");
  const hudDash = document.getElementById("hudDash");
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
  const tabGuide = document.getElementById("tabGuide");
  const tabAchievements = document.getElementById("tabAchievements");
  const panelGuide = document.getElementById("panelGuide");
  const panelAchievements = document.getElementById("panelAchievements");
  const achievementList = document.getElementById("achievementList");

  const achievementToast = document.getElementById("achievementToast");
  const toastTitle = document.getElementById("toastTitle");
  const toastDesc = document.getElementById("toastDesc");

  const btnTouchEcho = document.getElementById("btnTouchEcho");
  const btnTouchDash = document.getElementById("btnTouchDash");
  const btnTouchPebble = document.getElementById("btnTouchPebble");
  const btnTouchStealth = document.getElementById("btnTouchStealth");

  // Achievements Catalog
  const ACHIEVEMENTS = [
    { id: "first_ghost", name: "幽灵初现", desc: "首次以零惊动状态完成任意关卡" },
    { id: "s_collector", name: "完美静默", desc: "累计获得 5 个 S 级幽灵评价" },
    { id: "all_clear", name: "回声大师", desc: "通关全部 12 个手工主题关卡" },
    { id: "ricochet", name: "弹射艺术", desc: "利用石子撞墙反弹成功引开捕手或触发机关" },
    { id: "shadow_dash", name: "暗影步法", desc: "在实战中使用暗影闪避 (Q)" },
    { id: "abyss_3", name: "深渊行者", desc: "在无尽深渊中突破第 3 层" },
    { id: "daily_clear", name: "每日潜行者", desc: "完成一次每日挑战种子关卡" },
    { id: "creator", name: "暗影造物主", desc: "使用关卡编辑器试玩自制关卡" }
  ];

  // Save System (v3 with v2/v1 migration)
  const STORE_KEY_V3 = "echo_stealth_save_v3";
  const STORE_KEY_V2 = "echo_stealth_save_v2";
  const STORE_KEY_V1 = "echo_stealth_save_v1";
  let save = {
    cleared: {},
    bestTime: {},
    bestRank: {},
    endlessBestFloor: 0,
    endlessCleared: 0,
    dailyCleared: {},
    achievements: {},
    muted: false
  };

  try {
    const rawV3 = localStorage.getItem(STORE_KEY_V3);
    const rawV2 = !rawV3 ? localStorage.getItem(STORE_KEY_V2) : null;
    const rawV1 = !rawV3 && !rawV2 ? localStorage.getItem(STORE_KEY_V1) : null;
    const parsed = JSON.parse(rawV3 || rawV2 || rawV1 || "null");
    if (parsed && typeof parsed === "object") {
      save.cleared = parsed.cleared || {};
      save.bestTime = parsed.bestTime || {};
      save.bestRank = parsed.bestRank || {};
      save.endlessBestFloor = parsed.endlessBestFloor || 0;
      save.endlessCleared = parsed.endlessCleared || 0;
      save.dailyCleared = parsed.dailyCleared || {};
      save.achievements = parsed.achievements || {};
      save.muted = !!parsed.muted;
    }
  } catch (e) {}

  function persistSave() {
    try { localStorage.setItem(STORE_KEY_V3, JSON.stringify(save)); } catch (e) {}
  }

  let toastTimeout = null;
  function unlockAchievement(id) {
    if (save.achievements[id]) return;
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return;
    save.achievements[id] = true;
    persistSave();
    renderAchievementsUI();
    sound.playAchievement();
    toastTitle.textContent = `🏆 解锁成就 · ${ach.name}`;
    toastDesc.textContent = ach.desc;
    achievementToast.classList.remove("hidden");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      achievementToast.classList.add("hidden");
    }, 3400);
  }

  function renderAchievementsUI() {
    if (!achievementList) return;
    achievementList.innerHTML = "";
    ACHIEVEMENTS.forEach((a) => {
      const done = !!save.achievements[a.id];
      const div = document.createElement("div");
      div.className = "ach-item" + (done ? " unlocked" : "");
      div.innerHTML = `<span class="ach-icon">${done ? "🏆" : "🔒"}</span><div><strong>${a.name}</strong><p>${a.desc}</p></div>`;
      achievementList.appendChild(div);
    });
  }

  sound.setMuted(save.muted);
  btnMute.textContent = save.muted ? "🔇" : "🔊";

  // Game Mode & State
  let levelIdx = 0;
  let currentLevel = null;
  let mode = "campaign"; // campaign | endless | daily | custom
  let endlessSeed = Math.floor(Date.now() % 100000);
  let endlessFloor = 1;

  const state = {
    time: 0,
    level: null,
    editorActive: false,
    player: { x: 0, y: 0, r: 11 },
    stealth: false,
    touchStealth: false,
    charging: false,
    chargeTime: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashMaxCooldown: 4.5,
    dashDir: { x: 1, y: 0 },
    dashGhosts: [],
    wetTimer: 0,
    pebblesLeft: 3,
    keysList: [],
    stashes: [],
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
    aimPreview: null,
    gameState: "playing",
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

  // Editor instance
  const editor = new NS.LevelEditor(canvas);
  NS.editor = editor;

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

  function computePebbleAimPreview(obstacles) {
    if (!state.mouseInCanvas || state.pebblesLeft <= 0) {
      state.aimPreview = null;
      return;
    }
    const p = state.player;
    const dx = state.mouse.x - p.x;
    const dy = state.mouse.y - p.y;
    const rawDist = Math.hypot(dx, dy);
    if (rawDist < 22) {
      state.aimPreview = null;
      return;
    }
    const maxDist = Math.min(235, rawDist);
    const ux = dx / rawDist;
    const uy = dy / rawDist;

    let hitDist = maxDist;
    let hitRect = null;
    for (const ob of obstacles) {
      const d = rayRectDistance(p.x, p.y, ux, uy, ob);
      if (d < hitDist) {
        hitDist = d;
        hitRect = ob;
      }
    }

    const pts = [{ x: p.x, y: p.y }];
    if (!hitRect || hitDist >= maxDist - 2) {
      pts.push({ x: p.x + ux * maxDist, y: p.y + uy * maxDist });
    } else {
      const bx = p.x + ux * Math.max(0, hitDist - 2);
      const by = p.y + uy * Math.max(0, hitDist - 2);
      pts.push({ x: bx, y: by });

      const remDist = (maxDist - hitDist) * 0.65;
      if (remDist > 12) {
        const hitX = pointInRect(bx + ux * 5, by, hitRect);
        const hitY = pointInRect(bx, by + uy * 5, hitRect);
        const rux = hitX ? -ux : ux;
        const ruy = hitY ? -uy : uy;
        let secondDist = remDist;
        for (const ob of obstacles) {
          const d2 = rayRectDistance(bx, by, rux, ruy, ob);
          if (d2 < secondDist) secondDist = d2;
        }
        pts.push({ x: bx + rux * Math.max(0, secondDist - 2), y: by + ruy * Math.max(0, secondDist - 2) });
      }
    }
    state.aimPreview = { points: pts };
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
      fromRicochet: !!options.fromRicochet,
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
    if (mode === "campaign") {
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
    const water = (lv.water || []).map((w) => ({ ...w, memory: 0 }));
    return { ...lv, glass, carpets, water };
  }

  function setModeButtons() {
    btnEndless.classList.toggle("active", mode === "endless");
    btnDaily.classList.toggle("active", mode === "daily");
    btnEditor.classList.toggle("active", state.editorActive);
  }

  function loadLevelData(lvObj) {
    state.editorActive = false;
    editorBar.classList.add("hidden");
    setModeButtons();

    currentLevel = decorateLevelFeatures(lvObj);
    state.level = currentLevel;
    state.player = { x: currentLevel.spawn.x, y: currentLevel.spawn.y, r: 11 };
    state.pebblesLeft = currentLevel.pebbles;
    state.keysList = (currentLevel.keys || []).map((k) => ({ ...k, taken: false }));
    state.stashes = (currentLevel.stashes || []).map((s) => ({ ...s, taken: false, memory: 0 }));
    state.switches = (currentLevel.switches || []).map((s) => ({ ...s, activated: false, memory: 0 }));
    state.gates = (currentLevel.gates || []).map((g) => ({ ...g, open: false, memory: 0 }));
    state.relays = (currentLevel.relays || []).map((r) => ({ ...r, cooldown: 0, flash: 0, memory: 0 }));
    state.enemies = (currentLevel.enemies || []).map((e) => ({
      type: e.type || "patrol",
      x: e.x, y: e.y, r: 13,
      pts: e.pts && e.pts.length ? e.pts : [{ x: e.x, y: e.y }],
      ptIdx: 0,
      speed: e.speed,
      sense: e.sense,
      state: "patrol",
      target: null,
      alertTimer: 0,
      revealAlpha: 0,
      heading: 0,
      pulseInterval: e.pulseInterval || 3.4,
      pulseRadius: e.pulseRadius || 215,
      pulseTimer: 1.8 + Math.random() * 1.2
    }));

    state.waves = [];
    state.echoTraces = [];
    state.pebblesFlying = [];
    state.particles = [];
    state.dashGhosts = [];
    state.charging = false;
    state.chargeTime = 0;
    state.dashTimer = 0;
    state.dashCooldown = 0;
    state.wetTimer = 0;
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
    mode = "campaign";
    levelIdx = idx;
    levelSelect.value = idx;
    loadLevelData(NS.LEVELS[idx]);
  }

  function loadEndlessLevel(resetFloor) {
    mode = "endless";
    if (resetFloor) {
      endlessFloor = 1;
      endlessSeed = Math.floor(Date.now() % 100000);
    }
    const lv = NS.generateProceduralLevel(endlessSeed, endlessFloor, false);
    loadLevelData(lv);
  }

  function loadDailyLevel() {
    mode = "daily";
    const seed = NS.getDailySeed();
    const lv = NS.generateProceduralLevel(seed, 2, true);
    loadLevelData(lv);
  }

  function triggerDash() {
    if (state.gameState !== "playing" || state.editorActive) return;
    if (state.dashCooldown > 0 || state.dashTimer > 0) return;

    let dx = 0, dy = 0;
    if (keysDown["KeyW"] || keysDown["ArrowUp"]) dy -= 1;
    if (keysDown["KeyS"] || keysDown["ArrowDown"]) dy += 1;
    if (keysDown["KeyA"] || keysDown["ArrowLeft"]) dx -= 1;
    if (keysDown["KeyD"] || keysDown["ArrowRight"]) dx += 1;
    if (dx === 0 && dy === 0) {
      dx = lastMoveDir.x;
      dy = lastMoveDir.y;
    }
    const len = Math.hypot(dx, dy) || 1;
    state.dashDir = { x: dx / len, y: dy / len };
    state.dashTimer = 0.17;
    state.dashCooldown = state.dashMaxCooldown;
    sound.playDash(xToPan(state.player.x));
    spawnParticles(state.player.x, state.player.y, "#34d399", 8, 70);
    unlockAchievement("shadow_dash");
  }

  function throwPebble(useFacing) {
    if (state.gameState !== "playing" || state.editorActive || state.pebblesLeft <= 0) return;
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
    if (mode === "endless") hudLevel.textContent = `无尽 F${endlessFloor}`;
    else if (mode === "daily") hudLevel.textContent = `每日挑战`;
    else if (mode === "custom") hudLevel.textContent = `自制关卡`;
    else hudLevel.textContent = `${levelIdx + 1} / ${NS.LEVELS.length}`;

    const collected = state.keysList.filter((k) => k.taken).length;
    hudKeys.textContent = `${collected} / ${state.keysList.length}`;
    hudPebbles.textContent = state.pebblesLeft;
    hudDash.textContent = state.dashCooldown > 0 ? `${state.dashCooldown.toFixed(1)}s` : "就绪 (Q)";
    hudDash.className = state.dashCooldown > 0 ? "muted" : "calm";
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
    modalStats.textContent = `当前耗时 ${levelElapsed.toFixed(1)}s · 惊动 ${alertTriggeredCount} 次 · 回声 ${echoCount} 次`;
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
    if (state.editorActive || state.gameState !== "playing") return;

    levelElapsed += dt;
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 18);
    if (state.dashCooldown > 0) state.dashCooldown = Math.max(0, state.dashCooldown - dt);
    if (state.wetTimer > 0) state.wetTimer = Math.max(0, state.wetTimer - dt);

    const obstacles = getActiveObstacles();
    computePebbleAimPreview(obstacles);

    state.stealth = !!(keysDown["ShiftLeft"] || keysDown["ShiftRight"] || state.touchStealth);
    if (state.charging) {
      state.chargeTime = Math.min(1.1, state.chargeTime + dt);
    }

    // Player movement or Shadow Dash
    let isMoving = false;
    if (state.dashTimer > 0) {
      state.dashTimer = Math.max(0, state.dashTimer - dt);
      state.player.x += state.dashDir.x * 520 * dt;
      state.player.y += state.dashDir.y * 520 * dt;
      resolveObstacles(state.player, obstacles);
      state.dashGhosts.push({ x: state.player.x, y: state.player.y, alpha: 0.7 });
    } else {
      let mx = 0, my = 0;
      if (keysDown["KeyW"] || keysDown["ArrowUp"]) my -= 1;
      if (keysDown["KeyS"] || keysDown["ArrowDown"]) my += 1;
      if (keysDown["KeyA"] || keysDown["ArrowLeft"]) mx -= 1;
      if (keysDown["KeyD"] || keysDown["ArrowRight"]) mx += 1;
      isMoving = mx !== 0 || my !== 0;
      if (mx !== 0 && my !== 0) { mx *= Math.SQRT1_2; my *= Math.SQRT1_2; }
      if (isMoving) { lastMoveDir.x = mx; lastMoveDir.y = my; }

      const inWater = currentLevel.water.some((w) => pointInRect(state.player.x, state.player.y, w));
      let spd = 168;
      if (state.charging) spd = 92;
      else if (state.stealth) spd = 96;
      if (inWater) spd *= 0.72;

      state.player.x += mx * spd * dt;
      state.player.y += my * spd * dt;
      resolveObstacles(state.player, obstacles);

      if (inWater) state.wetTimer = 2.5;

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
          } else if (inWater) {
            const rad = state.stealth ? 98 : 195;
            emitWave(state.player.x, state.player.y, rad, "#38bdf8", { alertEnemies: true, silentAudio: true });
            sound.playStep("water", xToPan(state.player.x));
            spawnParticles(state.player.x, state.player.y, "#7dd3fc", 6, 65);
            stepCooldown = state.stealth ? 0.54 : 0.42;
          } else if (onCarpet) {
            emitWave(state.player.x, state.player.y, 48, "rgba(52, 211, 153, 0.5)", { alertEnemies: false, silentAudio: true, canTriggerSwitch: false });
            stepCooldown = 0.5;
          } else if (state.stealth) {
            emitWave(state.player.x, state.player.y, 52, "rgba(52, 211, 153, 0.45)", { alertEnemies: false, silentAudio: true, canTriggerSwitch: false });
            sound.playStep("stealth", xToPan(state.player.x));
            stepCooldown = 0.55;
          } else if (state.wetTimer > 0) {
            emitWave(state.player.x, state.player.y, 122, "#7dd3fc", { alertEnemies: true, silentAudio: true, canTriggerSwitch: false });
            sound.playStep("water", xToPan(state.player.x));
            stepCooldown = 0.42;
          } else {
            emitWave(state.player.x, state.player.y, 92, "rgba(94, 242, 255, 0.65)", { alertEnemies: true, silentAudio: true, canTriggerSwitch: false });
            sound.playStep("normal", xToPan(state.player.x));
            stepCooldown = 0.42;
          }
        }
      }
    }

    // Fade dash ghosts
    for (let i = state.dashGhosts.length - 1; i >= 0; i--) {
      state.dashGhosts[i].alpha -= dt * 3.8;
      if (state.dashGhosts[i].alpha <= 0) state.dashGhosts.splice(i, 1);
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
          const hitX = pointInRect(nx, pb.y, hitWall);
          const hitY = pointInRect(pb.x, ny, hitWall);
          if (hitX) pb.vx = -pb.vx * 0.65;
          if (hitY) pb.vy = -pb.vy * 0.65;
          emitWave(pb.x, pb.y, 130, "#c4b5fd", { alertEnemies: true, silentAudio: true, fromRicochet: true });
          sound.playPebbleLand(xToPan(pb.x));
          spawnParticles(pb.x, pb.y, "#c4b5fd", 5, 55);
        } else {
          emitWave(pb.x, pb.y, 305, "#a78bfa", { alertEnemies: true, silentAudio: true, fromRicochet: pb.bounced });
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
        emitWave(pb.x, pb.y, 305, "#a78bfa", { alertEnemies: true, silentAudio: true, fromRicochet: pb.bounced });
        sound.playPebbleLand(xToPan(pb.x));
        spawnParticles(pb.x, pb.y, "#a78bfa", 10, 95);
        state.pebblesFlying.splice(i, 1);
      }
    }

    // Decay timers & floor memory
    for (const rl of state.relays) {
      if (rl.cooldown > 0) rl.cooldown = Math.max(0, rl.cooldown - dt);
      if (rl.flash > 0) rl.flash = Math.max(0, rl.flash - dt * 2.2);
      if (rl.memory > 0) rl.memory = Math.max(0, rl.memory - dt * 0.12);
    }
    for (const g of currentLevel.glass) if (g.memory > 0) g.memory = Math.max(0, g.memory - dt * 0.1);
    for (const c of currentLevel.carpets) if (c.memory > 0) c.memory = Math.max(0, c.memory - dt * 0.1);
    for (const w of currentLevel.water) if (w.memory > 0) w.memory = Math.max(0, w.memory - dt * 0.1);
    for (const st of state.stashes) if (st.memory > 0) st.memory = Math.max(0, st.memory - dt * 0.1);
    for (const s of state.switches) if (s.memory > 0) s.memory = Math.max(0, s.memory - dt * 0.1);
    for (const g of state.gates) if (g.memory > 0) g.memory = Math.max(0, g.memory - dt * 0.1);

    // Update sound waves
    for (let i = state.waves.length - 1; i >= 0; i--) {
      const wv = state.waves[i];
      const prevR = wv.r;
      wv.r += wv.speed * dt;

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

      for (const g of currentLevel.glass) {
        const d = Math.hypot(g.x + g.w / 2 - wv.x, g.y + g.h / 2 - wv.y);
        if (d >= prevR - 10 && d <= wv.r + 10) g.memory = Math.max(g.memory, 0.52);
      }
      for (const c of currentLevel.carpets) {
        const d = Math.hypot(c.x + c.w / 2 - wv.x, c.y + c.h / 2 - wv.y);
        if (d >= prevR - 10 && d <= wv.r + 10) c.memory = Math.max(c.memory, 0.48);
      }
      for (const w of currentLevel.water) {
        const d = Math.hypot(w.x + w.w / 2 - wv.x, w.y + w.h / 2 - wv.y);
        if (d >= prevR - 10 && d <= wv.r + 10) w.memory = Math.max(w.memory, 0.55);
      }
      for (const st of state.stashes) {
        if (st.taken) continue;
        const d = Math.hypot(st.x - wv.x, st.y - wv.y);
        if (d >= prevR - 10 && d <= wv.r + 10) st.memory = Math.max(st.memory, 0.65);
      }

      if (wv.canTriggerSwitch && !wv.isHunter) {
        for (const sw of state.switches) {
          const d = Math.hypot(sw.x - wv.x, sw.y - wv.y);
          if (d >= prevR - 12 && d <= wv.r + 12) {
            sw.memory = 0.7;
            if (!sw.activated && hasLineOfSight(wv.x, wv.y, sw.x, sw.y, obstacles)) {
              sw.activated = true;
              if (wv.fromRicochet) unlockAchievement("ricochet");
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

      if (wv.isHunter) {
        const pd = Math.hypot(state.player.x - wv.x, state.player.y - wv.y);
        if (pd >= prevR - 12 && pd <= wv.r + 12 && isMoving && !state.stealth && state.dashTimer <= 0 && hasLineOfSight(wv.x, wv.y, state.player.x, state.player.y, obstacles)) {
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

      if (wv.alertEnemies) {
        for (const en of state.enemies) {
          const d = Math.hypot(en.x - wv.x, en.y - wv.y);
          if (d >= prevR - 16 && d <= wv.r + 16) {
            const los = hasLineOfSight(wv.x, wv.y, en.x, en.y, obstacles);
            const effRange = wv.maxR * en.sense * (los ? 1.0 : 0.65);
            if (effRange >= d) {
              if (wv.fromRicochet) unlockAchievement("ricochet");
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

    for (let i = state.echoTraces.length - 1; i >= 0; i--) {
      state.echoTraces[i].alpha -= dt * 0.24;
      if (state.echoTraces[i].alpha <= 0) state.echoTraces.splice(i, 1);
    }
    if (state.echoTraces.length > 900) {
      state.echoTraces.splice(0, state.echoTraces.length - 900);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.alpha -= pt.decay * dt;
      if (pt.alpha <= 0) state.particles.splice(i, 1);
    }

    // Pick up energy cores
    for (const k of state.keysList) {
      if (!k.taken && Math.hypot(state.player.x - k.x, state.player.y - k.y) < state.player.r + 14) {
        k.taken = true;
        sound.playKeyPickup(xToPan(k.x));
        spawnParticles(k.x, k.y, "#ffd166", 16, 115);
        emitWave(k.x, k.y, 145, "#ffd166", { alertEnemies: false, silentAudio: true, canTriggerSwitch: false });
      }
    }

    // Pick up pebble stashes
    for (const st of state.stashes) {
      if (!st.taken && Math.hypot(state.player.x - st.x, state.player.y - st.y) < state.player.r + 13) {
        st.taken = true;
        state.pebblesLeft += st.amount || 2;
        sound.playStashPickup(xToPan(st.x));
        spawnParticles(st.x, st.y, "#c4b5fd", 12, 95);
      }
    }

    // Update enemies
    let maxDanger = 0;
    for (const en of state.enemies) {
      if (en.revealAlpha > 0) en.revealAlpha = Math.max(0, en.revealAlpha - dt * 0.35);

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
        en.heading = Math.atan2(dy, dx);
        const step = en.speed * spdMul * dt;
        const prevX = en.x;
        const prevY = en.y;
        en.x += (dx / dist) * step;
        en.y += (dy / dist) * step;
        resolveObstacles(en, obstacles);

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
        modalDesc.textContent = "试着按住 Shift 静步潜行、按 Q 暗影闪避，或用右键 / E 键反弹石子调虎离山。";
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
      if (alertTriggeredCount === 0) unlockAchievement("first_ghost");

      let recordStr = "";
      if (mode === "endless") {
        save.endlessCleared = (save.endlessCleared || 0) + 1;
        if (endlessFloor > (save.endlessBestFloor || 0)) save.endlessBestFloor = endlessFloor;
        if (endlessFloor >= 3) unlockAchievement("abyss_3");
        persistSave();
        recordStr = `最高抵达第 ${save.endlessBestFloor} 层 · 累计 ${save.endlessCleared} 层`;
      } else if (mode === "daily") {
        const key = String(currentLevel.seed);
        const prev = save.dailyCleared[key];
        if (!prev || levelElapsed < prev) save.dailyCleared[key] = levelElapsed;
        unlockAchievement("daily_clear");
        persistSave();
        recordStr = `今日最佳 ${save.dailyCleared[key].toFixed(1)}s`;
      } else if (mode === "custom") {
        recordStr = "自定义工坊试玩通关！";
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

        const clearedAll = NS.LEVELS.every((_, i) => save.cleared[i]);
        if (clearedAll) unlockAchievement("all_clear");
        const sTotal = NS.LEVELS.filter((_, i) => save.bestRank[i] === "S").length;
        if (sTotal >= 5) unlockAchievement("s_collector");
        recordStr = isNewBest ? "🏆 刷新最快纪录！" : `历史最佳 ${save.bestTime[levelIdx].toFixed(1)}s`;
      }

      modalBadge.textContent = label;
      modalBadge.className = `modal-badge rank-${rank.toLowerCase()}`;
      modalStats.textContent = `耗时 ${levelElapsed.toFixed(1)}s · 惊动 ${alertTriggeredCount} 次 · 剩余石子 ${state.pebblesLeft} · ${recordStr}`;

      if (mode === "endless") {
        modalTitle.textContent = `突破无尽深渊 · 第 ${endlessFloor} 层！`;
        modalDesc.textContent = "更深处的捕手正在苏醒，继续向下一层潜行吧。";
        btnModalAction.textContent = `潜入第 ${endlessFloor + 1} 层`;
      } else if (mode === "daily") {
        modalTitle.textContent = `完成今日挑战 #${currentLevel.seed}！`;
        modalDesc.textContent = "可以点击重玩继续刷新今日速通纪录。";
        btnModalAction.textContent = "再刷一次今日纪录";
      } else if (mode === "custom") {
        modalTitle.textContent = "自制关卡试玩成功！";
        modalDesc.textContent = "你可以返回编辑器继续打磨布局，或导出关卡码分享给朋友。";
        btnModalAction.textContent = "返回关卡编辑器";
      } else if (levelIdx < NS.LEVELS.length - 1) {
        modalTitle.textContent = `逃出 ${currentLevel.name}！`;
        modalDesc.textContent = alertTriggeredCount === 0
          ? "零惊动幽灵潜行！暗处捕手甚至未曾察觉你的存在。"
          : "你成功在漆黑中带走全部能源核心。";
        btnModalAction.textContent = "进入下一关";
      } else {
        modalTitle.textContent = "全 12 关完美潜行通关！";
        modalDesc.textContent = "你已登顶回声潜行之巅，欢迎挑战每日种子或无尽深渊。";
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

  function retryCurrent() {
    if (mode === "endless") loadEndlessLevel(false);
    else if (mode === "daily") loadDailyLevel();
    else if (mode === "custom") loadLevelData(editor.buildPlayableLevel());
    else loadLevel(levelIdx);
  }

  // Input handlers
  window.addEventListener("blur", () => {
    keysDown = {};
    state.charging = false;
    state.chargeTime = 0;
  });

  window.addEventListener("keydown", (e) => {
    if (state.editorActive) {
      if (e.code === "Escape") {
        state.editorActive = false;
        editorBar.classList.add("hidden");
        setModeButtons();
      }
      return;
    }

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
    if (e.code === "KeyQ") triggerDash();
    if (e.code === "KeyE") throwPebble(false);
    if (e.code === "KeyR") retryCurrent();
    if (e.code === "Enter" && state.gameState !== "playing") {
      btnModalAction.click();
    }
  });

  window.addEventListener("keyup", (e) => {
    keysDown[e.code] = false;
    if (e.code === "Space") releaseCharge();
  });

  function canvasCoords(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * W,
      y: ((e.clientY - r.top) / r.height) * H
    };
  }

  canvas.addEventListener("mousemove", (e) => {
    const pos = canvasCoords(e);
    state.mouse.x = pos.x;
    state.mouse.y = pos.y;
    state.mouseInCanvas = true;
    if (state.editorActive) editor.handlePointerMove(pos.x, pos.y);
  });
  canvas.addEventListener("mouseleave", () => {
    state.mouseInCanvas = false;
    if (state.editorActive) editor.handlePointerUp();
  });
  canvas.addEventListener("mousedown", (e) => {
    const pos = canvasCoords(e);
    if (state.editorActive) {
      editor.handlePointerDown(pos.x, pos.y, e.button === 2);
      return;
    }
    if (e.button === 0 && state.gameState === "playing") {
      state.charging = true;
      state.chargeTime = 0;
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (state.editorActive) {
      editor.handlePointerUp();
      return;
    }
    if (e.button === 0) releaseCharge();
  });
  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (state.editorActive) return;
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
  if (btnTouchDash) btnTouchDash.addEventListener("click", triggerDash);
  btnTouchPebble.addEventListener("click", () => throwPebble(true));
  if (btnTouchStealth) {
    btnTouchStealth.addEventListener("click", () => {
      state.touchStealth = !state.touchStealth;
      btnTouchStealth.classList.toggle("active", state.touchStealth);
      btnTouchStealth.textContent = state.touchStealth ? "静步：开" : "静步：关";
    });
  }

  // Editor controls
  function openEditor() {
    state.editorActive = true;
    overlay.classList.add("hidden");
    editorBar.classList.remove("hidden");
    setModeButtons();
  }

  btnEditor.addEventListener("click", () => {
    if (state.editorActive) {
      state.editorActive = false;
      editorBar.classList.add("hidden");
      setModeButtons();
    } else {
      openEditor();
    }
  });

  document.querySelectorAll(".ed-tool").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".ed-tool").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      editor.setTool(btn.dataset.tool);
    });
  });

  btnEdPlay.addEventListener("click", () => {
    mode = "custom";
    unlockAchievement("creator");
    loadLevelData(editor.buildPlayableLevel());
  });
  btnEdClear.addEventListener("click", () => {
    editor.data.innerWalls = [];
    editor.data.glass = [];
    editor.data.carpets = [];
    editor.data.water = [];
    editor.data.stashes = [];
    editor.data.switches = [];
    editor.data.gates = [];
    editor.data.relays = [];
    editor.data.keys = [{ x: 420, y: 260 }];
    editor.data.enemies = [];
  });
  btnEdExport.addEventListener("click", () => {
    const code = editor.exportCode();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        window.alert("关卡分享码已复制到剪贴板！\n\n" + code.slice(0, 80) + "...");
      }).catch(() => {
        window.prompt("复制以下关卡分享码：", code);
      });
    } else {
      window.prompt("复制以下关卡分享码：", code);
    }
  });
  btnEdImport.addEventListener("click", () => {
    const code = window.prompt("请粘贴关卡分享码：");
    if (!code) return;
    if (!editor.importCode(code)) {
      window.alert("关卡码格式无效，请检查后重试。");
    }
  });
  btnEdClose.addEventListener("click", () => {
    state.editorActive = false;
    editorBar.classList.add("hidden");
    setModeButtons();
  });

  // Topbar & Modal UI
  levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value)));
  btnDaily.addEventListener("click", loadDailyLevel);
  btnEndless.addEventListener("click", () => loadEndlessLevel(true));
  btnReset.addEventListener("click", retryCurrent);
  btnPause.addEventListener("click", () => {
    if (state.editorActive) return;
    if (state.gameState === "playing") showPauseModal();
    else if (state.gameState === "paused") resumeGame();
  });
  btnGuide.addEventListener("click", () => {
    renderAchievementsUI();
    guideOverlay.classList.remove("hidden");
  });
  btnCloseGuide.addEventListener("click", () => guideOverlay.classList.add("hidden"));
  guideOverlay.addEventListener("click", (e) => {
    if (e.target === guideOverlay) guideOverlay.classList.add("hidden");
  });

  tabGuide.addEventListener("click", () => {
    tabGuide.classList.add("active");
    tabAchievements.classList.remove("active");
    panelGuide.classList.remove("hidden");
    panelAchievements.classList.add("hidden");
  });
  tabAchievements.addEventListener("click", () => {
    tabAchievements.classList.add("active");
    tabGuide.classList.remove("active");
    panelAchievements.classList.remove("hidden");
    panelGuide.classList.add("hidden");
    renderAchievementsUI();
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
      if (mode === "endless") {
        endlessFloor++;
        loadEndlessLevel(false);
      } else if (mode === "daily") {
        loadDailyLevel();
      } else if (mode === "custom") {
        openEditor();
      } else if (levelIdx < NS.LEVELS.length - 1) {
        loadLevel(levelIdx + 1);
      } else {
        loadEndlessLevel(true);
      }
    } else {
      retryCurrent();
    }
  });

  btnModalRetry.addEventListener("click", retryCurrent);

  initSelect();
  renderAchievementsUI();
  loadLevel(0);
  requestAnimationFrame(loop);
})(window);
