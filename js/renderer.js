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
    }

    render(state) {
      const ctx = this.ctx;
      const W = NS.WORLD_W;
      const H = NS.WORLD_H;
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

      // Subtle tactical grid only near player aura
      this._drawPlayerAura(ctx, state);

      // Floor features: silent carpets & broken glass
      this._drawCarpets(ctx, state, lv);
      this._drawGlass(ctx, state, lv);

      // Switches & Gates (with conduit lines)
      this._drawSwitchesAndGates(ctx, state, lv, t);

      // Echo relays
      this._drawRelays(ctx, state, lv, t);

      // Persistent sonar contour memory (wall reflections)
      this._drawEchoTraces(ctx, state);

      // Active occluded sound waves
      this._drawWaves(ctx, state);

      // Energy cores
      this._drawKeys(ctx, state, t);

      // Exit portal
      this._drawExit(ctx, state, lv, t);

      // Enemies
      this._drawEnemies(ctx, state, t);

      // Flying pebbles & aim trajectory
      this._drawPebbleAim(ctx, state);
      this._drawPebbles(ctx, state);

      // Particles
      this._drawParticles(ctx, state);

      // Player & charge ring
      this._drawPlayer(ctx, state, t);

      ctx.restore();

      // Screen-space danger heartbeat vignette
      if (state.dangerLevel > 0.02) {
        this._drawDangerVignette(ctx, W, H, state.dangerLevel, t);
      }

      // In-canvas level intro toast / hint banner
      if (state.bannerTimer > 0 && state.bannerTitle) {
        this._drawBanner(ctx, W, state);
      }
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

      // Subtle micro-grid clipped inside player aura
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

        // Acoustic dampening weave pattern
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

        // Crystalline shard accents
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

    _drawSwitchesAndGates(ctx, state, lv, t) {
      if (!state.switches || !state.gates) return;

      // Conduit lines from switches to linked gates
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

      // Draw gates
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

          // Energy barrier scanlines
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

      // Draw switches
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
      // Draw glowing sonar contour segments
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

        // Faint secondary inner trailing echo ring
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

        // Orbiting micro-spark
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

      // Rotating outer segmented ring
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

        // Archetype color & silhouette
        let mainCol = "#fb7185";
        if (en.type === "listener") mainCol = "#e879f9";
        if (en.type === "hunter") mainCol = "#fb923c";
        if (en.state === "chase") mainCol = "#ff3b5c";

        // Subtle threat aura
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

        // Hunter pre-pulse telegraph ring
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

        // Inner dark core eye
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#14060d";
        ctx.beginPath();
        ctx.arc(en.x, en.y, 4, 0, Math.PI * 2);
        ctx.fill();

        // Status indicator (! or ?)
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
      const p = state.player;
      const dx = state.mouse.x - p.x;
      const dy = state.mouse.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 22) return;
      const clamped = Math.min(235, dist);
      const tx = p.x + (dx / dist) * clamped;
      const ty = p.y + (dy / dist) * clamped;

      ctx.save();
      ctx.strokeStyle = "rgba(167, 139, 250, 0.26)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(167, 139, 250, 0.48)";
      ctx.beginPath();
      ctx.arc(tx, ty, 5, 0, Math.PI * 2);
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

      // Charge gauge ring showing projected wave radius & risk color
      if (state.charging) {
        const frac = state.chargeTime / 1.1;
        const projR = 145 + state.chargeTime * 275;
        const ringCol =
          frac < 0.45 ? "rgba(94, 242, 255, 0.78)" :
          frac < 0.8 ? "rgba(255, 209, 102, 0.82)" :
          "rgba(255, 94, 122, 0.86)";

        // Projected echo radius faint preview
        ctx.save();
        ctx.strokeStyle = ringCol;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, projR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Close charge arc
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.08, frac));
        ctx.stroke();
        ctx.restore();
      }

      // Stealth tiptoe indicator ring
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

      // Player body
      ctx.save();
      const bodyCol = state.stealth ? "#34d399" : "#5ef2ff";
      ctx.fillStyle = bodyCol;
      ctx.shadowColor = bodyCol;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      // Inner bright core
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
      const bw = 460;
      const bh = 54;
      const bx = (W - bw) / 2;
      const by = 18;
      ctx.fillStyle = "rgba(8, 13, 24, 0.86)";
      ctx.strokeStyle = "rgba(94, 242, 255, 0.45)";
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
  }

  NS.Renderer = Renderer;
})(window);
