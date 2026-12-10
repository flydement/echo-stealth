(function (global) {
  "use strict";

  const NS = (global.EchoStealth = global.EchoStealth || {});
  const W = 840;
  const H = 520;
  NS.WORLD_W = W;
  NS.WORLD_H = H;

  const BORDER_WALLS = [
    { x: 0, y: 0, w: W, h: 20 },
    { x: 0, y: H - 20, w: W, h: 20 },
    { x: 0, y: 0, w: 20, h: H },
    { x: W - 20, y: 0, w: 20, h: H }
  ];

  NS.BORDER_WALLS = BORDER_WALLS;

  function withBorders(innerWalls) {
    return BORDER_WALLS.concat(innerWalls);
  }

  NS.withBorders = withBorders;

  NS.LEVELS = [
    {
      id: "lv1",
      name: "第 1 关 · 寂静回廊",
      subtitle: "轻按 Space 探测近处地形，长按 Shift 静步潜行，按 Q 可暗影闪避",
      parTime: 18,
      spawn: { x: 80, y: 260 },
      exit: { x: 760, y: 260, r: 22 },
      pebbles: 3,
      walls: withBorders([
        { x: 250, y: 20, w: 24, h: 280 },
        { x: 520, y: 220, w: 24, h: 280 }
      ]),
      glass: [{ x: 355, y: 360, w: 90, h: 80 }],
      carpets: [{ x: 115, y: 215, w: 95, h: 90 }],
      water: [],
      stashes: [],
      switches: [],
      gates: [],
      relays: [],
      keys: [{ x: 390, y: 110 }],
      enemies: [
        {
          type: "patrol",
          x: 420, y: 260,
          pts: [{ x: 325, y: 260 }, { x: 475, y: 260 }],
          speed: 76, sense: 1.0
        }
      ]
    },
    {
      id: "lv2",
      name: "第 2 关 · 碎玻大厅",
      subtitle: "碎玻璃会发出巨响——绕行、按住 Shift 轻步通过，或用 Q 闪避越过",
      parTime: 26,
      spawn: { x: 72, y: 440 },
      exit: { x: 760, y: 80, r: 22 },
      pebbles: 4,
      walls: withBorders([
        { x: 220, y: 140, w: 24, h: 360 },
        { x: 430, y: 20, w: 24, h: 320 },
        { x: 630, y: 180, w: 24, h: 320 }
      ]),
      glass: [
        { x: 110, y: 220, w: 72, h: 72 },
        { x: 480, y: 380, w: 110, h: 65 }
      ],
      carpets: [{ x: 270, y: 400, w: 110, h: 70 }],
      water: [],
      stashes: [],
      switches: [],
      gates: [],
      relays: [],
      keys: [
        { x: 120, y: 88 },
        { x: 540, y: 100 }
      ],
      enemies: [
        {
          type: "patrol",
          x: 325, y: 115,
          pts: [{ x: 325, y: 88 }, { x: 325, y: 430 }],
          speed: 86, sense: 1.05
        },
        {
          type: "patrol",
          x: 730, y: 360,
          pts: [{ x: 730, y: 230 }, { x: 730, y: 450 }],
          speed: 86, sense: 1.1
        }
      ]
    },
    {
      id: "lv3",
      name: "第 3 关 · 声东击西",
      subtitle: "右键或 E 键投掷诱饵石子（瞄准线可预览墙面反弹轨迹）",
      parTime: 30,
      spawn: { x: 75, y: 260 },
      exit: { x: 765, y: 260, r: 22 },
      pebbles: 5,
      walls: withBorders([
        { x: 240, y: 120, w: 340, h: 24 },
        { x: 240, y: 376, w: 340, h: 24 },
        { x: 400, y: 144, w: 24, h: 120 }
      ]),
      glass: [
        { x: 318, y: 230, w: 62, h: 60 },
        { x: 452, y: 230, w: 62, h: 60 }
      ],
      carpets: [
        { x: 255, y: 295, w: 125, h: 65 },
        { x: 450, y: 160, w: 120, h: 55 }
      ],
      water: [],
      stashes: [{ x: 495, y: 330, amount: 2 }],
      switches: [],
      gates: [],
      relays: [],
      keys: [
        { x: 410, y: 70 },
        { x: 410, y: 450 }
      ],
      enemies: [
        {
          type: "patrol",
          x: 300, y: 70,
          pts: [{ x: 195, y: 70 }, { x: 645, y: 70 }],
          speed: 96, sense: 1.2
        },
        {
          type: "patrol",
          x: 540, y: 450,
          pts: [{ x: 645, y: 450 }, { x: 195, y: 450 }],
          speed: 96, sense: 1.2
        }
      ]
    },
    {
      id: "lv4",
      name: "第 4 关 · 共振之门",
      subtitle: "新机制：用声波或反弹石子击中紫色共振开关，开启对应能量闸门",
      parTime: 34,
      spawn: { x: 78, y: 260 },
      exit: { x: 765, y: 260, r: 22 },
      pebbles: 5,
      walls: withBorders([
        { x: 240, y: 20, w: 24, h: 190 },
        { x: 240, y: 310, w: 24, h: 190 },
        { x: 560, y: 20, w: 24, h: 190 },
        { x: 560, y: 310, w: 24, h: 190 }
      ]),
      glass: [{ x: 365, y: 225, w: 95, h: 70 }],
      carpets: [
        { x: 295, y: 70, w: 120, h: 65 },
        { x: 295, y: 385, w: 120, h: 65 }
      ],
      water: [],
      stashes: [{ x: 135, y: 430, amount: 2 }],
      switches: [
        { id: "g1", x: 145, y: 90, r: 14 },
        { id: "g2", x: 470, y: 445, r: 14 }
      ],
      gates: [
        { id: "g1", x: 240, y: 210, w: 24, h: 100 },
        { id: "g2", x: 560, y: 210, w: 24, h: 100 }
      ],
      relays: [],
      keys: [
        { x: 475, y: 80 },
        { x: 685, y: 430 }
      ],
      enemies: [
        {
          type: "patrol",
          x: 410, y: 155,
          pts: [{ x: 310, y: 155 }, { x: 515, y: 155 }],
          speed: 92, sense: 1.15
        },
        {
          type: "patrol",
          x: 680, y: 130,
          pts: [{ x: 680, y: 95 }, { x: 680, y: 380 }],
          speed: 95, sense: 1.15
        }
      ]
    },
    {
      id: "lv5",
      name: "第 5 关 · 声波中继",
      subtitle: "新机制：六边形回声中继塔可无声二次放大声波；小心高灵敏的紫红监听者",
      parTime: 36,
      spawn: { x: 75, y: 435 },
      exit: { x: 760, y: 85, r: 22 },
      pebbles: 5,
      walls: withBorders([
        { x: 185, y: 140, w: 24, h: 360 },
        { x: 350, y: 20, w: 24, h: 330 },
        { x: 525, y: 170, w: 24, h: 330 },
        { x: 660, y: 20, w: 24, h: 220 }
      ]),
      glass: [
        { x: 235, y: 310, w: 80, h: 75 },
        { x: 575, y: 290, w: 85, h: 70 }
      ],
      carpets: [
        { x: 235, y: 100, w: 85, h: 90 },
        { x: 405, y: 390, w: 95, h: 80 }
      ],
      water: [],
      stashes: [{ x: 445, y: 455, amount: 2 }],
      switches: [],
      gates: [],
      relays: [
        { x: 270, y: 225, radius: 220 },
        { x: 445, y: 225, radius: 230 },
        { x: 605, y: 140, radius: 210 }
      ],
      keys: [
        { x: 100, y: 85 },
        { x: 445, y: 90 },
        { x: 745, y: 440 }
      ],
      enemies: [
        {
          type: "listener",
          x: 275, y: 420,
          pts: [{ x: 275, y: 420 }],
          speed: 122, sense: 1.45
        },
        {
          type: "patrol",
          x: 445, y: 310,
          pts: [{ x: 445, y: 145 }, { x: 445, y: 435 }],
          speed: 96, sense: 1.15
        },
        {
          type: "listener",
          x: 745, y: 265,
          pts: [{ x: 745, y: 265 }],
          speed: 125, sense: 1.45
        }
      ]
    },
    {
      id: "lv6",
      name: "第 6 关 · 脉冲猎场",
      subtitle: "新敌人：脉冲猎手会周期性释放红色声呐，被扫中时保持静止或静步即可隐匿",
      parTime: 40,
      spawn: { x: 75, y: 260 },
      exit: { x: 765, y: 260, r: 22 },
      pebbles: 6,
      walls: withBorders([
        { x: 210, y: 95, w: 24, h: 330 },
        { x: 410, y: 20, w: 24, h: 195 },
        { x: 410, y: 305, w: 24, h: 195 },
        { x: 615, y: 95, w: 24, h: 330 }
      ]),
      glass: [
        { x: 270, y: 215, w: 100, h: 90 },
        { x: 480, y: 90, w: 95, h: 65 }
      ],
      carpets: [
        { x: 270, y: 95, w: 100, h: 75 },
        { x: 480, y: 360, w: 100, h: 75 }
      ],
      water: [],
      stashes: [{ x: 115, y: 80, amount: 2 }],
      switches: [{ id: "g1", x: 318, y: 455, r: 14 }],
      gates: [{ id: "g1", x: 410, y: 215, w: 24, h: 90 }],
      relays: [{ x: 520, y: 260, radius: 220 }],
      keys: [
        { x: 320, y: 55 },
        { x: 520, y: 455 },
        { x: 710, y: 80 }
      ],
      enemies: [
        {
          type: "hunter",
          x: 320, y: 260,
          pts: [{ x: 320, y: 170 }, { x: 320, y: 365 }],
          speed: 82, sense: 1.15, pulseInterval: 3.4, pulseRadius: 215
        },
        {
          type: "patrol",
          x: 525, y: 190,
          pts: [{ x: 525, y: 120 }, { x: 525, y: 400 }],
          speed: 98, sense: 1.2
        },
        {
          type: "listener",
          x: 710, y: 390,
          pts: [{ x: 710, y: 390 }],
          speed: 124, sense: 1.4
        }
      ]
    },
    {
      id: "lv7",
      name: "第 7 关 · 深渊回响",
      subtitle: "经典回响大厅升级：多路封锁、高频脉冲与中继矩阵交错",
      parTime: 44,
      spawn: { x: 75, y: 80 },
      exit: { x: 760, y: 440, r: 22 },
      pebbles: 6,
      walls: withBorders([
        { x: 190, y: 20, w: 24, h: 240 },
        { x: 360, y: 240, w: 24, h: 260 },
        { x: 540, y: 20, w: 24, h: 260 },
        { x: 540, y: 380, w: 24, h: 120 }
      ]),
      glass: [
        { x: 255, y: 320, w: 72, h: 72 },
        { x: 420, y: 120, w: 80, h: 70 },
        { x: 640, y: 260, w: 75, h: 70 }
      ],
      carpets: [
        { x: 70, y: 320, w: 90, h: 80 },
        { x: 415, y: 315, w: 90, h: 75 }
      ],
      water: [],
      stashes: [{ x: 285, y: 455, amount: 2 }],
      switches: [{ id: "g1", x: 100, y: 445, r: 14 }],
      gates: [{ id: "g1", x: 540, y: 280, w: 24, h: 100 }],
      relays: [
        { x: 285, y: 130, radius: 225 },
        { x: 650, y: 145, radius: 225 }
      ],
      keys: [
        { x: 100, y: 370 },
        { x: 455, y: 445 },
        { x: 745, y: 85 }
      ],
      enemies: [
        {
          type: "patrol",
          x: 280, y: 170,
          pts: [{ x: 280, y: 85 }, { x: 280, y: 420 }],
          speed: 94, sense: 1.18
        },
        {
          type: "hunter",
          x: 460, y: 260,
          pts: [{ x: 460, y: 90 }, { x: 460, y: 420 }],
          speed: 92, sense: 1.2, pulseInterval: 3.3, pulseRadius: 210
        },
        {
          type: "patrol",
          x: 685, y: 240,
          pts: [{ x: 625, y: 115 }, { x: 745, y: 355 }],
          speed: 102, sense: 1.25
        }
      ]
    },
    {
      id: "lv8",
      name: "第 8 关 · 终极静默",
      subtitle: "双闸门、中继矩阵与三类捕手的精密配合考验",
      parTime: 52,
      spawn: { x: 72, y: 260 },
      exit: { x: 768, y: 260, r: 22 },
      pebbles: 7,
      walls: withBorders([
        { x: 180, y: 20, w: 24, h: 175 },
        { x: 180, y: 325, w: 24, h: 175 },
        { x: 350, y: 135, w: 24, h: 250 },
        { x: 520, y: 20, w: 24, h: 185 },
        { x: 520, y: 315, w: 24, h: 185 },
        { x: 665, y: 130, w: 24, h: 260 }
      ]),
      glass: [
        { x: 235, y: 225, w: 80, h: 70 },
        { x: 410, y: 65, w: 75, h: 60 },
        { x: 410, y: 395, w: 75, h: 60 }
      ],
      carpets: [
        { x: 235, y: 60, w: 85, h: 65 },
        { x: 235, y: 395, w: 85, h: 65 },
        { x: 565, y: 220, w: 75, h: 80 }
      ],
      water: [],
      stashes: [{ x: 448, y: 75, amount: 2 }],
      switches: [
        { id: "g1", x: 275, y: 455, r: 14 },
        { id: "g2", x: 595, y: 75, r: 14 }
      ],
      gates: [
        { id: "g1", x: 520, y: 205, w: 24, h: 110 },
        { id: "g2", x: 665, y: 20, w: 24, h: 110 }
      ],
      relays: [
        { x: 275, y: 155, radius: 220 },
        { x: 448, y: 260, radius: 240 },
        { x: 745, y: 155, radius: 200 }
      ],
      keys: [
        { x: 275, y: 75 },
        { x: 448, y: 455 },
        { x: 595, y: 445 },
        { x: 755, y: 80 }
      ],
      enemies: [
        {
          type: "patrol",
          x: 275, y: 325,
          pts: [{ x: 275, y: 165 }, { x: 275, y: 385 }],
          speed: 96, sense: 1.2
        },
        {
          type: "hunter",
          x: 448, y: 190,
          pts: [{ x: 448, y: 120 }, { x: 448, y: 375 }],
          speed: 95, sense: 1.22, pulseInterval: 3.1, pulseRadius: 225
        },
        {
          type: "listener",
          x: 595, y: 345,
          pts: [{ x: 595, y: 345 }],
          speed: 128, sense: 1.48
        },
        {
          type: "patrol",
          x: 745, y: 365,
          pts: [{ x: 745, y: 185 }, { x: 745, y: 445 }],
          speed: 100, sense: 1.25
        }
      ]
    },
    {
      id: "lv9",
      name: "第 9 关 · 潮湿暗渠",
      subtitle: "新地形：蓝色积水洼会减缓脚步并溅起水声，离开后 2.5 秒内仍会留下湿脚印！",
      parTime: 44,
      spawn: { x: 75, y: 430 },
      exit: { x: 760, y: 85, r: 22 },
      pebbles: 5,
      walls: withBorders([
        { x: 210, y: 20, w: 24, h: 310 },
        { x: 410, y: 190, w: 24, h: 310 },
        { x: 610, y: 20, w: 24, h: 300 }
      ]),
      glass: [{ x: 470, y: 70, w: 95, h: 65 }],
      carpets: [{ x: 275, y: 80, w: 95, h: 65 }],
      water: [
        { x: 260, y: 310, w: 120, h: 120 },
        { x: 465, y: 260, w: 115, h: 115 },
        { x: 660, y: 270, w: 115, h: 120 }
      ],
      stashes: [{ x: 115, y: 95, amount: 2 }],
      switches: [{ id: "g1", x: 320, y: 455, r: 14 }],
      gates: [{ id: "g1", x: 610, y: 320, w: 24, h: 180 }],
      relays: [
        { x: 320, y: 220, radius: 220 },
        { x: 520, y: 195, radius: 220 }
      ],
      keys: [
        { x: 115, y: 170 },
        { x: 525, y: 445 },
        { x: 745, y: 440 }
      ],
      enemies: [
        {
          type: "patrol",
          x: 320, y: 180,
          pts: [{ x: 320, y: 110 }, { x: 320, y: 390 }],
          speed: 96, sense: 1.2
        },
        {
          type: "listener",
          x: 520, y: 315,
          pts: [{ x: 520, y: 315 }],
          speed: 126, sense: 1.45
        },
        {
          type: "hunter",
          x: 720, y: 210,
          pts: [{ x: 720, y: 140 }, { x: 720, y: 380 }],
          speed: 92, sense: 1.2, pulseInterval: 3.2, pulseRadius: 215
        }
      ]
    },
    {
      id: "lv10",
      name: "第 10 关 · 交叉火力",
      subtitle: "双脉冲猎手在中央十字大厅交错扫描——善用 Q 暗影闪避与石子补给箱",
      parTime: 48,
      spawn: { x: 72, y: 260 },
      exit: { x: 768, y: 260, r: 22 },
      pebbles: 4,
      walls: withBorders([
        { x: 220, y: 120, w: 120, h: 24 },
        { x: 220, y: 376, w: 120, h: 24 },
        { x: 500, y: 120, w: 120, h: 24 },
        { x: 500, y: 376, w: 120, h: 24 },
        { x: 408, y: 210, w: 24, h: 100 }
      ]),
      glass: [
        { x: 240, y: 220, w: 80, h: 80 },
        { x: 520, y: 220, w: 80, h: 80 }
      ],
      carpets: [
        { x: 365, y: 55, w: 110, h: 65 },
        { x: 365, y: 400, w: 110, h: 65 }
      ],
      water: [
        { x: 350, y: 145, w: 140, h: 55 },
        { x: 350, y: 320, w: 140, h: 55 }
      ],
      stashes: [
        { x: 140, y: 80, amount: 2 },
        { x: 700, y: 440, amount: 2 }
      ],
      switches: [],
      gates: [],
      relays: [
        { x: 280, y: 65, radius: 225 },
        { x: 560, y: 455, radius: 225 }
      ],
      keys: [
        { x: 420, y: 85 },
        { x: 420, y: 435 },
        { x: 690, y: 80 }
      ],
      enemies: [
        {
          type: "hunter",
          x: 280, y: 260,
          pts: [{ x: 170, y: 170 }, { x: 170, y: 350 }, { x: 340, y: 350 }, { x: 340, y: 170 }],
          speed: 88, sense: 1.18, pulseInterval: 3.1, pulseRadius: 215
        },
        {
          type: "hunter",
          x: 560, y: 260,
          pts: [{ x: 670, y: 350 }, { x: 670, y: 170 }, { x: 500, y: 170 }, { x: 500, y: 350 }],
          speed: 88, sense: 1.18, pulseInterval: 3.1, pulseRadius: 215
        },
        {
          type: "patrol",
          x: 700, y: 260,
          pts: [{ x: 700, y: 110 }, { x: 700, y: 410 }],
          speed: 104, sense: 1.25
        }
      ]
    },
    {
      id: "lv11",
      name: "第 11 关 · 镜面回廊",
      subtitle: "三道能量闸门与错综暗渠——用反弹石子隔墙触发深处开关",
      parTime: 56,
      spawn: { x: 70, y: 80 },
      exit: { x: 765, y: 440, r: 22 },
      pebbles: 6,
      walls: withBorders([
        { x: 185, y: 20, w: 24, h: 210 },
        { x: 185, y: 330, w: 24, h: 170 },
        { x: 375, y: 20, w: 24, h: 140 },
        { x: 375, y: 260, w: 24, h: 240 },
        { x: 580, y: 20, w: 24, h: 270 },
        { x: 580, y: 390, w: 24, h: 110 }
      ]),
      glass: [
        { x: 250, y: 165, w: 80, h: 75 },
        { x: 450, y: 310, w: 90, h: 75 }
      ],
      carpets: [
        { x: 70, y: 240, w: 90, h: 80 },
        { x: 445, y: 65, w: 95, h: 70 }
      ],
      water: [
        { x: 240, y: 360, w: 105, h: 105 },
        { x: 645, y: 160, w: 115, h: 110 }
      ],
      stashes: [{ x: 485, y: 215, amount: 3 }],
      switches: [
        { id: "g1", x: 100, y: 445, r: 14 },
        { id: "g2", x: 295, y: 75, r: 14 },
        { id: "g3", x: 495, y: 450, r: 14 }
      ],
      gates: [
        { id: "g1", x: 185, y: 230, w: 24, h: 100 },
        { id: "g2", x: 375, y: 160, w: 24, h: 100 },
        { id: "g3", x: 580, y: 290, w: 24, h: 100 }
      ],
      relays: [
        { x: 295, y: 280, radius: 230 },
        { x: 490, y: 160, radius: 230 },
        { x: 705, y: 335, radius: 210 }
      ],
      keys: [
        { x: 295, y: 445 },
        { x: 490, y: 95 },
        { x: 740, y: 80 }
      ],
      enemies: [
        {
          type: "patrol",
          x: 290, y: 220,
          pts: [{ x: 290, y: 115 }, { x: 290, y: 410 }],
          speed: 98, sense: 1.22
        },
        {
          type: "listener",
          x: 490, y: 290,
          pts: [{ x: 490, y: 290 }],
          speed: 130, sense: 1.48
        },
        {
          type: "hunter",
          x: 700, y: 220,
          pts: [{ x: 660, y: 110 }, { x: 745, y: 345 }],
          speed: 95, sense: 1.22, pulseInterval: 3.0, pulseRadius: 220
        }
      ]
    },
    {
      id: "lv12",
      name: "第 12 关 · 绝对零度",
      subtitle: "最终试炼：全机制集大成——在漆黑深渊中完成无声传奇",
      parTime: 64,
      spawn: { x: 68, y: 260 },
      exit: { x: 770, y: 260, r: 22 },
      pebbles: 6,
      walls: withBorders([
        { x: 165, y: 20, w: 24, h: 180 },
        { x: 165, y: 320, w: 24, h: 180 },
        { x: 325, y: 120, w: 24, h: 280 },
        { x: 495, y: 20, w: 24, h: 190 },
        { x: 495, y: 310, w: 24, h: 190 },
        { x: 655, y: 120, w: 24, h: 280 }
      ]),
      glass: [
        { x: 220, y: 225, w: 75, h: 70 },
        { x: 385, y: 55, w: 75, h: 55 },
        { x: 545, y: 390, w: 80, h: 65 }
      ],
      carpets: [
        { x: 215, y: 60, w: 85, h: 65 },
        { x: 385, y: 400, w: 80, h: 65 },
        { x: 545, y: 220, w: 80, h: 80 }
      ],
      water: [
        { x: 215, y: 385, w: 85, h: 80 },
        { x: 385, y: 215, w: 80, h: 90 },
        { x: 545, y: 65, w: 80, h: 75 }
      ],
      stashes: [
        { x: 255, y: 155, amount: 2 },
        { x: 585, y: 165, amount: 2 }
      ],
      switches: [
        { id: "g1", x: 255, y: 455, r: 14 },
        { id: "g2", x: 585, y: 465, r: 14 }
      ],
      gates: [
        { id: "g1", x: 495, y: 210, w: 24, h: 100 },
        { id: "g2", x: 655, y: 20, w: 24, h: 100 }
      ],
      relays: [
        { x: 255, y: 330, radius: 220 },
        { x: 425, y: 160, radius: 235 },
        { x: 745, y: 155, radius: 210 }
      ],
      keys: [
        { x: 255, y: 80 },
        { x: 425, y: 445 },
        { x: 585, y: 85 },
        { x: 755, y: 435 }
      ],
      enemies: [
        {
          type: "patrol",
          x: 255, y: 260,
          pts: [{ x: 255, y: 135 }, { x: 255, y: 385 }],
          speed: 100, sense: 1.24
        },
        {
          type: "hunter",
          x: 425, y: 260,
          pts: [{ x: 425, y: 115 }, { x: 425, y: 390 }],
          speed: 98, sense: 1.25, pulseInterval: 2.9, pulseRadius: 230
        },
        {
          type: "listener",
          x: 585, y: 335,
          pts: [{ x: 585, y: 335 }],
          speed: 134, sense: 1.5
        },
        {
          type: "hunter",
          x: 740, y: 320,
          pts: [{ x: 740, y: 130 }, { x: 740, y: 420 }],
          speed: 96, sense: 1.24, pulseInterval: 3.1, pulseRadius: 220
        }
      ]
    }
  ];

  // Deterministic PRNG
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  NS.getDailySeed = function () {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  };

  NS.generateProceduralLevel = function (seedNum, floorNum, isDaily) {
    const floor = Math.max(1, floorNum || 1);
    const seed = seedNum || Math.floor(Date.now() % 100000);
    const rng = mulberry32(seed + floor * 7919);
    const innerWalls = [];
    const cols = [215, 395, 580];

    cols.forEach((cx, idx) => {
      const gapY = 85 + Math.floor(rng() * 270);
      const gapH = Math.max(92, 125 - floor * 4 + Math.floor(rng() * 25));
      if (gapY > 36) {
        innerWalls.push({ x: cx, y: 20, w: 24, h: gapY - 20 });
      }
      if (gapY + gapH < H - 36) {
        innerWalls.push({ x: cx, y: gapY + gapH, w: 24, h: H - 20 - (gapY + gapH) });
      }
      if (idx === 1 && rng() > 0.35) {
        const horizY = gapY < 260 ? 370 : 140;
        innerWalls.push({ x: cx + 24, y: horizY, w: 120, h: 22 });
      }
    });

    const spawn = { x: 75, y: 90 + Math.floor(rng() * 340) };
    const exit = { x: 760, y: 90 + Math.floor(rng() * 340), r: 22 };

    const zones = [
      { xMin: 110, xMax: 185 },
      { xMin: 270, xMax: 365 },
      { xMin: 455, xMax: 545 },
      { xMin: 635, xMax: 720 }
    ];

    const glass = [];
    const carpets = [];
    const water = [];
    const stashes = [];
    const keys = [];
    const relays = [];
    const enemies = [];

    function nudgeClear(pt, pad) {
      const p = pad || 26;
      for (const w of innerWalls) {
        if (pt.x > w.x - p && pt.x < w.x + w.w + p && pt.y > w.y - p && pt.y < w.y + w.h + p) {
          if (pt.y < w.y + w.h / 2) pt.y = Math.max(42, w.y - p - 4);
          else pt.y = Math.min(H - 42, w.y + w.h + p + 4);
        }
      }
      return pt;
    }

    // Add 1 pebble stash in zone 0 or 1
    stashes.push({
      ...nudgeClear({ x: 145, y: Math.round(90 + rng() * 340) }, 26),
      amount: 2
    });

    const speedBonus = Math.min(28, (floor - 1) * 5);

    for (let i = 1; i < zones.length; i++) {
      const z = zones[i];
      const gx = z.xMin + rng() * (z.xMax - z.xMin - 65);
      const gy = 70 + rng() * 330;
      if (rng() < 0.55) {
        glass.push({ x: Math.round(gx), y: Math.round(gy), w: 68, h: 64 });
      } else {
        water.push({ x: Math.round(gx), y: Math.round(gy), w: 80, h: 72 });
      }

      const cx = z.xMin + rng() * (z.xMax - z.xMin - 75);
      const cy = gy > 260 ? 60 + rng() * 110 : 340 + rng() * 90;
      carpets.push({ x: Math.round(cx), y: Math.round(cy), w: 78, h: 64 });

      const kPt = nudgeClear({
        x: Math.round((z.xMin + z.xMax) * 0.5),
        y: Math.round(70 + rng() * 380)
      }, 28);
      keys.push(kPt);

      if (i === 1 || i === 2) {
        const rPt = nudgeClear({
          x: Math.round((z.xMin + z.xMax) * 0.5),
          y: Math.round(140 + rng() * 240)
        }, 28);
        relays.push({ x: rPt.x, y: rPt.y, radius: 220 });
      }

      const roll = rng();
      const ex = Math.round((z.xMin + z.xMax) * 0.5);
      const hunterChance = Math.min(0.45, 0.24 + floor * 0.05);
      if (roll < hunterChance) {
        const eStart = nudgeClear({ x: ex, y: 260 }, 24);
        const p1 = nudgeClear({ x: ex, y: 95 }, 24);
        const p2 = nudgeClear({ x: ex, y: 425 }, 24);
        enemies.push({
          type: "hunter",
          x: eStart.x, y: eStart.y,
          pts: [p1, p2],
          speed: 86 + speedBonus + Math.floor(rng() * 10),
          sense: 1.18 + Math.min(0.2, floor * 0.03),
          pulseInterval: Math.max(2.5, 3.5 - floor * 0.12),
          pulseRadius: 215
        });
      } else if (roll < hunterChance + 0.3) {
        const lPt = nudgeClear({ x: ex, y: Math.round(140 + rng() * 240) }, 24);
        enemies.push({
          type: "listener",
          x: lPt.x, y: lPt.y,
          pts: [{ x: lPt.x, y: lPt.y }],
          speed: 120 + speedBonus,
          sense: 1.42 + Math.min(0.18, floor * 0.03)
        });
      } else {
        const eStart = nudgeClear({ x: ex, y: 260 }, 24);
        const p1 = nudgeClear({ x: ex, y: 85 }, 24);
        const p2 = nudgeClear({ x: ex, y: 435 }, 24);
        enemies.push({
          type: "patrol",
          x: eStart.x, y: eStart.y,
          pts: [p1, p2],
          speed: 92 + speedBonus + Math.floor(rng() * 12),
          sense: 1.18 + Math.min(0.2, floor * 0.03)
        });
      }
    }

    return {
      id: isDaily ? `daily_${seed}` : `endless_${seed}_f${floor}`,
      isEndless: !isDaily,
      isDaily: !!isDaily,
      floor,
      seed,
      name: isDaily ? `每日挑战 · ${seed}` : `无尽深渊 · 第 ${floor} 层`,
      subtitle: isDaily
        ? "全球统一今日种子——冲击最高 S 级速通纪录！"
        : `种子 #${seed} · 越深层捕手速度越快、脉冲越密集`,
      parTime: 38 + Math.min(12, floor * 2),
      spawn,
      exit,
      pebbles: 5,
      walls: withBorders(innerWalls),
      glass,
      carpets,
      water,
      stashes,
      switches: [],
      gates: [],
      relays,
      keys,
      enemies
    };
  };
})(window);
