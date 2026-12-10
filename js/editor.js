(function (global) {
  "use strict";

  const NS = (global.EchoStealth = global.EchoStealth || {});

  class LevelEditor {
    constructor(canvas, onPlaytest) {
      this.canvas = canvas;
      this.onPlaytest = onPlaytest;
      this.tool = "wall";
      this.hover = null;
      this.dragging = false;
      this.resetData();
    }

    resetData() {
      this.data = {
        name: "自制关卡 · 暗影工坊",
        subtitle: "由关卡编辑器创建的自定义潜行挑战",
        parTime: 35,
        pebbles: 5,
        spawn: { x: 80, y: 260 },
        exit: { x: 760, y: 260, r: 22 },
        innerWalls: [
          { x: 260, y: 80, w: 20, h: 180 },
          { x: 520, y: 240, w: 20, h: 180 }
        ],
        glass: [{ x: 360, y: 340, w: 80, h: 60 }],
        carpets: [{ x: 140, y: 220, w: 80, h: 60 }],
        water: [],
        stashes: [],
        switches: [],
        gates: [],
        relays: [],
        keys: [{ x: 400, y: 120 }],
        enemies: [
          {
            type: "patrol",
            x: 400, y: 260,
            pts: [{ x: 330, y: 260 }, { x: 470, y: 260 }],
            speed: 88, sense: 1.1
          }
        ]
      };
    }

    setTool(t) {
      this.tool = t;
    }

    _snap(val) {
      return Math.floor(val / 20) * 20;
    }

    _clampPos(gx, gy) {
      return {
        gx: Math.max(20, Math.min(NS.WORLD_W - 40, gx)),
        gy: Math.max(20, Math.min(NS.WORLD_H - 40, gy))
      };
    }

    handlePointerMove(wx, wy) {
      const { gx, gy } = this._clampPos(this._snap(wx), this._snap(wy));
      this.hover = { gx, gy };
      if (this.dragging && (this.tool === "wall" || this.tool === "erase")) {
        this.applyAt(wx, wy, this.tool === "erase");
      }
    }

    handlePointerDown(wx, wy, isRightClick) {
      this.dragging = true;
      this.applyAt(wx, wy, isRightClick || this.tool === "erase");
    }

    handlePointerUp() {
      this.dragging = false;
    }

    applyAt(wx, wy, erase) {
      const { gx, gy } = this._clampPos(this._snap(wx), this._snap(wy));
      const cx = gx + 10;
      const cy = gy + 10;
      const d = this.data;

      if (erase) {
        const hitRect = (r) => cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h;
        const hitPt = (p) => Math.hypot(p.x - cx, p.y - cy) < 18;
        d.innerWalls = d.innerWalls.filter((r) => !hitRect(r));
        d.glass = d.glass.filter((r) => !hitRect(r));
        d.carpets = d.carpets.filter((r) => !hitRect(r));
        d.water = d.water.filter((r) => !hitRect(r));
        d.gates = d.gates.filter((r) => !hitRect(r));
        d.keys = d.keys.filter((p) => !hitPt(p));
        d.stashes = d.stashes.filter((p) => !hitPt(p));
        d.switches = d.switches.filter((p) => !hitPt(p));
        d.relays = d.relays.filter((p) => !hitPt(p));
        d.enemies = d.enemies.filter((p) => !hitPt(p));
        return;
      }

      switch (this.tool) {
        case "wall":
          if (!d.innerWalls.some((w) => w.x === gx && w.y === gy && w.w === 20 && w.h === 20)) {
            d.innerWalls.push({ x: gx, y: gy, w: 20, h: 20 });
          }
          break;
        case "glass":
          d.glass.push({ x: gx, y: gy, w: 60, h: 60 });
          break;
        case "carpet":
          d.carpets.push({ x: gx, y: gy, w: 80, h: 60 });
          break;
        case "water":
          d.water.push({ x: gx, y: gy, w: 80, h: 60 });
          break;
        case "key":
          d.keys.push({ x: cx, y: cy });
          break;
        case "stash":
          d.stashes.push({ x: cx, y: cy, amount: 2 });
          break;
        case "switch":
          d.switches.push({ id: "g1", x: cx, y: cy, r: 14 });
          break;
        case "gate":
          d.gates.push({ id: "g1", x: gx, y: gy, w: 20, h: 80 });
          break;
        case "relay":
          d.relays.push({ x: cx, y: cy, radius: 220 });
          break;
        case "patrol":
          d.enemies.push({
            type: "patrol",
            x: cx, y: cy,
            pts: [{ x: Math.max(40, cx - 70), y: cy }, { x: Math.min(NS.WORLD_W - 40, cx + 70), y: cy }],
            speed: 90, sense: 1.15
          });
          break;
        case "listener":
          d.enemies.push({
            type: "listener",
            x: cx, y: cy,
            pts: [{ x: cx, y: cy }],
            speed: 124, sense: 1.45
          });
          break;
        case "hunter":
          d.enemies.push({
            type: "hunter",
            x: cx, y: cy,
            pts: [{ x: cx, y: Math.max(50, cy - 80) }, { x: cx, y: Math.min(NS.WORLD_H - 50, cy + 80) }],
            speed: 88, sense: 1.2, pulseInterval: 3.2, pulseRadius: 215
          });
          break;
        case "spawn":
          d.spawn = { x: cx, y: cy };
          break;
        case "exit":
          d.exit = { x: cx, y: cy, r: 22 };
          break;
      }
    }

    buildPlayableLevel() {
      const d = this.data;
      const keys = d.keys.length ? d.keys.map((k) => ({ ...k })) : [{ x: 420, y: 260 }];
      return {
        id: "custom_editor",
        isCustom: true,
        name: d.name,
        subtitle: d.subtitle,
        parTime: d.parTime,
        spawn: { ...d.spawn },
        exit: { ...d.exit },
        pebbles: d.pebbles,
        walls: NS.withBorders(d.innerWalls.map((w) => ({ ...w }))),
        glass: d.glass.map((g) => ({ ...g })),
        carpets: d.carpets.map((c) => ({ ...c })),
        water: d.water.map((w) => ({ ...w })),
        stashes: d.stashes.map((s) => ({ ...s })),
        switches: d.switches.map((s) => ({ ...s })),
        gates: d.gates.map((g) => ({ ...g })),
        relays: d.relays.map((r) => ({ ...r })),
        keys,
        enemies: d.enemies.map((e) => ({ ...e, pts: e.pts.map((p) => ({ ...p })) }))
      };
    }

    exportCode() {
      const json = JSON.stringify(this.data);
      return btoa(unescape(encodeURIComponent(json)));
    }

    importCode(code) {
      try {
        const json = decodeURIComponent(escape(atob(code.trim())));
        const parsed = JSON.parse(json);
        if (!parsed || !parsed.spawn || !parsed.exit) return false;
        this.data = {
          name: parsed.name || "导入关卡",
          subtitle: parsed.subtitle || "来自玩家分享的自定义关卡",
          parTime: parsed.parTime || 35,
          pebbles: parsed.pebbles || 5,
          spawn: parsed.spawn,
          exit: parsed.exit,
          innerWalls: parsed.innerWalls || [],
          glass: parsed.glass || [],
          carpets: parsed.carpets || [],
          water: parsed.water || [],
          stashes: parsed.stashes || [],
          switches: parsed.switches || [],
          gates: parsed.gates || [],
          relays: parsed.relays || [],
          keys: parsed.keys || [],
          enemies: parsed.enemies || []
        };
        return true;
      } catch (e) {
        return false;
      }
    }
  }

  NS.LevelEditor = LevelEditor;
})(window);
