(function (global) {
  "use strict";

  const NS = (global.EchoStealth = global.EchoStealth || {});

  function drawHexagon(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawDiamond(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = rot + (i / 4) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  class Renderer {
    constructor(canvas, ctx) {
      this.canvas = canvas;
      this.ctx = ctx;
      this.motes = [];
      for (let i = 0; i < 32; i++) {
        this.motes.push({
          x: Math.random() * NS.WORLD_W,
          y: Math.random() * NS.WORLD_H,
          r: 0.7 + Math.random() * 1.4,
          vx: (Math.random() - 0.5) * 8,
          vy: -3 - Math.random() * 6,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    render(state) {
      const ctx = this.ctx;
      const W = NS.WORLD_W;
      const H = NS.WORLD_H;

      if (state.editorActive && NS.editor) {
        this._renderEditor(ctx, W, H, NS.editor, state.time);
        return;
      }

      const lv = state.level;
      const t = state.time;

      ctx.save();
      if (state.shake > 0.2) {
        const sx = (Math.random() - 0.5) * state.shake * 2;
        const sy = (Math.random() - 0.5) * state.shake * 2;
        ctx.translate(sx, sy);
      }

      // Deep abyssal background
      ctx.fillStyle = "#03050b";
      ctx.fillRect(0, 0, W, H);

      // Subtle atmospheric dust motes
      this._drawAmbientMotes(ctx, W, H, state, t);

      // Player aura & micro-grid
      this._drawPlayerAura(ctx, state);

      // Floor features: carpets, water puddles, broken glass
      this._drawCarpets(ctx, state, lv);
      this._drawWater(ctx, state, lv, t);
      this._drawGlass(ctx, state, lv);

      // Switches & Gates
      this._drawSwitchesAndGates(ctx, state, lv, t);

      // Echo relays
      this._drawRelays(ctx, state, lv, t);

      // Pebble stashes
      this._drawStashes(ctx, state, t);

      // Persistent sonar contour memory
      this._drawEchoTraces(ctx, state);

      // Active occluded sound waves
      this._drawWaves(ctx, state);

      // Energy cores
      this._drawKeys(ctx, state, t);

      // Exit portal
      this._drawExit(ctx, state, lv, t);

      // Enemies
      this._drawEnemies(ctx, state, t);

      // Flying pebbles & bounce trajectory preview
      this._drawPebbleAim(ctx, state);
      this._drawPebbles(ctx, state);

      // Dash afterimages
      this._drawDashGhosts(ctx, state);

      // Particles
      this._drawParticles(ctx, state);

      // Player & charge/dash rings
      this._drawPlayer(ctx, state, t);

      ctx.restore();

      // Screen-space danger heartbeat vignette
      if (state.dangerLevel > 0.02) {
        this._drawDangerVignette(ctx, W, H, state.dangerLevel, t);
      }

      // In-canvas level intro toast
      if (state.bannerTimer > 0 && state.bannerTitle) {
        this._drawBanner(ctx, W, state);
      }
    }

    _drawAmbientMotes(ctx, W, H, state, t) {
      ctx.save();
      for (const m of this.motes) {
        const x = (m.x + t * m.vx + W * 10) % W;
        const y = (m.y + t * m.vy + H * 10) % H;
        const lit = state.getLightAt(x, y);
        const alpha = 0.035 + lit * 0.22 * (0.6 + 0.4 * Math.sin(t * 2 + m.phase));
        ctx.fillStyle = `rgba(148, 226, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPlayerAura(ctx, state) {
      const p = state.player;
      const auraR = state.stealth ? 56 : 74;
      const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, auraR);
      if (state.stealth) {
        grad.addColorStop(0, "rgba(52, 211, 153, 0.16)");
        grad.addColorStop(1, "rgba(52, 211, 153, 0)");
      } else {
        grad.addColorStop(0, "rgba(94, 242, 255, 0.18)");
        grad.addColorStop(1, "rgba(94, 242, 255, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, auraR * 0.9, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = "rgba(94, 242, 255, 0.055)";
      ctx.lineWidth = 1;
      const step = 28;
      const startX = Math.floor((p.x - auraR) / step) * step;
      const startY = Math.floor((p.y - auraR) / step) * step;
      ctx.beginPath();
      for (let x = startX; x <= p.x + auraR; x += step) {
        ctx.moveTo(x, p.y - auraR);
        ctx.lineTo(x, p.y + auraR);
      }
      for (let y = startY; y <= p.y + auraR; y += step) {
        ctx.moveTo(p.x - auraR, y);
        ctx.lineTo(p.x + auraR, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    _drawCarpets(ctx, state, lv) {
      if (!lv.carpets) return;
      for (const c of lv.carpets) {
        const lit = Math.max(c.memory || 0, state.getLightAt(c.x + c.w / 2, c.y + c.h / 2));
        if (lit <= 0.04) continue;
        ctx.save();
        ctx.globalAlpha = Math.min(0.82, lit);
        ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
        ctx.strokeStyle = "rgba(52, 211, 153, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.fillRect(c.x, c.y, c.w, c.h);
        ctx.strokeRect(c.x, c.y, c.w, c.h);

        ctx.beginPath();
        ctx.strokeStyle = "rgba(52, 211, 153, 0.22)";
        ctx.lineWidth = 1;
        for (let x = c.x + 12; x < c.x + c.w; x += 14) {
          ctx.moveTo(x, c.y + 4);
          ctx.lineTo(x, c.y + c.h - 4);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawWater(ctx, state, lv, t) {
      if (!lv.water) return;
      for (const w of lv.water) {
        const cx = w.x + w.w / 2;
        const cy = w.y + w.h / 2;
        const lit = Math.max(w.memory || 0, state.getLightAt(cx, cy));
        if (lit <= 0.04) continue;
        ctx.save();
        ctx.globalAlpha = Math.min(0.88, lit);
        ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
        ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(w.x, w.y, w.w, w.h, 12);
        ctx.fill();
        ctx.stroke();

        // Subtle animated concentric water ripple inside puddle
        ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
        ctx.lineWidth = 1;
        const rPulse = ((t * 16 + w.x) % 24) + 6;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(rPulse, Math.min(w.w, w.h) * 0.42), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawGlass(ctx, state, lv) {
      if (!lv.glass) return;
      for (const g of lv.glass) {
        const lit = Math.max(g.memory || 0, state.getLightAt(g.x + g.w / 2, g.y + g.h / 2));
        if (lit <= 0.04) continue;
        ctx.save();
        ctx.globalAlpha = Math.min(0.9, lit);
        ctx.fillStyle = "rgba(255, 209, 102, 0.13)";
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeRect(g.x, g.y, g.w, g.h);
        ctx.setLineDash([]);

        ctx.fillStyle = "rgba(255, 224, 138, 0.55)";
        const shards = g.shards || [];
        for (const s of shards) {
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - s.s);
          ctx.lineTo(s.x + s.s * 0.85, s.y + s.s * 0.6);
          ctx.lineTo(s.x - s.s * 0.7, s.y + s.s * 0.4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawStashes(ctx, state, t) {
      if (!state.stashes) return;
      for (const st of state.stashes) {
        if (st.taken) continue;
        const lit = Math.max(0.22, st.memory || 0, state.getLightAt(st.x, st.y));
        ctx.save();
        ctx.globalAlpha = Math.min(1, lit);
        ctx.fillStyle = "rgba(167, 139, 250, 0.25)";
        ctx.strokeStyle = "#c4b5fd";
        ctx.shadowColor = "#a78bfa";
        ctx.shadowBlur = 10;
        ctx.lineWidth = 1.8;
        const bob = Math.sin(t * 3 + st.x) * 1.5;
        ctx.beginPath();
        ctx.roundRect(st.x - 9, st.y - 9 + bob, 18, 18, 5);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ede9fe";
        ctx.font = "700 10px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`+${st.amount || 2}`, st.x, st.y + bob);
        ctx.restore();
      }
    }

    _drawSwitchesAndGates(ctx, state, lv, t) {
      if (!state.switches || !state.gates) return;

      for (const sw of state.switches) {
        const gate = state.gates.find((g) => g.id === sw.id);
        if (!gate) continue;
        const lit = Math.max(
          sw.activated ? 0.45 : 0,
          sw.memory || 0,
          state.getLightAt(sw.x, sw.y),
          state.getLightAt(gate.x + gate.w / 2, gate.y + gate.h / 2)
        );
        if (lit > 0.08) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.55, lit * 0.7);
          ctx.strokeStyle = sw.activated ? "#4ade80" : "#c084fc";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 6]);
          ctx.lineDashOffset = -t * 18;
          ctx.beginPath();
          ctx.moveTo(sw.x, sw.y);
          ctx.lineTo(gate.x + gate.w / 2, gate.y + gate.h / 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      for (const gate of state.gates) {
        const cx = gate.x + gate.w / 2;
        const cy = gate.y + gate.h / 2;
        const lit = Math.max(gate.open ? 0.25 : 0.35, gate.memory || 0, state.getLightAt(cx, cy));
        ctx.save();
        ctx.globalAlpha = Math.min(0.95, lit);
        if (!gate.open) {
          ctx.fillStyle = "rgba(192, 132, 252, 0.26)";
          ctx.strokeStyle = "#c084fc";
          ctx.shadowColor = "#c084fc";
          ctx.shadowBlur = 10;
          ctx.lineWidth = 2;
          ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
          ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);

          ctx.shadowBlur = 0;
          ctx.strokeStyle = "rgba(233, 213, 255, 0.65)";
          ctx.lineWidth = 1;
          for (let y = gate.y + 8; y < gate.y + gate.h - 4; y += 10) {
            ctx.beginPath();
            ctx.moveTo(gate.x + 3, y);
            ctx.lineTo(gate.x + gate.w - 3, y);
            ctx.stroke();
          }
        } else {
          ctx.strokeStyle = "rgba(74, 222, 128, 0.55)";
          ctx.setLineDash([4, 6]);
          ctx.lineWidth = 1.5;
          ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);
        }
        ctx.restore();
      }

      for (const sw of state.switches) {
        const lit = Math.max(sw.activated ? 0.6 : 0.2, sw.memory || 0, state.getLightAt(sw.x, sw.y));
        ctx.save();
        ctx.globalAlpha = Math.min(1, lit);
        const col = sw.activated ? "#4ade80" : "#c084fc";
        ctx.strokeStyle = col;
        ctx.fillStyle = sw.activated ? "rgba(74, 222, 128, 0.32)" : "rgba(192, 132, 252, 0.25)";
        ctx.shadowColor = col;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2;
        const pulse = 1 + Math.sin(t * 4) * 0.08;
        drawDiamond(ctx, sw.x, sw.y, sw.r * pulse, 0);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawRelays(ctx, state, lv, t) {
      if (!state.relays) return;
      for (const rl of state.relays) {
        const lit = Math.max(0.16, rl.flash || 0, rl.memory || 0, state.getLightAt(rl.x, rl.y));
        ctx.save();
        ctx.globalAlpha = Math.min(1, lit);
        const col = rl.flash > 0.1 ? "#ffffff" : "#38bdf8";
        ctx.strokeStyle = col;
        ctx.fillStyle = "rgba(56, 189, 248, 0.18)";
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 10 + (rl.flash || 0) * 14;
        ctx.lineWidth = 2;
        drawHexagon(ctx, rl.x, rl.y, 13 + (rl.flash || 0) * 3);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(rl.x, rl.y, 3.5 + Math.sin(t * 5) * 0.8, 0, Math.PI * 2);
        ctx.fillStyle = "#bae6fd";
        ctx.fill();
        ctx.restore();
      }
    }

    _drawEchoTraces(ctx, state) {
      for (const tr of state.echoTraces) {
        if (tr.alpha <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, tr.alpha);
        if (tr.type === "seg") {
          ctx.strokeStyle = tr.color;
          ctx.lineWidth = 2.4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tr.x1, tr.y1);
          ctx.lineTo(tr.x2, tr.y2);
          ctx.stroke();
        } else {
          ctx.fillStyle = tr.color;
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, tr.r || 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawWaves(ctx, state) {
      for (const wv of state.waves) {
        const life = Math.max(0, 1 - wv.r / wv.maxR);
        if (life <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha = life * 0.82;
        ctx.strokeStyle = wv.color;
        ctx.lineWidth = wv.isHunter ? 2.6 : 2.1;
        ctx.lineCap = "round";

        const rays = wv.rays;
        const n = rays.length;
        ctx.beginPath();
        let drawing = false;
        for (let i = 0; i <= n; i++) {
          const ray = rays[i % n];
          if (wv.r < ray.dist) {
            const px = wv.x + ray.cos * wv.r;
            const py = wv.y + ray.sin * wv.r;
            if (!drawing) {
              ctx.moveTo(px, py);
              drawing = true;
            } else {
              ctx.lineTo(px, py);
            }
          } else {
            drawing = false;
          }
        }
        ctx.stroke();

        if (wv.r > 18) {
          ctx.globalAlpha = life * 0.22;
          ctx.lineWidth = 1;
          const r2 = wv.r - 12;
          ctx.beginPath();
          drawing = false;
          for (let i = 0; i <= n; i++) {
            const ray = rays[i % n];
            if (r2 < ray.dist) {
              const px = wv.x + ray.cos * r2;
              const py = wv.y + ray.sin * r2;
              if (!drawing) {
                ctx.moveTo(px, py);
                drawing = true;
              } else {
                ctx.lineTo(px, py);
              }
            } else {
              drawing = false;
            }
          }
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawKeys(ctx, state, t) {
      for (const k of state.keysList) {
        if (k.taken) continue;
        const lit = Math.max(0.22, state.getLightAt(k.x, k.y));
        ctx.save();
        ctx.globalAlpha = Math.min(1, lit);
        ctx.fillStyle = "#ffd166";
        ctx.strokeStyle = "#fff3c4";
        ctx.shadowColor = "#ffd166";
        ctx.shadowBlur = 14;
        ctx.lineWidth = 1.6;
        const bob = Math.sin(t * 3.5 + k.x * 0.05) * 1.8;
        drawDiamond(ctx, k.x, k.y + bob, 10, t * 1.1);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        const ox = k.x + Math.cos(t * 3.2) * 15;
        const oy = k.y + Math.sin(t * 3.2) * 15;
        ctx.fillStyle = "rgba(255, 232, 163, 0.85)";
        ctx.beginPath();
        ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawExit(ctx, state, lv, t) {
      const allCollected = state.keysList.every((k) => k.taken);
      const exitLit = Math.max(allCollected ? 0.62 : 0.18, state.getLightAt(lv.exit.x, lv.exit.y));
      ctx.save();
      ctx.globalAlpha = Math.min(1, exitLit);
      const col = allCollected ? "#4ade80" : "#64748b";

      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      if (allCollected) {
        ctx.shadowColor = "#4ade80";
        ctx.shadowBlur = 14;
      }
      ctx.beginPath();
      ctx.arc(lv.exit.x, lv.exit.y, lv.exit.r, t * 0.9, t * 0.9 + Math.PI * 1.55);
      ctx.stroke();

      ctx.beginPath();
      ctx.lineWidth = 1.5;
      ctx.arc(lv.exit.x, lv.exit.y, lv.exit.r - 5, -t * 1.4, -t * 1.4 + Math.PI * 1.3);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = col;
      ctx.font = "700 11px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const rem = state.keysList.filter((k) => !k.taken).length;
      ctx.fillText(allCollected ? "出口" : `锁(${rem})`, lv.exit.x, lv.exit.y);
      ctx.restore();
    }

    _drawEnemies(ctx, state, t) {
      for (const en of state.enemies) {
        const baseVis = en.state === "chase" ? 0.92 : en.state === "alert" ? 0.6 : en.revealAlpha || 0;
        const lit = Math.max(baseVis, state.getLightAt(en.x, en.y));
        if (lit <= 0.04) continue;

        ctx.save();
        ctx.globalAlpha = Math.min(1, lit);

        let mainCol = "#fb7185";
        if (en.type === "listener") mainCol = "#e879f9";
        if (en.type === "hunter") mainCol = "#fb923c";
        if (en.state === "chase") mainCol = "#ff3b5c";

        // Directional heading chevron when moving
        if (en.heading !== undefined) {
          ctx.save();
          ctx.translate(en.x, en.y);
          ctx.rotate(en.heading);
          ctx.strokeStyle = mainCol;
          ctx.globalAlpha = Math.min(0.65, lit * 0.7);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(en.r + 3, -4);
          ctx.lineTo(en.r + 9, 0);
          ctx.lineTo(en.r + 3, 4);
          ctx.stroke();
          ctx.restore();
        }

        if (en.state === "chase" || en.type === "listener") {
          ctx.beginPath();
          ctx.strokeStyle = mainCol;
          ctx.globalAlpha = Math.min(0.4, lit * 0.45);
          ctx.lineWidth = 1.4;
          const pulseR = en.r + 5 + Math.sin(t * 7) * 3;
          ctx.arc(en.x, en.y, pulseR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = Math.min(1, lit);
        }

        if (en.type === "hunter" && en.pulseTimer < 0.7) {
          const pFrac = 1 - en.pulseTimer / 0.7;
          ctx.strokeStyle = "#ff5e3a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(en.x, en.y, en.r + 4 + pFrac * 14, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = mainCol;
        ctx.shadowColor = mainCol;
        ctx.shadowBlur = en.state === "chase" ? 16 : 10;

        if (en.type === "listener") {
          drawHexagon(ctx, en.x, en.y, en.r);
          ctx.fill();
        } else if (en.type === "hunter") {
          drawDiamond(ctx, en.x, en.y, en.r + 2, t * 1.6);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#14060d";
        ctx.beginPath();
        ctx.arc(en.x, en.y, 4, 0, Math.PI * 2);
        ctx.fill();

        if (en.state === "chase" || en.state === "alert") {
          ctx.fillStyle = en.state === "chase" ? "#ff3b5c" : "#ffd166";
          ctx.font = "900 14px -apple-system, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText(en.state === "chase" ? "!" : "?", en.x, en.y - en.r - 4);
        }
        ctx.restore();
      }
    }

    _drawPebbleAim(ctx, state) {
      if (state.gameState !== "playing" || state.pebblesLeft <= 0 || !state.mouseInCanvas) return;
      const preview = state.aimPreview;
      if (!preview || preview.points.length < 2) return;

      ctx.save();
      ctx.strokeStyle = "rgba(167, 139, 250, 0.32)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(preview.points[0].x, preview.points[0].y);
      for (let i = 1; i < preview.points.length; i++) {
        ctx.lineTo(preview.points[i].x, preview.points[i].y);
      }
      ctx.stroke();

      ctx.setLineDash([]);
      // Draw bounce vertex if it bounces
      if (preview.points.length === 3) {
        const bp = preview.points[1];
        ctx.fillStyle = "rgba(196, 181, 253, 0.65)";
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      const end = preview.points[preview.points.length - 1];
      ctx.strokeStyle = "rgba(196, 181, 253, 0.62)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(end.x, end.y, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawPebbles(ctx, state) {
      for (const pb of state.pebblesFlying) {
        ctx.save();
        ctx.fillStyle = "#c4b5fd";
        ctx.shadowColor = "#a78bfa";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(pb.x, pb.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawDashGhosts(ctx, state) {
      for (const gh of state.dashGhosts) {
        if (gh.alpha <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha = gh.alpha * 0.65;
        ctx.fillStyle = "#34d399";
        ctx.beginPath();
        ctx.arc(gh.x, gh.y, state.player.r * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawParticles(ctx, state) {
      for (const pt of state.particles) {
        if (pt.alpha <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.alpha);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawPlayer(ctx, state, t) {
      const p = state.player;

      // Dash cooldown arc underneath player
      if (state.dashCooldown > 0) {
        const readyFrac = 1 - state.dashCooldown / state.dashMaxCooldown;
        ctx.save();
        ctx.strokeStyle = "rgba(52, 211, 153, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * readyFrac);
        ctx.stroke();
        ctx.restore();
      }

      // Charge gauge ring
      if (state.charging) {
        const frac = state.chargeTime / 1.1;
        const projR = 145 + state.chargeTime * 275;
        const ringCol =
          frac < 0.45 ? "rgba(94, 242, 255, 0.78)" :
          frac < 0.8 ? "rgba(255, 209, 102, 0.82)" :
          "rgba(255, 94, 122, 0.86)";

        ctx.save();
        ctx.strokeStyle = ringCol;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, projR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.globalAlpha = 0.92;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.08, frac));
        ctx.stroke();
        ctx.restore();
      }

      // Stealth tiptoe ring
      if (state.stealth) {
        ctx.save();
        ctx.strokeStyle = "rgba(52, 211, 153, 0.75)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 5, t * 1.5, t * 1.5 + Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Wet shoe indicator ring
      if (state.wetTimer > 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 3 + Math.sin(t * 8) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Player core
      ctx.save();
      const bodyCol = state.dashTimer > 0 ? "#6ee7b7" : state.stealth ? "#34d399" : "#5ef2ff";
      ctx.fillStyle = bodyCol;
      ctx.shadowColor = bodyCol;
      ctx.shadowBlur = state.dashTimer > 0 ? 22 : 14;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "#e0fcff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawDangerVignette(ctx, W, H, intensity, t) {
      const pulse = 0.65 + 0.35 * Math.sin(t * (5 + intensity * 7));
      const a = Math.min(0.45, intensity * 0.42 * pulse);
      const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, W * 0.65);
      grad.addColorStop(0, "rgba(255, 40, 80, 0)");
      grad.addColorStop(1, `rgba(255, 40, 80, ${a.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    _drawBanner(ctx, W, state) {
      const alpha = Math.min(1, state.bannerTimer / 0.65);
      ctx.save();
      ctx.globalAlpha = alpha;
      const bw = 490;
      const bh = 54;
      const bx = (W - bw) / 2;
      const by = 18;
      ctx.fillStyle = "rgba(8, 13, 24, 0.88)";
      ctx.strokeStyle = "rgba(94, 242, 255, 0.48)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#5ef2ff";
      ctx.font = "700 14px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.bannerTitle, W / 2, by + 19);

      ctx.fillStyle = "#a8c0e4";
      ctx.font = "12px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(state.bannerSub || "", W / 2, by + 38);
      ctx.restore();
    }

    _renderEditor(ctx, W, H, ed, t) {
      ctx.fillStyle = "#060a14";
      ctx.fillRect(0, 0, W, H);

      // 20px snap grid
      ctx.strokeStyle = "rgba(94, 242, 255, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 20; x < W; x += 20) {
        ctx.moveTo(x, 20);
        ctx.lineTo(x, H - 20);
      }
      for (let y = 20; y < H; y += 20) {
        ctx.moveTo(20, y);
        ctx.lineTo(W - 20, y);
      }
      ctx.stroke();

      // Borders
      ctx.fillStyle = "#1b2a44";
      for (const b of NS.BORDER_WALLS) ctx.fillRect(b.x, b.y, b.w, b.h);

      const d = ed.data;

      // Carpets
      ctx.fillStyle = "rgba(16, 185, 129, 0.28)";
      ctx.strokeStyle = "#34d399";
      for (const c of d.carpets) {
        ctx.fillRect(c.x, c.y, c.w, c.h);
        ctx.strokeRect(c.x, c.y, c.w, c.h);
      }

      // Water
      ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
      ctx.strokeStyle = "#38bdf8";
      for (const w of d.water) {
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      }

      // Glass
      ctx.fillStyle = "rgba(255, 209, 102, 0.25)";
      ctx.strokeStyle = "#ffd166";
      for (const g of d.glass) {
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeRect(g.x, g.y, g.w, g.h);
      }

      // Inner walls
      ctx.fillStyle = "rgba(94, 242, 255, 0.25)";
      ctx.strokeStyle = "#5ef2ff";
      for (const w of d.innerWalls) {
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      }

      // Gates
      ctx.fillStyle = "rgba(192, 132, 252, 0.35)";
      ctx.strokeStyle = "#c084fc";
      for (const g of d.gates) {
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeRect(g.x, g.y, g.w, g.h);
      }

      // Switches
      for (const sw of d.switches) {
        ctx.fillStyle = "#c084fc";
        drawDiamond(ctx, sw.x, sw.y, 13, 0);
        ctx.fill();
      }

      // Relays
      for (const rl of d.relays) {
        ctx.strokeStyle = "#38bdf8";
        ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
        drawHexagon(ctx, rl.x, rl.y, 13);
        ctx.fill();
        ctx.stroke();
      }

      // Stashes
      for (const st of d.stashes) {
        ctx.fillStyle = "#a78bfa";
        ctx.fillRect(st.x - 8, st.y - 8, 16, 16);
      }

      // Keys
      for (const k of d.keys) {
        ctx.fillStyle = "#ffd166";
        drawDiamond(ctx, k.x, k.y, 10, t);
        ctx.fill();
      }

      // Enemies
      for (const en of d.enemies) {
        ctx.fillStyle = en.type === "listener" ? "#e879f9" : en.type === "hunter" ? "#fb923c" : "#fb7185";
        ctx.beginPath();
        ctx.arc(en.x, en.y, 13, 0, Math.PI * 2);
        ctx.fill();
        if (en.pts && en.pts.length > 1) {
          ctx.strokeStyle = "rgba(255, 94, 122, 0.55)";
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(en.pts[0].x, en.pts[0].y);
          ctx.lineTo(en.pts[1].x, en.pts[1].y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Spawn
      ctx.fillStyle = "#5ef2ff";
      ctx.beginPath();
      ctx.arc(d.spawn.x, d.spawn.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#03121b";
      ctx.font = "700 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("起", d.spawn.x, d.spawn.y);

      // Exit
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(d.exit.x, d.exit.y, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#4ade80";
      ctx.fillText("终", d.exit.x, d.exit.y);

      // Hover cursor preview
      if (ed.hover) {
        ctx.strokeStyle = "rgba(255,255,255,0.65)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ed.hover.gx, ed.hover.gy, 20, 20);
      }
    }
  }

  NS.Renderer = Renderer;
})(window);
