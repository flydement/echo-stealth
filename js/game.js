(function () {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const W = 840;
  const H = 520;

  function setupCanvasDPR() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setupCanvasDPR();
  window.addEventListener("resize", setupCanvasDPR);

  const levelSelect = document.getElementById("levelSelect");
  const btnReset = document.getElementById("btnReset");
  const btnMute = document.getElementById("btnMute");
  const hudLevel = document.getElementById("hudLevel");
  const hudKeys = document.getElementById("hudKeys");
  const hudPebbles = document.getElementById("hudPebbles");
  const hudAlert = document.getElementById("hudAlert");
  const overlay = document.getElementById("overlay");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const modalStats = document.getElementById("modalStats");
  const btnModalAction = document.getElementById("btnModalAction");
  const btnModalRetry = document.getElementById("btnModalRetry");
  const btnTouchEcho = document.getElementById("btnTouchEcho");
  const btnTouchPebble = document.getElementById("btnTouchPebble");

  const STORE_KEY = "echo_stealth_save_v1";
  let save = { cleared: {}, bestTime: {}, muted: false };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        save = {
          cleared: parsed.cleared || {},
          bestTime: parsed.bestTime || {},
          muted: !!parsed.muted
        };
      }
    }
  } catch (e) {}

  function persistSave() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(save)); } catch (e) {}
  }

  let audioCtx = null;
  let muted = save.muted;
  btnMute.textContent = muted ? "🔇" : "🔊";

  function beep(freq, dur, type, vol) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(vol || 0.06, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }

  const LEVELS = [
    {
      name: "第 1 关 · 寂静回廊",
      spawn: { x: 80, y: 260 },
      exit: { x: 760, y: 260, r: 22 },
      pebbles: 3,
      walls: [
        { x: 0, y: 0, w: W, h: 20 }, { x: 0, y: H - 20, w: W, h: 20 },
        { x: 0, y: 0, w: 20, h: H }, { x: W - 20, y: 0, w: 20, h: H },
        { x: 250, y: 20, w: 24, h: 280 },
        { x: 520, y: 220, w: 24, h: 280 }
      ],
      glass: [{ x: 360, y: 360, w: 80, h: 80 }],
      keys: [{ x: 390, y: 110, taken: false }],
      enemies: [
        { x: 420, y: 260, pts: [{ x: 330, y: 260 }, { x: 480, y: 260 }], speed: 78, sense: 1.0 }
      ]
    },
    {
      name: "第 2 关 · 碎玻大厅",
      spawn: { x: 70, y: 440 },
      exit: { x: 760, y: 80, r: 22 },
      pebbles: 4,
      walls: [
        { x: 0, y: 0, w: W, h: 20 }, { x: 0, y: H - 20, w: W, h: 20 },
        { x: 0, y: 0, w: 20, h: H }, { x: W - 20, y: 0, w: 20, h: H },
        { x: 220, y: 140, w: 24, h: 360 },
        { x: 430, y: 20, w: 24, h: 320 },
        { x: 630, y: 180, w: 24, h: 320 }
      ],
      glass: [
        { x: 110, y: 220, w: 70, h: 70 },
        { x: 480, y: 380, w: 110, h: 65 }
      ],
      keys: [
        { x: 120, y: 90, taken: false },
        { x: 540, y: 100, taken: false }
      ],
      enemies: [
        { x: 320, y: 110, pts: [{ x: 320, y: 90 }, { x: 320, y: 430 }], speed: 85, sense: 1.05 },
        { x: 730, y: 360, pts: [{ x: 730, y: 240 }, { x: 730, y: 450 }], speed: 85, sense: 1.1 }
      ]
    },
    {
      name: "第 3 关 · 声东击西",
      spawn: { x: 75, y: 260 },
      exit: { x: 765, y: 260, r: 22 },
      pebbles: 5,
      walls: [
        { x: 0, y: 0, w: W, h: 20 }, { x: 0, y: H - 20, w: W, h: 20 },
        { x: 0, y: 0, w: 20, h: H }, { x: W - 20, y: 0, w: 20, h: H },
        { x: 240, y: 120, w: 340, h: 24 },
        { x: 240, y: 376, w: 340, h: 24 },
        { x: 400, y: 144, w: 24, h: 120 }
      ],
      glass: [
        { x: 320, y: 230, w: 60, h: 60 },
        { x: 450, y: 230, w: 60, h: 60 }
      ],
      keys: [
        { x: 410, y: 70, taken: false },
        { x: 410, y: 450, taken: false }
      ],
      enemies: [
        { x: 300, y: 70, pts: [{ x: 200, y: 70 }, { x: 640, y: 70 }], speed: 95, sense: 1.2 },
        { x: 540, y: 450, pts: [{ x: 640, y: 450 }, { x: 200, y: 450 }], speed: 95, sense: 1.2 }
      ]
    },
    {
      name: "第 4 关 · 深渊回响",
      spawn: { x: 75, y: 80 },
      exit: { x: 760, y: 440, r: 22 },
      pebbles: 5,
      walls: [
        { x: 0, y: 0, w: W, h: 20 }, { x: 0, y: H - 20, w: W, h: 20 },
        { x: 0, y: 0, w: 20, h: H }, { x: W - 20, y: 0, w: 20, h: H },
        { x: 190, y: 20, w: 24, h: 240 },
        { x: 360, y: 240, w: 24, h: 260 },
        { x: 540, y: 20, w: 24, h: 280 },
        { x: 540, y: 380, w: 24, h: 120 }
      ],
      glass: [
        { x: 260, y: 320, w: 70, h: 70 },
        { x: 420, y: 120, w: 80, h: 70 }
      ],
      keys: [
        { x: 100, y: 440, taken: false },
        { x: 450, y: 440, taken: false },
        { x: 740, y: 90, taken: false }
      ],
      enemies: [
        { x: 280, y: 160, pts: [{ x: 280, y: 80 }, { x: 280, y: 420 }], speed: 92, sense: 1.15 },
        { x: 460, y: 260, pts: [{ x: 460, y: 80 }, { x: 460, y: 420 }], speed: 102, sense: 1.25 },
        { x: 670, y: 260, pts: [{ x: 640, y: 120 }, { x: 740, y: 360 }], speed: 98, sense: 1.2 }
      ]
    }
  ];

  let levelIdx = 0;
  let player = { x: 0, y: 0, r: 11 };
  let keysDown = {};
  let mouse = { x: W / 2, y: H / 2 };
  let lastMoveDir = { x: 1, y: 0 };
  let charging = false;
  let chargeTime = 0;
  let stepCooldown = 0;
  let pebblesLeft = 3;
  let keysList = [];
  let enemies = [];
  let waves = [];
  let echoDots = [];
  let pebblesFlying = [];
  let gameState = "playing";
  let levelElapsed = 0;

  function initSelect() {
    levelSelect.innerHTML = "";
    LEVELS.forEach((l, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      const mark = save.cleared[i] ? "✓ " : "";
      const best = save.bestTime[i] ? ` (${save.bestTime[i].toFixed(1)}s)` : "";
      opt.textContent = mark + l.name + best;
      levelSelect.appendChild(opt);
    });
    levelSelect.value = levelIdx;
  }

  function loadLevel(idx) {
    levelIdx = idx;
    levelSelect.value = idx;
    const lv = LEVELS[idx];
    player = { x: lv.spawn.x, y: lv.spawn.y, r: 11 };
    pebblesLeft = lv.pebbles;
    keysList = lv.keys.map((k) => ({ ...k, taken: false }));
    enemies = lv.enemies.map((e) => ({
      x: e.x, y: e.y, r: 13,
      pts: e.pts, ptIdx: 0,
      speed: e.speed, sense: e.sense,
      state: "patrol", target: null, alertTimer: 0
    }));
    waves = [];
    echoDots = [];
    pebblesFlying = [];
    charging = false;
    chargeTime = 0;
    levelElapsed = 0;
    gameState = "playing";
    overlay.classList.add("hidden");
    emitWave(player.x, player.y, 170, "#5ef2ff", false);
    updateHUD();
  }

  function emitWave(x, y, maxR, color, alertEnemies) {
    waves.push({ x, y, r: 6, maxR, speed: 290, color: color || "#5ef2ff", alertEnemies: !!alertEnemies, hitWalls: new Set() });
    const pitch = Math.max(220, 760 - maxR * 1.1);
    beep(pitch, 0.16, "sine", Math.min(0.09, maxR / 2800));
  }

  function throwPebble(useFacing) {
    if (gameState !== "playing" || pebblesLeft <= 0) return;
    pebblesLeft--;
    let ang, dist;
    if (useFacing) {
      ang = Math.atan2(lastMoveDir.y, lastMoveDir.x);
      dist = 175;
    } else {
      ang = Math.atan2(mouse.y - player.y, mouse.x - player.x);
      dist = Math.min(220, Math.hypot(mouse.x - player.x, mouse.y - player.y));
    }
    pebblesFlying.push({
      x: player.x, y: player.y,
      vx: Math.cos(ang) * 340, vy: Math.sin(ang) * 340,
      remain: Math.max(0.15, dist / 340)
    });
    beep(620, 0.08, "triangle", 0.05);
    updateHUD();
  }

  function resolveWalls(ent) {
    const lv = LEVELS[levelIdx];
    for (const w of lv.walls) {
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

  function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function updateHUD() {
    hudLevel.textContent = `${levelIdx + 1} / ${LEVELS.length}`;
    const collected = keysList.filter((k) => k.taken).length;
    hudKeys.textContent = `${collected} / ${keysList.length}`;
    hudPebbles.textContent = pebblesLeft;
    const anyChase = enemies.some((e) => e.state === "chase");
    const anyAlert = enemies.some((e) => e.state === "alert");
    hudAlert.className = anyChase ? "chase" : anyAlert ? "alert" : "calm";
    hudAlert.textContent = anyChase ? "已被惊动！" : anyAlert ? "警觉搜寻" : "潜行中";
  }

  function update(dt) {
    if (gameState !== "playing") return;
    levelElapsed += dt;
    const lv = LEVELS[levelIdx];

    if (charging) {
      chargeTime = Math.min(1.1, chargeTime + dt);
    }

    let mx = 0, my = 0;
    if (keysDown["KeyW"] || keysDown["ArrowUp"]) my -= 1;
    if (keysDown["KeyS"] || keysDown["ArrowDown"]) my += 1;
    if (keysDown["KeyA"] || keysDown["ArrowLeft"]) mx -= 1;
    if (keysDown["KeyD"] || keysDown["ArrowRight"]) mx += 1;
    if (mx !== 0 && my !== 0) { mx *= Math.SQRT1_2; my *= Math.SQRT1_2; }
    if (mx !== 0 || my !== 0) { lastMoveDir.x = mx; lastMoveDir.y = my; }

    const spd = charging ? 95 : 165;
    player.x += mx * spd * dt;
    player.y += my * spd * dt;
    resolveWalls(player);

    if (mx !== 0 || my !== 0) {
      stepCooldown -= dt;
      const onGlass = lv.glass.some((g) => pointInRect(player.x, player.y, g));
      if (stepCooldown <= 0) {
        if (onGlass) {
          emitWave(player.x, player.y, 260, "#ffd166", true);
          stepCooldown = 0.45;
        } else {
          emitWave(player.x, player.y, 92, "rgba(94, 242, 255, 0.7)", true);
          stepCooldown = 0.42;
        }
      }
    }

    for (let i = pebblesFlying.length - 1; i >= 0; i--) {
      const pb = pebblesFlying[i];
      pb.x += pb.vx * dt;
      pb.y += pb.vy * dt;
      pb.remain -= dt;
      const hitWall = lv.walls.some((w) => pointInRect(pb.x, pb.y, w));
      if (pb.remain <= 0 || hitWall) {
        emitWave(pb.x, pb.y, 290, "#a78bfa", true);
        pebblesFlying.splice(i, 1);
      }
    }

    for (let i = waves.length - 1; i >= 0; i--) {
      const wv = waves[i];
      wv.r += wv.speed * dt;
      const rays = 44;
      for (let k = 0; k < rays; k++) {
        const ang = (k / rays) * Math.PI * 2;
        const px = wv.x + Math.cos(ang) * wv.r;
        const py = wv.y + Math.sin(ang) * wv.r;
        for (const wall of lv.walls) {
          if (pointInRect(px, py, wall)) {
            const cellKey = `${Math.round(px / 10)},${Math.round(py / 10)}`;
            if (!wv.hitWalls.has(cellKey)) {
              wv.hitWalls.add(cellKey);
              echoDots.push({ x: px, y: py, alpha: 0.92, color: wv.color });
            }
            break;
          }
        }
      }

      if (wv.alertEnemies) {
        for (const en of enemies) {
          const d = Math.hypot(en.x - wv.x, en.y - wv.y);
          if (Math.abs(d - wv.r) < 16 && wv.maxR * en.sense >= d) {
            en.state = "chase";
            en.target = { x: wv.x, y: wv.y };
            en.alertTimer = 4.2;
            echoDots.push({ x: en.x, y: en.y, alpha: 1, color: "#ff4466", big: true });
            beep(140, 0.2, "sawtooth", 0.08);
          }
        }
      }

      if (wv.r >= wv.maxR) waves.splice(i, 1);
    }

    for (let i = echoDots.length - 1; i >= 0; i--) {
      echoDots[i].alpha -= dt * 0.42;
      if (echoDots[i].alpha <= 0) echoDots.splice(i, 1);
    }

    for (const k of keysList) {
      if (!k.taken && Math.hypot(player.x - k.x, player.y - k.y) < player.r + 14) {
        k.taken = true;
        beep(880, 0.18, "triangle", 0.09);
        emitWave(k.x, k.y, 130, "#ffd166", false);
      }
    }

    for (const en of enemies) {
      let tx, ty, spdMul = 1;
      if (en.state === "chase" && en.target) {
        tx = en.target.x; ty = en.target.y; spdMul = 1.45;
        en.alertTimer -= dt;
        if (Math.hypot(en.x - tx, en.y - ty) < 14 || en.alertTimer <= 0) {
          en.state = "alert";
          en.alertTimer = 2.0;
        }
      } else if (en.state === "alert") {
        en.alertTimer -= dt;
        if (en.alertTimer <= 0) en.state = "patrol";
        tx = en.x; ty = en.y;
      } else {
        const pt = en.pts[en.ptIdx];
        tx = pt.x; ty = pt.y;
        if (Math.hypot(en.x - tx, en.y - ty) < 10) {
          en.ptIdx = (en.ptIdx + 1) % en.pts.length;
        }
      }
      const dx = tx - en.x, dy = ty - en.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        en.x += (dx / dist) * en.speed * spdMul * dt;
        en.y += (dy / dist) * en.speed * spdMul * dt;
        resolveWalls(en);
      }

      if (Math.hypot(en.x - player.x, en.y - player.y) < en.r + player.r - 2) {
        gameState = "dead";
        beep(110, 0.35, "sawtooth", 0.12);
        modalTitle.textContent = "你被循声捕手抓住了";
        modalDesc.textContent = "试着放轻脚步、绕开碎玻璃，或用右键/E 键丢出诱饵石子引开它们。";
        modalStats.textContent = `本局存活：${levelElapsed.toFixed(1)} 秒`;
        btnModalAction.textContent = "立刻重试";
        overlay.classList.remove("hidden");
      }
    }

    const allCollected = keysList.every((k) => k.taken);
    if (allCollected && Math.hypot(player.x - lv.exit.x, player.y - lv.exit.y) < lv.exit.r + player.r) {
      gameState = "won";
      save.cleared[levelIdx] = true;
      const prevBest = save.bestTime[levelIdx];
      const isNewBest = !prevBest || levelElapsed < prevBest;
      if (isNewBest) save.bestTime[levelIdx] = levelElapsed;
      persistSave();
      initSelect();

      beep(587, 0.14, "triangle", 0.09);
      setTimeout(() => beep(880, 0.25, "triangle", 0.09), 130);
      modalStats.textContent = `本次耗时：${levelElapsed.toFixed(1)} 秒` + (isNewBest ? " · 🏆 新纪录！" : `（最佳 ${save.bestTime[levelIdx].toFixed(1)} 秒）`);
      if (levelIdx < LEVELS.length - 1) {
        modalTitle.textContent = `逃出 ${lv.name}！`;
        modalDesc.textContent = "你成功在漆黑中带走全部能源核心。";
        btnModalAction.textContent = "下一关";
      } else {
        modalTitle.textContent = "全 4 关完美潜行通关！";
        modalDesc.textContent = "你已是黑暗中的回声大师。";
        btnModalAction.textContent = "从第 1 关重玩";
      }
      overlay.classList.remove("hidden");
    }

    updateHUD();
  }

  function isLit(x, y) {
    if (Math.hypot(x - player.x, y - player.y) < 58) return 0.9;
    let best = 0;
    for (const wv of waves) {
      const d = Math.hypot(x - wv.x, y - wv.y);
      if (Math.abs(d - wv.r) < 36) {
        best = Math.max(best, 1 - wv.r / wv.maxR);
      }
    }
    return best;
  }

  function draw() {
    const lv = LEVELS[levelIdx];
    ctx.fillStyle = "#020308";
    ctx.fillRect(0, 0, W, H);

    const grad = ctx.createRadialGradient(player.x, player.y, 4, player.x, player.y, 70);
    grad.addColorStop(0, "rgba(94, 242, 255, 0.16)");
    grad.addColorStop(1, "rgba(94, 242, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 70, 0, Math.PI * 2);
    ctx.fill();

    for (const g of lv.glass) {
      const lit = isLit(g.x + g.w / 2, g.y + g.h / 2);
      if (lit > 0.05) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.85, lit);
        ctx.fillStyle = "rgba(255, 209, 102, 0.18)";
        ctx.strokeStyle = "#ffd166";
        ctx.setLineDash([4, 4]);
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeRect(g.x, g.y, g.w, g.h);
        ctx.restore();
      }
    }

    for (const d of echoDots) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, d.alpha);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.big ? 6 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const wv of waves) {
      const a = Math.max(0, 1 - wv.r / wv.maxR);
      ctx.save();
      ctx.globalAlpha = a * 0.75;
      ctx.strokeStyle = wv.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const k of keysList) {
      if (k.taken) continue;
      const lit = Math.max(0.18, isLit(k.x, k.y));
      ctx.save();
      ctx.globalAlpha = lit;
      ctx.fillStyle = "#ffd166";
      ctx.shadowColor = "#ffd166";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(k.x, k.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const allCollected = keysList.every((k) => k.taken);
    const exitLit = Math.max(allCollected ? 0.48 : 0.14, isLit(lv.exit.x, lv.exit.y));
    ctx.save();
    ctx.globalAlpha = exitLit;
    ctx.strokeStyle = allCollected ? "#4ade80" : "#64748b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lv.exit.x, lv.exit.y, lv.exit.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = allCollected ? "#4ade80" : "#64748b";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(allCollected ? "出口" : "锁定", lv.exit.x, lv.exit.y);
    ctx.restore();

    for (const en of enemies) {
      const lit = Math.max(en.state === "chase" ? 0.85 : 0, isLit(en.x, en.y));
      if (lit > 0.05) {
        ctx.save();
        ctx.globalAlpha = lit;
        ctx.fillStyle = en.state === "chase" ? "#ff4466" : "#fb7185";
        ctx.shadowColor = "#ff4466";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    for (const pb of pebblesFlying) {
      ctx.fillStyle = "#a78bfa";
      ctx.beginPath();
      ctx.arc(pb.x, pb.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (charging) {
      ctx.save();
      ctx.strokeStyle = "rgba(94, 242, 255, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.r + 8 + chargeTime * 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = "#5ef2ff";
    ctx.shadowColor = "#5ef2ff";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  let last = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function releaseCharge() {
    if (!charging) return;
    charging = false;
    const radius = 150 + chargeTime * 270;
    chargeTime = 0;
    emitWave(player.x, player.y, radius, "#5ef2ff", true);
  }

  window.addEventListener("blur", () => {
    keysDown = {};
    charging = false;
    chargeTime = 0;
  });

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    keysDown[e.code] = true;
    if (e.code === "Space" && !charging && gameState === "playing") {
      charging = true;
      chargeTime = 0;
    }
    if (e.code === "KeyE") throwPebble(false);
    if (e.code === "KeyR") loadLevel(levelIdx);
    if (e.code === "Enter" && gameState !== "playing") btnModalAction.click();
  });
  window.addEventListener("keyup", (e) => {
    keysDown[e.code] = false;
    if (e.code === "Space") releaseCharge();
  });

  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * W;
    mouse.y = ((e.clientY - r.top) / r.height) * H;
  });
  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0 && gameState === "playing") {
      charging = true;
      chargeTime = 0;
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
    if (gameState === "playing") { charging = true; chargeTime = 0; }
  });
  btnTouchEcho.addEventListener("pointerup", releaseCharge);
  btnTouchEcho.addEventListener("pointercancel", releaseCharge);
  btnTouchPebble.addEventListener("click", () => throwPebble(true));

  levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value)));
  btnReset.addEventListener("click", () => loadLevel(levelIdx));
  btnMute.addEventListener("click", () => {
    muted = !muted;
    save.muted = muted;
    btnMute.textContent = muted ? "🔇" : "🔊";
    persistSave();
  });
  btnModalAction.addEventListener("click", () => {
    if (gameState === "won") {
      loadLevel(levelIdx < LEVELS.length - 1 ? levelIdx + 1 : 0);
    } else {
      loadLevel(levelIdx);
    }
  });
  btnModalRetry.addEventListener("click", () => loadLevel(levelIdx));

  initSelect();
  loadLevel(0);
  requestAnimationFrame(loop);
})();
