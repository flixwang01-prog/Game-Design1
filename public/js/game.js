/* ==========================================================================
   GALEFALCON: SKY-CHASM — v2 Main Game Engine
   Pure 2D pixel-slice stacked Galefalcon-X, twin counter-rotating grass &
   water vortices, snow-tracking armored rail-tanks, sakura petals, and boss!
   ========================================================================== */
(function () {
  'use strict';

  const { WORLD_W, WORLD_H, T_WATER, T_PAD, T_SNOW } = window.WORLD_CONST;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const miniCanvas = document.getElementById('minimap-canvas');
  const miniCtx = miniCanvas.getContext('2d');

  const ui = {
    hud: document.getElementById('hud'),
    hudBottom: document.getElementById('hud-bottom'),
    titleOverlay: document.getElementById('title-overlay'),
    upgradeOverlay: document.getElementById('upgrade-overlay'),
    upgradeChoices: document.getElementById('upgrade-choices'),
    pauseOverlay: document.getElementById('pause-overlay'),
    gameoverOverlay: document.getElementById('gameover-overlay'),
    hullFill: document.getElementById('hull-fill'),
    hullText: document.getElementById('hull-text'),
    boostFill: document.getElementById('boost-fill'),
    altBadge: document.getElementById('alt-badge'),
    hudZone: document.getElementById('hud-zone'),
    primaryName: document.getElementById('primary-name'),
    missileName: document.getElementById('missile-name'),
    missileCdFill: document.getElementById('missile-cd-fill'),
    rotorModeLabel: document.getElementById('rotor-mode-label'),
    slotRotor: document.getElementById('slot-rotor'),
    hudWave: document.getElementById('hud-wave'),
    hudRemaining: document.getElementById('hud-remaining'),
    bossBar: document.getElementById('boss-bar'),
    bossName: document.getElementById('boss-name'),
    bossHpText: document.getElementById('boss-hp-text'),
    bossFill: document.getElementById('boss-fill'),
    announcement: document.getElementById('announcement'),
    hudScore: document.getElementById('hud-score'),
    hudCombo: document.getElementById('hud-combo'),
    comboBadge: document.getElementById('combo-badge'),
    comboFill: document.getElementById('combo-fill'),
    hudLevel: document.getElementById('hud-level'),
    xpFill: document.getElementById('xp-fill'),
    btnAudio: document.getElementById('btn-audio'),
    btnPause: document.getElementById('btn-pause'),
    btnLaunch: document.getElementById('btn-launch'),
    btnFreeflight: document.getElementById('btn-freeflight'),
    btnResume: document.getElementById('btn-resume'),
    btnRestartPause: document.getElementById('btn-restart-pause'),
    btnRetry: document.getElementById('btn-retry'),
    btnBackTitle: document.getElementById('btn-back-title'),
    finalScore: document.getElementById('final-score'),
    finalWave: document.getElementById('final-wave'),
    finalKills: document.getElementById('final-kills'),
    finalCombo: document.getElementById('final-combo'),
  };

  // Intimate, tactile chunky pixel-art logical resolution (~516x290 at 16:9!)
  let viewW = 520;
  let viewH = 292;
  function resizeCanvas() {
    const ww = window.innerWidth || 1280;
    const wh = window.innerHeight || 720;
    const targetH = Math.max(264, Math.min(316, Math.round(wh / Math.max(2.15, Math.min(2.85, wh / 292)))));
    const targetW = Math.round(targetH * (ww / wh));
    viewW = targetW;
    viewH = targetH;
    canvas.width = viewW;
    canvas.height = viewH;
    ctx.imageSmoothingEnabled = false;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const sound = new window.SoundEngine();
  const sprites = window.createSpriteLibrary();
  const world = new window.SkyWorld(sprites);

  const UPGRADES = [
    {
      id: 'gatling',
      tag: 'PRIMARY // 主炮进化',
      name: '暴风转管机炮',
      desc: '提升射速并增加弹道数量，将双联机炮逐步强化为五联钨芯弹幕。',
      max: 5,
    },
    {
      id: 'rail',
      tag: 'ENERGY // 磁轨贯穿',
      name: '双联电磁磁轨',
      desc: '周期性发射高能贯穿青蓝磁轨炮束，直接穿透敌方护盾与重装甲。',
      max: 5,
    },
    {
      id: 'missile',
      tag: 'ORDNANCE // 锁定蜂群',
      name: '蜂群追踪导弹',
      desc: '增加锁定目标上限 (+2)、大幅缩短装填冷却，并扩展爆破溅射范围。',
      max: 5,
    },
    {
      id: 'flak',
      tag: 'HEAVY // 爆破冲击',
      name: '裂空电浆榴弹',
      desc: '齐射附带高爆电浆榴弹，命中瞬间产生气浪冲击波席卷敌阵与原野草浪。',
      max: 5,
    },
    {
      id: 'vortex',
      tag: 'ROTOR // 双风眼过载',
      name: '双旋风眼过载',
      desc: '扩大双旋翼反向风眼半径；低空悬停与疾冲时偏转敌方弹幕并撕裂近身敌机。',
      max: 4,
    },
    {
      id: 'wingman',
      tag: 'DRONE // 僚机编队',
      name: '浮游僚机编队',
      desc: '部署可旋转像素切片护卫僚机环绕巡航，自动锁定并点射周围敌机。',
      max: 3,
    },
    {
      id: 'armor',
      tag: 'CHASSIS // 机体整备',
      name: '钛金装甲整备',
      desc: '立即修复 55% 装甲、永久提升最大装甲 +35，并加快推进过载恢复。',
      max: 5,
    },
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  function angleDiff(a, b) {
    return ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  }

  const keys = Object.create(null);
  const mouse = {
    sx: viewW * 0.65,
    sy: viewH * 0.45,
    wx: world.helipad.x + 120,
    wy: world.helipad.y,
    left: false,
    right: false,
  };

  let mode = 'title';
  let prevModeBeforePause = 'playing';
  let time = 0;
  let score = 0;
  let combo = 1;
  let maxCombo = 1;
  let comboTimer = 0;
  let kills = 0;
  let xp = 0;
  let xpNeeded = 120;
  let level = 1;
  let wave = 1;
  let waveSpawnQueue = [];
  let waveSpawnTimer = 0;
  let waveClearDelay = 0;
  let bossActive = null;
  let announceTimer = 0;
  let shakeMag = 0;
  let hitStop = 0;
  let flashOverlay = 0;
  let takeoffTimer = 0;

  const cam = {
    x: world.helipad.x - viewW * 0.5,
    y: world.helipad.y - viewH * 0.3,
  };

  let player = null;
  let bullets = [];
  let enemyBullets = [];
  let missiles = [];
  let enemies = [];
  let turrets = [];
  let tanks = [];
  let wrecks = [];
  let particles = [];
  let pickups = [];
  let floatTexts = [];
  let wingmen = [];
  let lockedTargets = [];
  let railBeams = [];

  function resetPlayer() {
    player = {
      x: world.helipad.x,
      y: world.helipad.y,
      vx: 0,
      vy: 0,
      angle: -Math.PI * 0.18,
      aimAngle: -Math.PI * 0.18,
      alt: 0,
      roll: 0,
      pitch: 0,
      tilt: 0,
      rpm: 0.68,
      rotorAngle: 0,
      hoverMode: false,
      hp: 120,
      maxHp: 120,
      boost: 100,
      maxBoost: 100,
      dashTimer: 0,
      dashCooldown: 0,
      invuln: 0,
      hitFlash: 0,
      fireCd: 0,
      shotCount: 0,
      flakCd: 0,
      missileCd: 0,
      missileMaxCd: 3.6,
      vortexPulseTimer: 0,
      upgrades: {
        gatling: 1,
        rail: 0,
        missile: 1,
        flak: 0,
        vortex: 0,
        wingman: 0,
        armor: 0,
      },
    };
  }

  function resetWorldRun() {
    resetPlayer();
    world.resetDecals();
    bullets = [];
    enemyBullets = [];
    missiles = [];
    enemies = [];
    turrets = [];
    tanks = [];
    wrecks = [];
    particles = [];
    pickups = [];
    floatTexts = [];
    wingmen = [];
    lockedTargets = [];
    railBeams = [];

    for (let i = 0; i < world.props.length; i++) {
      const p = world.props[i];
      if (p.destructible) {
        p.alive = true;
        p.hp = p.maxHp;
      }
    }

    score = 0;
    combo = 1;
    maxCombo = 1;
    comboTimer = 0;
    kills = 0;
    xp = 0;
    xpNeeded = 110;
    level = 1;
    wave = 1;
    waveSpawnQueue = [];
    waveSpawnTimer = 0;
    waveClearDelay = 0;
    bossActive = null;
    shakeMag = 0;
    hitStop = 0;
    flashOverlay = 0;
    ui.bossBar.classList.add('hidden');
  }

  resetWorldRun();

  // Exact left & right wingtip rotor world positions for twin counter-rotating grass & water vortices!
  function getPlayerRotorVortices() {
    const cos = Math.cos(player.angle);
    const sin = Math.sin(player.angle);
    const perpX = -sin;
    const perpY = cos;
    const spread = 28; // matches Galefalcon-X wide twin ducted-fan wingspan!
    const backShift = -player.tilt * 10;
    const altFactor = clamp(1.24 - player.alt / 42, 0.34, 1.25);
    const hoverBonus = player.hoverMode ? 1.52 : 1.0;
    const vortexLvl = player.upgrades.vortex;
    const strength = player.rpm * altFactor * hoverBonus * (1 + vortexLvl * 0.16);
    const radius = (player.hoverMode ? 108 : 82) + vortexLvl * 15;

    const list = [
      {
        x: player.x + cos * backShift - perpX * spread,
        y: player.y + sin * backShift - perpY * spread,
        radius,
        strength,
        dir: -1, // Left rotor: Counter-Clockwise wind eye!
      },
      {
        x: player.x + cos * backShift + perpX * spread,
        y: player.y + sin * backShift + perpY * spread,
        radius,
        strength,
        dir: 1,  // Right rotor: Clockwise wind eye!
      },
    ];

    if (bossActive && bossActive.hp > 0) {
      const bc = Math.cos(bossActive.angle);
      const bs = Math.sin(bossActive.angle);
      const bpX = -bs;
      const bpY = bc;
      for (const [fx, fy, dir] of [[-28, -33, -1], [-28, 33, 1], [24, -33, 1], [24, 33, -1]]) {
        list.push({
          x: bossActive.x + bc * fx + bpX * fy,
          y: bossActive.y + bs * fx + bpY * fy,
          radius: 95,
          strength: 0.95,
          dir,
        });
      }
    }
    return list;
  }

  function announce(text, duration = 2.6) {
    ui.announcement.textContent = text;
    ui.announcement.classList.remove('hidden');
    announceTimer = duration;
  }

  function addFloatText(x, y, text, color = '#fff0b8') {
    floatTexts.push({ x, y, text, color, life: 0.95, vy: -24 });
  }

  function spawnPetal(x, y, vx, vy) {
    particles.push({
      kind: 'spark',
      x,
      y,
      alt: 12 + Math.random() * 14,
      vx: vx + (Math.random() - 0.5) * 26,
      vy: vy + (Math.random() - 0.5) * 26,
      vz: 4 + Math.random() * 8,
      size: Math.random() < 0.5 ? 2 : 1.5,
      color: Math.random() < 0.5 ? '#ffb8d4' : '#ffe6f0',
      life: 0.95 + Math.random() * 0.7,
      maxLife: 1.6,
      drag: 0.96,
    });
  }

  /* ------------------------------------------------------------------------
     VOLUMETRIC PIXEL EXPLOSIONS & FIREBALLS (Reference #3 Style!)
     ------------------------------------------------------------------------ */
  function spawnExplosion(x, y, alt, scale = 1, scorchGround = false) {
    sound.playExplosion(scale);
    shakeMag = Math.max(shakeMag, Math.min(13, 3.2 * scale));
    world.addShockwave(x, y, 65 * scale + 35, 1.2 * scale);
    if (scorchGround || alt < 14) {
      world.stampScorchCrater(x, y, 16 * scale);
    }

    particles.push({
      kind: 'ring',
      x,
      y,
      alt,
      r: 4,
      maxR: 30 * scale + 12,
      life: 0.34 + scale * 0.08,
      maxLife: 0.34 + scale * 0.08,
      color: '#ffd98a',
    });

    // Chunky outlined fiery puffs + rising smoke billows (Reference #3!)
    const puffCount = Math.round(10 * scale + 6);
    for (let i = 0; i < puffCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (12 + Math.random() * 48) * Math.sqrt(scale);
      const isSmoke = i >= puffCount * 0.55;
      particles.push({
        kind: isSmoke ? 'smokePuff' : 'firePuff',
        x: x + (Math.random() - 0.5) * 10 * scale,
        y: y + (Math.random() - 0.5) * 10 * scale,
        alt: alt + Math.random() * 6,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: isSmoke ? 16 + Math.random() * 18 : 10 + Math.random() * 24,
        size: (isSmoke ? 6 : 5) * scale + Math.random() * 5 * scale,
        color: isSmoke ? '#4f5563' : i % 3 === 0 ? '#fff2a6' : i % 3 === 1 ? '#ff8b2b' : '#e33b1e',
        life: (isSmoke ? 0.95 : 0.44) + Math.random() * 0.35,
        maxLife: isSmoke ? 1.25 : 0.72,
        drag: 0.92,
      });
    }

    // Crisp flying embers
    const sparkCount = Math.round(14 * scale + 8);
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (35 + Math.random() * 135) * Math.sqrt(scale);
      particles.push({
        kind: 'spark',
        x,
        y,
        alt: alt + 4,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: (Math.random() - 0.2) * 34,
        size: 1.5 + Math.random() * 2,
        color: i % 2 === 0 ? '#fff4b8' : '#ff6c2b',
        life: 0.35 + Math.random() * 0.32,
        maxLife: 0.65,
        drag: 0.94,
      });
    }
  }

  function spawnSpark(x, y, alt, color = '#ffe58a', count = 5) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 85;
      particles.push({
        kind: 'spark',
        x,
        y,
        alt,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: (Math.random() - 0.3) * 20,
        size: 1.5 + Math.random() * 1.5,
        color,
        life: 0.16 + Math.random() * 0.16,
        maxLife: 0.32,
        drag: 0.9,
      });
    }
  }

  // Surface-aware rotor downwash effects (Grass clippings, Water spray, Snow powder!)
  function spawnRotorSurfaceEffects(vortices) {
    for (let i = 0; i < Math.min(2, vortices.length); i++) {
      const v = vortices[i];
      if (v.strength < 0.35) continue;
      const t = world.getTerrainAt(v.x, v.y);
      if (t === 0 || t === 1) continue;

      const emitCount = t === T_WATER ? 2 : t === T_SNOW ? 2 : 1;
      for (let k = 0; k < emitCount; k++) {
        if (Math.random() > v.strength * 0.62) continue;
        const a = Math.random() * Math.PI * 2;
        const r = 8 + Math.random() * 26;
        const px = v.x + Math.cos(a) * r;
        const py = v.y + Math.sin(a) * r;
        const nx = Math.cos(a);
        const ny = Math.sin(a);
        const speed = 36 + v.strength * 40;

        let col = Math.random() < 0.3 ? '#ffb8d2' : '#dcf274'; // meadow grass & sakura petals
        let size = 1.6;
        if (t === T_WATER) {
          col = Math.random() < 0.65 ? '#e6fdff' : '#7ef0ff'; // sparkling water spray droplets!
          size = 1.8;
        } else if (t === T_SNOW) {
          col = Math.random() < 0.7 ? '#f4fbff' : '#b7d6eb'; // snow-powder spiral!
          size = 2.2;
        } else if (t === 3) {
          col = '#f5a349'; // autumn leaf
        } else if (t === T_PAD) {
          col = '#72f2ff'; // subtle magnetic pad spark/dust
        }

        particles.push({
          kind: 'spark',
          x: px,
          y: py,
          alt: 2 + Math.random() * 6,
          vx: (nx * 0.65 - ny * v.dir * 0.98) * speed,
          vy: (ny * 0.65 + nx * v.dir * 0.98) * speed,
          vz: t === T_WATER ? 16 + Math.random() * 14 : 9 + Math.random() * 12,
          size,
          color: col,
          life: 0.32 + Math.random() * 0.38,
          maxLife: 0.7,
          drag: 0.94,
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     WAVE DIRECTOR, GROUND ARMORED TANKS & AERIAL SQUADRONS
     ------------------------------------------------------------------------ */
  const TURRET_SITES = [
    { x: 1135, y: 920 },
    { x: 1365, y: 920 },
    { x: 1135, y: 1256 },
    { x: 1385, y: 1256 },
    { x: 1620, y: 1055 },
    { x: 1080, y: 635 },
  ];

  // Scenic armored tank patrol waypoints cleanly on solid snow & highland ground!
  const TANK_ROUTES = [
    [{ x: 640, y: 510 }, { x: 760, y: 555 }, { x: 740, y: 635 }, { x: 620, y: 590 }],
    [{ x: 1320, y: 310 }, { x: 1470, y: 485 }, { x: 1315, y: 590 }, { x: 1255, y: 345 }],
    [{ x: 1520, y: 1120 }, { x: 1710, y: 1260 }, { x: 1850, y: 1060 }, { x: 1640, y: 960 }],
    [{ x: 480, y: 1180 }, { x: 660, y: 1260 }, { x: 745, y: 1140 }, { x: 560, y: 1090 }],
  ];

  function spawnGroundTank(routeIdx, scaleHp = 1) {
    const route = TANK_ROUTES[routeIdx % TANK_ROUTES.length];
    const start = route[0];
    tanks.push({
      type: 'tank',
      x: start.x,
      y: start.y,
      angle: Math.atan2(route[1].y - start.y, route[1].x - start.x),
      turretAngle: 0,
      route,
      wpIdx: 1,
      speed: 34,
      hp: Math.round(92 * scaleHp),
      maxHp: Math.round(92 * scaleHp),
      fireCd: 1.6 + Math.random() * 1.2,
      trackTimer: 0,
      hitFlash: 0,
      radius: 17,
      scoreVal: 320,
      xpVal: 42,
    });
  }

  function startWave(w) {
    wave = w;
    waveSpawnQueue = [];
    waveSpawnTimer = 0.5;
    bossActive = null;
    ui.bossBar.classList.add('hidden');

    const isBossWave = w % 4 === 0;
    if (isBossWave) {
      announce(`⚠ 警报 · 第 ${w} 波 · 天穹巨鲸旗舰入侵 ⚠`, 3.4);
      spawnLeviathanBoss(w);
      for (let i = 0; i < 4 + w; i++) {
        waveSpawnQueue.push(i % 3 === 0 ? 'valkyrie' : 'dart');
      }
    } else {
      const names = [
        '晶樱风原截击战',
        '冰脊霜谷雪原装甲突袭',
        '生态穹顶与古铜穹门攻防',
        '磁浮云桥全面总攻',
      ];
      announce(`WAVE ${String(w).padStart(2, '0')} // ${names[(w - 1) % names.length]}`, 2.5);

      const dartCount = 5 + w * 2;
      const corvetteCount = w >= 2 ? Math.min(6, 1 + Math.floor(w * 0.8)) : 0;
      const valkyrieCount = w >= 3 ? Math.min(4, Math.floor((w - 1) * 0.7)) : 0;

      for (let i = 0; i < dartCount; i++) waveSpawnQueue.push('dart');
      for (let i = 0; i < corvetteCount; i++) waveSpawnQueue.push('corvette');
      for (let i = 0; i < valkyrieCount; i++) waveSpawnQueue.push('valkyrie');
      for (let i = waveSpawnQueue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [waveSpawnQueue[i], waveSpawnQueue[j]] = [waveSpawnQueue[j], waveSpawnQueue[i]];
      }
    }

    // Spawn snow-tracking Armored Rail-Tanks!
    const desiredTanks = Math.min(TANK_ROUTES.length, 2 + Math.floor(w * 0.6));
    const scaleHp = 1 + (w - 1) * 0.18;
    for (let i = 0; i < desiredTanks; i++) {
      if (tanks.length < 4) spawnGroundTank(i + w, scaleHp);
    }

    const desiredTurrets = Math.min(TURRET_SITES.length, 2 + Math.floor(w * 0.75));
    for (let i = 0; i < desiredTurrets; i++) {
      const site = TURRET_SITES[i];
      if (!turrets.some((t) => Math.hypot(t.x - site.x, t.y - site.y) < 10)) {
        turrets.push({
          x: site.x,
          y: site.y,
          angle: Math.random() * Math.PI * 2,
          hp: 70 + w * 18,
          maxHp: 70 + w * 18,
          fireCd: 1.5 + Math.random() * 1.5,
          hitFlash: 0,
          radius: 17,
          scoreVal: 260,
          xpVal: 32,
        });
      }
    }
  }

  function pickSpawnPos() {
    for (let tries = 0; tries < 12; tries++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 340 + Math.random() * 160;
      const x = clamp(player.x + Math.cos(a) * dist, 120, WORLD_W - 120);
      const y = clamp(player.y + Math.sin(a) * dist, 120, WORLD_H - 120);
      if (Math.hypot(x - player.x, y - player.y) > 270) return { x, y };
    }
    return { x: WORLD_W - 180, y: 420 };
  }

  function spawnEnemy(type) {
    const pos = pickSpawnPos();
    const scaleHp = 1 + (wave - 1) * 0.16;
    if (type === 'dart') {
      enemies.push({
        type: 'dart',
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        angle: Math.atan2(player.y - pos.y, player.x - pos.x),
        alt: 24 + Math.random() * 8,
        roll: 0,
        hp: Math.round(34 * scaleHp),
        maxHp: Math.round(34 * scaleHp),
        speed: 136 + Math.random() * 22,
        fireCd: 0.9 + Math.random() * 0.9,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        radius: 14,
        hitFlash: 0,
        scoreVal: 140,
        xpVal: 20,
      });
    } else if (type === 'corvette') {
      enemies.push({
        type: 'corvette',
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        angle: Math.atan2(player.y - pos.y, player.x - pos.x),
        alt: 28,
        roll: 0,
        hp: Math.round(115 * scaleHp),
        maxHp: Math.round(115 * scaleHp),
        speed: 78,
        fireCd: 1.3 + Math.random() * 0.7,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        radius: 20,
        hitFlash: 0,
        hasShield: true,
        scoreVal: 360,
        xpVal: 46,
      });
    } else if (type === 'valkyrie') {
      enemies.push({
        type: 'valkyrie',
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        angle: Math.atan2(player.y - pos.y, player.x - pos.x),
        alt: 29,
        roll: 0,
        rotorAngle: 0,
        hp: Math.round(145 * scaleHp),
        maxHp: Math.round(145 * scaleHp),
        speed: 122,
        fireCd: 1.0,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        radius: 19,
        hitFlash: 0,
        scoreVal: 520,
        xpVal: 64,
      });
    }
  }

  function spawnLeviathanBoss(w) {
    const scale = 1 + Math.floor(w / 4 - 1) * 0.45;
    const boss = {
      type: 'boss',
      x: 1520,
      y: 960,
      vx: 0,
      vy: 0,
      angle: Math.PI,
      alt: 36,
      roll: 0,
      hp: Math.round(1350 * scale),
      maxHp: Math.round(1350 * scale),
      speed: 52,
      fireCd: 1.4,
      ringCd: 4.5,
      radius: 50,
      hitFlash: 0,
      fanAngle: 0,
      scoreVal: 4200,
      xpVal: 260,
    };
    enemies.push(boss);
    bossActive = boss;
    ui.bossBar.classList.remove('hidden');
    ui.bossName.textContent = `天穹巨鲸 // LEVIATHAN MK-${Math.max(1, Math.floor(w / 4))}`;
  }

  /* ------------------------------------------------------------------------
     WEAPONS, LOCK-ON MISSILES & WINGMAN DRONES
     ------------------------------------------------------------------------ */
  function firePlayerPrimary() {
    const u = player.upgrades;
    const baseRate = Math.max(0.068, 0.145 - (u.gatling - 1) * 0.017);
    player.fireCd = baseRate;
    player.shotCount++;

    const ang = player.aimAngle;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const perpX = -sin;
    const perpY = cos;
    const noseX = player.x + cos * 22;
    const noseY = player.y + sin * 22;

    const streams = u.gatling;
    const dmg = 13 + u.gatling * 2.5;
    const spd = 460 + u.gatling * 22;

    if (streams === 1) {
      for (const side of [-5, 5]) {
        bullets.push({
          kind: 'tracer',
          x: noseX + perpX * side,
          y: noseY + perpY * side,
          vx: cos * spd + (Math.random() - 0.5) * 14,
          vy: sin * spd + (Math.random() - 0.5) * 14,
          alt: player.alt,
          dmg,
          life: 1.05,
          radius: 3.5,
          color: '#ffe382',
        });
      }
    } else {
      const count = streams + 1;
      for (let i = 0; i < count; i++) {
        const frac = i / (count - 1) - 0.5;
        const spreadA = ang + frac * (0.14 + streams * 0.02);
        const sideOff = frac * 14;
        bullets.push({
          kind: 'tracer',
          x: noseX + perpX * sideOff,
          y: noseY + perpY * sideOff,
          vx: Math.cos(spreadA) * spd,
          vy: Math.sin(spreadA) * spd,
          alt: player.alt,
          dmg: dmg * 0.82,
          life: 1.05,
          radius: 3.5,
          color: i % 2 === 0 ? '#ffe382' : '#ff9b42',
        });
      }
    }

    particles.push({
      kind: 'spark',
      x: player.x + perpX * 6,
      y: player.y + perpY * 6,
      alt: player.alt + 2,
      vx: perpX * (38 + Math.random() * 24) - cos * 18,
      vy: perpY * (38 + Math.random() * 24) - sin * 18,
      vz: 14,
      size: 1.5,
      color: '#e8b954',
      life: 0.45,
      maxLife: 0.45,
      drag: 0.96,
    });

    sound.playAutocannon('gatling');

    if (u.rail > 0 && player.shotCount % Math.max(2, 6 - u.rail) === 0) {
      fireRailLance(noseX, noseY, ang, 38 + u.rail * 18);
    }

    if (u.flak > 0 && player.flakCd <= 0) {
      player.flakCd = Math.max(0.38, 0.92 - u.flak * 0.11);
      bullets.push({
        kind: 'flak',
        x: noseX,
        y: noseY,
        vx: cos * 310,
        vy: sin * 310,
        alt: player.alt,
        dmg: 32 + u.flak * 14,
        splash: 58 + u.flak * 12,
        life: 1.35,
        radius: 6,
        color: '#ff6e40',
      });
      sound.playAutocannon('flak');
    }
  }

  function fireRailLance(sx, sy, ang, dmg) {
    sound.playAutocannon('rail');
    const len = 360;
    const ex = sx + Math.cos(ang) * len;
    const ey = sy + Math.sin(ang) * len;
    railBeams.push({ sx, sy, ex, ey, alt: player.alt, life: 0.16, maxLife: 0.16 });

    const checkHit = (target, kind) => {
      const dx = ex - sx;
      const dy = ey - sy;
      const t = clamp(((target.x - sx) * dx + (target.y - sy) * dy) / (len * len), 0, 1);
      const px = sx + dx * t;
      const py = sy + dy * t;
      if (Math.hypot(target.x - px, target.y - py) < target.radius + 7) {
        damageTarget(target, dmg, kind, true);
        spawnSpark(target.x, target.y, target.alt || 10, '#72f5ff', 8);
      }
    };
    for (let i = enemies.length - 1; i >= 0; i--) checkHit(enemies[i], 'enemy');
    for (let i = turrets.length - 1; i >= 0; i--) checkHit(turrets[i], 'turret');
    for (let i = tanks.length - 1; i >= 0; i--) checkHit(tanks[i], 'tank');
  }

  function updateLockOnTargets() {
    const cap = 4 + (player.upgrades.missile - 1) * 2;
    const prevCount = lockedTargets.length;
    lockedTargets = [];
    if (player.missileCd > 0) return;

    const candidates = [];
    const scan = (arr, kind) => {
      for (let i = 0; i < arr.length; i++) {
        const e = arr[i];
        const dCursor = Math.hypot(e.x - mouse.wx, e.y - mouse.wy);
        const dPlayer = Math.hypot(e.x - player.x, e.y - player.y);
        if (dCursor < 180 && dPlayer < 450) {
          candidates.push({ ref: e, kind, score: dCursor });
        }
      }
    };
    scan(enemies, 'enemy');
    scan(turrets, 'turret');
    scan(tanks, 'tank');
    candidates.sort((a, b) => a.score - b.score);
    lockedTargets = candidates.slice(0, cap);
    if (lockedTargets.length > prevCount) sound.playLockOn();
  }

  function fireSwarmMissiles() {
    if (player.missileCd > 0) return;
    const u = player.upgrades.missile;
    const cap = 4 + (u - 1) * 2;
    player.missileMaxCd = Math.max(1.5, 3.6 - (u - 1) * 0.45);
    player.missileCd = player.missileMaxCd;

    const targets = lockedTargets.length > 0 ? lockedTargets : [];
    const launchCount = Math.max(2, targets.length > 0 ? Math.min(cap, Math.max(4, targets.length * 2)) : cap);
    sound.playMissileLaunch();
    shakeMag = Math.max(shakeMag, 2.5);

    const perpX = -Math.sin(player.angle);
    const perpY = Math.cos(player.angle);

    for (let i = 0; i < launchCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = (i - (launchCount - 1) * 0.5) * 0.22;
      const initAngle = player.angle + spread + side * 0.38;
      const targetEntry = targets.length > 0 ? targets[i % targets.length] : null;
      missiles.push({
        x: player.x + perpX * (side * 14),
        y: player.y + perpY * (side * 14),
        vx: Math.cos(initAngle) * 165,
        vy: Math.sin(initAngle) * 165,
        angle: initAngle,
        alt: player.alt - 2,
        speed: 315 + u * 18,
        dmg: 44 + u * 14,
        splash: 44 + u * 8,
        target: targetEntry ? targetEntry.ref : null,
        life: 3.0,
        trailTimer: 0,
      });
    }
  }

  function syncWingmanCount() {
    const desired = player.upgrades.wingman;
    while (wingmen.length < desired) {
      wingmen.push({
        orbitAngle: (wingmen.length * Math.PI * 2) / Math.max(1, desired),
        x: player.x,
        y: player.y,
        angle: player.angle,
        fireCd: 0.4,
      });
    }
  }

  /* ------------------------------------------------------------------------
     DAMAGE, SCORING & UPGRADE PROGRESSION
     ------------------------------------------------------------------------ */
  function damageTarget(target, dmg, kind, pierceShield = false, hitAngle = 0) {
    if (kind === 'enemy' && target.hasShield && !pierceShield) {
      const diff = Math.abs(angleDiff(target.angle, hitAngle + Math.PI));
      if (diff < 1.15) {
        dmg *= 0.35;
        spawnSpark(target.x, target.y, target.alt || 26, '#69f0ff', 4);
      }
    }

    target.hp -= dmg;
    target.hitFlash = 0.08;
    sound.playHit();

    if (target.hp <= 0) {
      killTarget(target, kind);
    }
  }

  function killTarget(target, kind) {
    const isBoss = kind === 'enemy' && target.type === 'boss';
    const isTank = kind === 'tank';
    const scale = isBoss ? 3.2 : isTank || target.type === 'corvette' || target.type === 'valkyrie' ? 1.5 : 1.05;
    spawnExplosion(target.x, target.y, target.alt || 8, scale, isTank || kind === 'turret');

    if (isTank) {
      // Leave persistent blackened smoking wreck in the snow/field (Reference #3!)
      wrecks.push({
        x: target.x,
        y: target.y,
        angle: target.angle,
        smokeTimer: 0,
        life: 42,
      });
    }

    if (isBoss) {
      hitStop = 0.09;
      flashOverlay = 0.65;
      for (let i = 0; i < 6; i++) {
        spawnExplosion(target.x + (Math.random() - 0.5) * 76, target.y + (Math.random() - 0.5) * 56, 32, 1.5);
      }
      bossActive = null;
      ui.bossBar.classList.add('hidden');
      announce('★ 天穹巨鲸已击坠 · 空域制空权确立 ★', 3.4);
    } else if (scale > 1.2) {
      hitStop = 0.025;
    }

    kills++;
    combo = Math.min(8.0, Math.round((combo + (isBoss ? 2.0 : 0.35)) * 100) / 100);
    maxCombo = Math.max(maxCombo, combo);
    comboTimer = 5.0;

    const pts = Math.round((target.scoreVal || 150) * combo);
    score += pts;
    addFloatText(target.x, target.y - (target.alt || 12) - 10, `+${pts}`, isBoss ? '#ffdf6b' : '#fff2c4');

    const shardCount = isBoss ? 14 : isTank || target.type === 'corvette' || target.type === 'valkyrie' ? 4 : 2;
    for (let i = 0; i < shardCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 55;
      pickups.push({
        kind: 'xp',
        x: target.x,
        y: target.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        val: Math.round((target.xpVal || 22) / shardCount) + 6,
        life: 16,
      });
    }
    if (isBoss || Math.random() < 0.2) {
      pickups.push({
        kind: 'repair',
        x: target.x + (Math.random() - 0.5) * 16,
        y: target.y + (Math.random() - 0.5) * 16,
        vx: 0,
        vy: 0,
        val: 24,
        life: 18,
      });
    }

    if (kind === 'turret') {
      const idx = turrets.indexOf(target);
      if (idx >= 0) turrets.splice(idx, 1);
    } else if (kind === 'tank') {
      const idx = tanks.indexOf(target);
      if (idx >= 0) tanks.splice(idx, 1);
    } else {
      const idx = enemies.indexOf(target);
      if (idx >= 0) enemies.splice(idx, 1);
    }
  }

  function damagePlayer(amount) {
    if (player.invuln > 0 || player.dashTimer > 0 || mode !== 'playing') return;
    player.hp = Math.max(0, player.hp - amount);
    player.hitFlash = 0.14;
    player.invuln = 0.25;
    shakeMag = Math.max(shakeMag, 5.5);
    sound.playExplosion(0.55);
    spawnSpark(player.x, player.y, player.alt, '#ff6d42', 10);

    if (player.hp <= 0) {
      spawnExplosion(player.x, player.y, player.alt, 2.2);
      flashOverlay = 0.5;
      mode = 'gameover';
      ui.finalScore.textContent = score.toLocaleString();
      ui.finalWave.textContent = `WAVE ${wave}`;
      ui.finalKills.textContent = String(kills);
      ui.finalCombo.textContent = `×${maxCombo.toFixed(1)}`;
      ui.gameoverOverlay.classList.remove('hidden');
    }
  }

  function grantXp(amount) {
    xp += amount;
    if (xp >= xpNeeded && mode === 'playing') {
      xp -= xpNeeded;
      level++;
      xpNeeded = Math.round(xpNeeded * 1.32 + 40);
      openUpgradeModal();
    }
  }

  function openUpgradeModal() {
    const pool = UPGRADES.filter((u) => (player.upgrades[u.id] || 0) < u.max);
    if (pool.length === 0) {
      player.hp = Math.min(player.maxHp, player.hp + 40);
      addFloatText(player.x, player.y - 30, 'FULL OVERDRIVE +40 HP', '#75f0a2');
      return;
    }

    const choices = [];
    const copy = pool.slice();
    while (choices.length < 3 && copy.length > 0) {
      const idx = Math.floor(Math.random() * copy.length);
      choices.push(copy.splice(idx, 1)[0]);
    }

    sound.playLevelUp();
    mode = 'upgrade';
    ui.upgradeChoices.innerHTML = '';

    choices.forEach((opt) => {
      const curLvl = player.upgrades[opt.id] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upgrade-option';
      btn.innerHTML = `
        <span class="upgrade-tag">${opt.tag}</span>
        <span class="upgrade-name">${opt.name}</span>
        <span class="upgrade-desc">${opt.desc}</span>
        <span class="upgrade-level">LV.${curLvl} → LV.${curLvl + 1}</span>
      `;
      btn.addEventListener('click', () => applyUpgrade(opt.id));
      ui.upgradeChoices.appendChild(btn);
    });

    ui.upgradeOverlay.classList.remove('hidden');
  }

  function applyUpgrade(id) {
    player.upgrades[id] = (player.upgrades[id] || 0) + 1;
    if (id === 'armor') {
      player.maxHp += 35;
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.55));
    } else if (id === 'wingman') {
      syncWingmanCount();
    }
    ui.upgradeOverlay.classList.add('hidden');
    mode = 'playing';
    announce(`武装模块装载完成 // ${UPGRADES.find((u) => u.id === id).name}`, 2.1);
  }

  /* ------------------------------------------------------------------------
     MAIN UPDATE LOOP
     ------------------------------------------------------------------------ */
  function update(dt) {
    time += dt;

    if (hitStop > 0) {
      hitStop -= dt;
      return;
    }

    if (announceTimer > 0) {
      announceTimer -= dt;
      if (announceTimer <= 0) ui.announcement.classList.add('hidden');
    }

    if (flashOverlay > 0) flashOverlay = Math.max(0, flashOverlay - dt * 1.8);
    if (shakeMag > 0) shakeMag = Math.max(0, shakeMag - dt * 22);

    // Title showcase: Galefalcon-X hovers right over lush sakura meadow beside the river,
    // immediately demonstrating twin counter-rotating wind eyes + spinning rotors + windsock!
    if (mode === 'title') {
      player.x = world.helipad.x + 115;
      player.y = world.helipad.y - 18;
      player.angle = -Math.PI * 0.16;
      player.rpm = 0.88;
      player.rotorAngle += dt * 26;
      player.alt = 8 + Math.sin(time * 2.4) * 1.5;
      player.hoverMode = true;
      const vortices = getPlayerRotorVortices();
      world.update(dt, time, vortices, spawnPetal);
      spawnRotorSurfaceEffects(vortices);

      cam.x = clamp(player.x - viewW * 0.5 + Math.sin(time * 0.25) * 18, 0, WORLD_W - viewW);
      cam.y = clamp(player.y - viewH * 0.28 + Math.cos(time * 0.22) * 8, 0, WORLD_H - viewH);
      updateParticles(dt);
      sound.updateFlightAudio(0, 0, false, false, true);
      return;
    }

    // Takeoff sequence from the Magnetic Helipad
    if (mode === 'takeoff') {
      takeoffTimer += dt;
      const p = clamp(takeoffTimer / 1.35, 0, 1);
      player.rpm = 0.5 + p * 0.65;
      player.rotorAngle += dt * (18 + p * 26);
      player.alt = p < 0.38 ? 4 : 4 + ((p - 0.38) / 0.62) * 24;
      player.tilt = 0;
      const vortices = getPlayerRotorVortices();
      world.update(dt, time, vortices, spawnPetal);
      spawnRotorSurfaceEffects(vortices);

      cam.x += (clamp(player.x - viewW * 0.5, 0, WORLD_W - viewW) - cam.x) * Math.min(1, dt * 5);
      cam.y += (clamp(player.y - viewH * 0.5, 0, WORLD_H - viewH) - cam.y) * Math.min(1, dt * 5);
      updateParticles(dt);
      sound.updateFlightAudio(player.rpm, 0.2, true, false, false);

      if (takeoffTimer >= 1.35) {
        mode = prevModeBeforePause;
        if (mode === 'playing') {
          startWave(1);
        } else {
          // Spawn a couple scenic patrolling tanks in Free Flight too so Snow Valley feels alive!
          spawnGroundTank(0, 1);
          spawnGroundTank(1, 1);
          announce('自由巡航模式 · 掠过晶樱草海、碧溪水面或北方雪原坦克编队', 3.6);
        }
      }
      return;
    }

    if (mode === 'paused' || mode === 'upgrade' || mode === 'gameover') {
      sound.updateFlightAudio(0, 0, false, false, true);
      return;
    }

    updatePlayer(dt);
    const vortices = getPlayerRotorVortices();
    world.update(dt, time, vortices, spawnPetal);
    spawnRotorSurfaceEffects(vortices);

    updateTanks(dt);
    updateWrecks(dt);
    if (mode === 'playing') {
      updateWaveDirector(dt);
      updateLockOnTargets();
      updateEnemies(dt);
      updateTurrets(dt);
      updateWingmen(dt);
    }

    updateBullets(dt);
    updateMissiles(dt);
    updatePickups(dt);
    updateParticles(dt);

    const lookX = (mouse.sx - viewW * 0.5) * 0.14;
    const lookY = (mouse.sy - viewH * 0.5) * 0.14;
    const targetCamX = clamp(player.x + lookX - viewW * 0.5, 0, WORLD_W - viewW);
    const targetCamY = clamp(player.y + lookY - viewH * 0.5, 0, WORLD_H - viewH);
    cam.x += (targetCamX - cam.x) * Math.min(1, dt * 6.5);
    cam.y += (targetCamY - cam.y) * Math.min(1, dt * 6.5);
    mouse.wx = cam.x + mouse.sx;
    mouse.wy = cam.y + mouse.sy;

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }

    const speedRatio = clamp(Math.hypot(player.vx, player.vy) / 260, 0, 1);
    sound.updateFlightAudio(player.rpm, speedRatio, player.hoverMode, player.dashTimer > 0, false);
    updateHudDom();
  }

  function updatePlayer(dt) {
    let ix = 0;
    let iy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
    const mag = Math.hypot(ix, iy);
    if (mag > 0) {
      ix /= mag;
      iy /= mag;
    }

    const maxSpeed = player.hoverMode ? 132 : 228;
    const accel = player.hoverMode ? 520 : 680;

    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      if (Math.random() < 0.75) {
        particles.push({
          kind: 'spark',
          x: player.x - Math.cos(player.angle) * 16,
          y: player.y - Math.sin(player.angle) * 16,
          alt: player.alt + 4,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          vz: 0,
          size: 3,
          color: '#75f2ff',
          life: 0.22,
          maxLife: 0.22,
          drag: 0.92,
        });
      }
    } else {
      player.vx += ix * accel * dt;
      player.vy += iy * accel * dt;
      const damp = Math.pow(0.06, dt);
      player.vx *= damp;
      player.vy *= damp;
      const spd = Math.hypot(player.vx, player.vy);
      if (spd > maxSpeed) {
        player.vx = (player.vx / spd) * maxSpeed;
        player.vy = (player.vy / spd) * maxSpeed;
      }
    }

    player.x = clamp(player.x + player.vx * dt, 48, WORLD_W - 48);
    player.y = clamp(player.y + player.vy * dt, 48, WORLD_H - 48);

    player.aimAngle = Math.atan2(mouse.wy - player.y, mouse.wx - player.x);
    const prevAng = player.angle;
    player.angle = lerpAngle(player.angle, player.aimAngle, Math.min(1, dt * 11));
    const turnRate = angleDiff(prevAng, player.angle) / Math.max(0.008, dt);

    const cos = Math.cos(player.angle);
    const sin = Math.sin(player.angle);
    const fwdSpd = player.vx * cos + player.vy * sin;
    const latSpd = -player.vx * sin + player.vy * cos;
    const targetRoll = clamp(latSpd / 75 + turnRate * 0.45, -2.8, 2.8);
    const targetPitch = clamp(fwdSpd / 110, -2.0, 2.2);
    player.roll += (targetRoll - player.roll) * Math.min(1, dt * 10);
    player.pitch += (targetPitch - player.pitch) * Math.min(1, dt * 10);

    const spd = Math.hypot(player.vx, player.vy);
    const targetTilt = player.dashTimer > 0
      ? 1.0
      : player.hoverMode
      ? clamp(spd / 260, 0, 0.2)
      : clamp((spd - 35) / 160, 0.14, 0.96);
    player.tilt += (targetTilt - player.tilt) * Math.min(1, dt * 6.5);

    const targetAlt = player.hoverMode ? 11 : 28;
    player.alt += (targetAlt - player.alt) * Math.min(1, dt * 5.5);

    player.rpm = 1.0;
    player.rotorAngle += dt * (player.hoverMode ? 36 : 42);

    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (player.invuln > 0) player.invuln -= dt;
    if (player.hitFlash > 0) player.hitFlash -= dt;
    if (player.fireCd > 0) player.fireCd -= dt;
    if (player.flakCd > 0) player.flakCd -= dt;
    if (player.missileCd > 0) player.missileCd = Math.max(0, player.missileCd - dt);
    player.boost = Math.min(player.maxBoost, player.boost + (24 + player.upgrades.armor * 5) * dt);

    if (player.hoverMode && world.getTerrainAt(player.x, player.y) === T_PAD && player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + 9 * dt);
    }

    if ((player.upgrades.vortex > 0 && (player.hoverMode || player.dashTimer > 0)) || player.dashTimer > 0) {
      const defR = 56 + player.upgrades.vortex * 18;
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const eb = enemyBullets[i];
        if (Math.hypot(eb.x - player.x, eb.y - player.y) < defR) {
          spawnSpark(eb.x, eb.y, eb.alt, '#82f5ff', 3);
          enemyBullets.splice(i, 1);
        }
      }
      if (player.upgrades.vortex > 0) {
        player.vortexPulseTimer -= dt;
        if (player.vortexPulseTimer <= 0) {
          player.vortexPulseTimer = 0.25;
          for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            if (Math.hypot(e.x - player.x, e.y - player.y) < defR + e.radius) {
              damageTarget(e, 10 + player.upgrades.vortex * 6, 'enemy', true);
            }
          }
        }
      }
    }

    if (mouse.left && player.fireCd <= 0) firePlayerPrimary();
    if (mouse.right && player.missileCd <= 0) fireSwarmMissiles();
  }

  function triggerDash() {
    if (player.dashCooldown > 0 || player.boost < 32) return;
    player.boost -= 32;
    player.dashTimer = 0.26;
    player.dashCooldown = 0.55;
    let dx = 0;
    let dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    const ang = dx !== 0 || dy !== 0 ? Math.atan2(dy, dx) : player.aimAngle;
    player.vx = Math.cos(ang) * 440;
    player.vy = Math.sin(ang) * 440;
    sound.playDash();
    world.addShockwave(player.x, player.y, 95, 1.35);
    particles.push({
      kind: 'ring',
      x: player.x,
      y: player.y,
      alt: player.alt,
      r: 8,
      maxR: 40,
      life: 0.26,
      maxLife: 0.26,
      color: '#7ef3ff',
    });
  }

  function updateWaveDirector(dt) {
    if (waveSpawnQueue.length > 0) {
      waveSpawnTimer -= dt;
      if (waveSpawnTimer <= 0 && enemies.length < 14) {
        spawnEnemy(waveSpawnQueue.shift());
        waveSpawnTimer = Math.max(0.55, 1.45 - wave * 0.08);
      }
    } else if (enemies.length === 0) {
      waveClearDelay += dt;
      if (waveClearDelay >= 2.2) {
        waveClearDelay = 0;
        score += wave * 350;
        addFloatText(player.x, player.y - 40, `WAVE CLEAR +${wave * 350}`, '#75f0a2');
        startWave(wave + 1);
      }
    }
  }

  function updateTanks(dt) {
    for (let i = tanks.length - 1; i >= 0; i--) {
      const tk = tanks[i];
      if (tk.hitFlash > 0) tk.hitFlash -= dt;

      const wp = tk.route[tk.wpIdx];
      const dx = wp.x - tk.x;
      const dy = wp.y - tk.y;
      const d = Math.hypot(dx, dy);
      if (d < 18) {
        tk.wpIdx = (tk.wpIdx + 1) % tk.route.length;
      } else {
        const targetAng = Math.atan2(dy, dx);
        tk.angle = lerpAngle(tk.angle, targetAng, Math.min(1, dt * 2.8));
        tk.x += Math.cos(tk.angle) * tk.speed * dt;
        tk.y += Math.sin(tk.angle) * tk.speed * dt;
      }

      // Stamp persistent twin dark tread tracks into snow & grass!
      tk.trackTimer -= dt;
      if (tk.trackTimer <= 0) {
        tk.trackTimer = 0.09;
        world.stampTreadTrack(tk.x, tk.y, tk.angle);
      }

      const aim = Math.atan2(player.y - tk.y, player.x - tk.x);
      tk.turretAngle = lerpAngle(tk.turretAngle, aim, Math.min(1, dt * 3.4));

      if (mode === 'playing') {
        const distP = Math.hypot(player.x - tk.x, player.y - tk.y);
        tk.fireCd -= dt;
        if (tk.fireCd <= 0 && distP < 420) {
          tk.fireCd = 2.1 + Math.random() * 0.8;
          enemyBullets.push({
            x: tk.x + Math.cos(tk.turretAngle) * 20,
            y: tk.y + Math.sin(tk.turretAngle) * 20,
            vx: Math.cos(tk.turretAngle) * 225,
            vy: Math.sin(tk.turretAngle) * 225,
            alt: 14,
            dmg: 14,
            life: 2.3,
            radius: 4.5,
            color: '#6ef2ff',
          });
        }
      }
    }
  }

  function updateWrecks(dt) {
    for (let i = wrecks.length - 1; i >= 0; i--) {
      const w = wrecks[i];
      w.life -= dt;
      w.smokeTimer -= dt;
      if (w.smokeTimer <= 0) {
        w.smokeTimer = 0.14;
        particles.push({
          kind: 'smokePuff',
          x: w.x + (Math.random() - 0.5) * 8,
          y: w.y + (Math.random() - 0.5) * 8,
          alt: 8,
          vx: 14 + (Math.random() - 0.5) * 8,
          vy: -12 + (Math.random() - 0.5) * 8,
          vz: 18,
          size: 5 + Math.random() * 4,
          color: Math.random() < 0.25 ? '#ff7d29' : '#4a505e',
          life: 1.1,
          maxLife: 1.1,
          drag: 0.96,
        });
      }
      if (w.life <= 0) wrecks.splice(i, 1);
    }
  }

  function updateEnemies(dt) {
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hitFlash > 0) e.hitFlash -= dt;

      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const toPlayer = Math.atan2(dy, dx);

      if (e.type === 'boss') {
        e.fanAngle += dt * 16;
        const approach = clamp((dist - 210) / 140, -0.5, 1);
        const orbitA = toPlayer + Math.PI * 0.44;
        const tvx = (Math.cos(toPlayer) * approach + Math.cos(orbitA) * 0.85) * e.speed;
        const tvy = (Math.sin(toPlayer) * approach + Math.sin(orbitA) * 0.85) * e.speed;
        e.vx += (tvx - e.vx) * Math.min(1, dt * 1.8);
        e.vy += (tvy - e.vy) * Math.min(1, dt * 1.8);
        e.x = clamp(e.x + e.vx * dt, 180, WORLD_W - 180);
        e.y = clamp(e.y + e.vy * dt, 180, WORLD_H - 180);
        e.angle = lerpAngle(e.angle, toPlayer, Math.min(1, dt * 0.9));

        e.fireCd -= dt;
        if (e.fireCd <= 0) {
          e.fireCd = 1.05;
          for (const side of [-22, 22]) {
            const px = -Math.sin(e.angle) * side;
            const py = Math.cos(e.angle) * side;
            for (let k = -1; k <= 1; k++) {
              const ba = toPlayer + k * 0.14;
              enemyBullets.push({
                x: e.x + px,
                y: e.y + py,
                vx: Math.cos(ba) * 195,
                vy: Math.sin(ba) * 195,
                alt: e.alt,
                dmg: 14,
                life: 2.6,
                radius: 4.5,
                color: '#ff6942',
              });
            }
          }
        }
        e.ringCd -= dt;
        if (e.ringCd <= 0) {
          e.ringCd = 4.2;
          for (let p = 0; p < 14; p++) {
            const ba = (p * Math.PI * 2) / 14 + time;
            enemyBullets.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(ba) * 135,
              vy: Math.sin(ba) * 135,
              alt: e.alt,
              dmg: 12,
              life: 3.4,
              radius: 4.5,
              color: '#ffbe47',
            });
          }
        }
        continue;
      }

      const desired = e.type === 'corvette' ? 175 : e.type === 'valkyrie' ? 145 : 120;
      const radial = clamp((dist - desired) / 110, -0.7, 1.0);
      const tangA = toPlayer + e.strafeDir * Math.PI * 0.5;
      const tx = (Math.cos(toPlayer) * radial + Math.cos(tangA) * 0.9) * e.speed;
      const ty = (Math.sin(toPlayer) * radial + Math.sin(tangA) * 0.9) * e.speed;
      e.vx += (tx - e.vx) * Math.min(1, dt * 3.5);
      e.vy += (ty - e.vy) * Math.min(1, dt * 3.5);
      e.x = clamp(e.x + e.vx * dt, 70, WORLD_W - 70);
      e.y = clamp(e.y + e.vy * dt, 70, WORLD_H - 70);

      const prevA = e.angle;
      const targetA = e.type === 'corvette' ? toPlayer : Math.atan2(e.vy, e.vx);
      e.angle = lerpAngle(e.angle, targetA, Math.min(1, dt * 5.2));
      e.roll = clamp(angleDiff(prevA, e.angle) * 14, -2.4, 2.4);
      if (e.type === 'valkyrie') e.rotorAngle += dt * 34;

      e.fireCd -= dt;
      if (e.fireCd <= 0 && dist < 390) {
        if (e.type === 'dart') {
          e.fireCd = 1.55 + Math.random() * 0.6;
          enemyBullets.push({
            x: e.x + Math.cos(toPlayer) * 10,
            y: e.y + Math.sin(toPlayer) * 10,
            vx: Math.cos(toPlayer) * 195,
            vy: Math.sin(toPlayer) * 195,
            alt: e.alt,
            dmg: 9,
            life: 2.2,
            radius: 3.5,
            color: '#ff7048',
          });
        } else if (e.type === 'corvette') {
          e.fireCd = 1.75;
          for (const spread of [-0.16, 0, 0.16]) {
            const ba = toPlayer + spread;
            enemyBullets.push({
              x: e.x + Math.cos(ba) * 14,
              y: e.y + Math.sin(ba) * 14,
              vx: Math.cos(ba) * 168,
              vy: Math.sin(ba) * 168,
              alt: e.alt,
              dmg: 12,
              life: 2.5,
              radius: 4,
              color: '#ffaa44',
            });
          }
        } else if (e.type === 'valkyrie') {
          e.fireCd = 1.25;
          for (const side of [-10, 10]) {
            const px = -Math.sin(e.angle) * side;
            const py = Math.cos(e.angle) * side;
            enemyBullets.push({
              x: e.x + px,
              y: e.y + py,
              vx: Math.cos(toPlayer) * 235,
              vy: Math.sin(toPlayer) * 235,
              alt: e.alt,
              dmg: 11,
              life: 2.2,
              radius: 3.8,
              color: '#ff5138',
            });
          }
        }
      }
    }
  }

  function updateTurrets(dt) {
    for (let i = turrets.length - 1; i >= 0; i--) {
      const t = turrets[i];
      if (t.hitFlash > 0) t.hitFlash -= dt;
      const dist = Math.hypot(player.x - t.x, player.y - t.y);
      const aim = Math.atan2(player.y - t.y, player.x - t.x);
      t.angle = lerpAngle(t.angle, aim, Math.min(1, dt * 3.0));
      t.fireCd -= dt;
      if (t.fireCd <= 0 && dist < 430) {
        t.fireCd = 2.0 + Math.random() * 0.7;
        for (const off of [-0.08, 0.08]) {
          const ba = t.angle + off;
          enemyBullets.push({
            x: t.x + Math.cos(t.angle) * 16,
            y: t.y + Math.sin(t.angle) * 16,
            vx: Math.cos(ba) * 182,
            vy: Math.sin(ba) * 182,
            alt: 18,
            dmg: 13,
            life: 2.5,
            radius: 4.5,
            color: '#ffd052',
          });
        }
      }
    }
  }

  function updateWingmen(dt) {
    for (let i = 0; i < wingmen.length; i++) {
      const w = wingmen[i];
      w.orbitAngle += dt * 1.9;
      const tx = player.x + Math.cos(w.orbitAngle) * 48;
      const ty = player.y + Math.sin(w.orbitAngle) * 48;
      w.x += (tx - w.x) * Math.min(1, dt * 8);
      w.y += (ty - w.y) * Math.min(1, dt * 8);

      let nearest = null;
      let bestD = 320;
      for (let j = 0; j < enemies.length; j++) {
        const d = Math.hypot(enemies[j].x - w.x, enemies[j].y - w.y);
        if (d < bestD) {
          bestD = d;
          nearest = enemies[j];
        }
      }
      if (!nearest) {
        for (let j = 0; j < tanks.length; j++) {
          const d = Math.hypot(tanks[j].x - w.x, tanks[j].y - w.y);
          if (d < bestD) {
            bestD = d;
            nearest = tanks[j];
          }
        }
      }
      if (nearest) {
        w.angle = lerpAngle(w.angle, Math.atan2(nearest.y - w.y, nearest.x - w.x), Math.min(1, dt * 12));
        w.fireCd -= dt;
        if (w.fireCd <= 0) {
          w.fireCd = 0.42;
          bullets.push({
            kind: 'tracer',
            x: w.x + Math.cos(w.angle) * 8,
            y: w.y + Math.sin(w.angle) * 8,
            vx: Math.cos(w.angle) * 420,
            vy: Math.sin(w.angle) * 420,
            alt: player.alt + 3,
            dmg: 11,
            life: 0.85,
            radius: 3,
            color: '#73f2ff',
          });
        }
      } else {
        w.angle = lerpAngle(w.angle, player.angle, Math.min(1, dt * 6));
      }
    }
  }

  function updateBullets(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < 0 || b.y < 0 || b.x > WORLD_W || b.y > WORLD_H) {
        bullets.splice(i, 1);
        continue;
      }

      let hit = false;
      const hitAng = Math.atan2(b.vy, b.vx);

      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.radius + b.radius) {
          if (b.kind === 'flak') explodeFlak(b.x, b.y, b.alt, b.splash, b.dmg);
          else {
            damageTarget(e, b.dmg, 'enemy', false, hitAng);
            spawnSpark(b.x, b.y, b.alt, b.color, 4);
          }
          hit = true;
          break;
        }
      }

      if (!hit) {
        for (let j = tanks.length - 1; j >= 0; j--) {
          const tk = tanks[j];
          if (Math.hypot(tk.x - b.x, tk.y - b.y) < tk.radius + b.radius) {
            if (b.kind === 'flak') explodeFlak(b.x, b.y, 10, b.splash, b.dmg);
            else {
              damageTarget(tk, b.dmg, 'tank', false, hitAng);
              spawnSpark(b.x, b.y, 10, b.color, 4);
            }
            hit = true;
            break;
          }
        }
      }

      if (!hit) {
        for (let j = turrets.length - 1; j >= 0; j--) {
          const t = turrets[j];
          if (Math.hypot(t.x - b.x, t.y - b.y) < t.radius + b.radius) {
            if (b.kind === 'flak') explodeFlak(b.x, b.y, 14, b.splash, b.dmg);
            else {
              damageTarget(t, b.dmg, 'turret', false, hitAng);
              spawnSpark(b.x, b.y, 14, b.color, 4);
            }
            hit = true;
            break;
          }
        }
      }

      if (!hit) {
        for (let j = 0; j < world.props.length; j++) {
          const p = world.props[j];
          if (!p.destructible || !p.alive) continue;
          if (Math.hypot(p.x - b.x, p.y - b.y) < p.radius + b.radius) {
            p.hp -= b.dmg;
            spawnSpark(b.x, b.y, 10, '#ffae42', 4);
            if (p.hp <= 0) {
              p.alive = false;
              explodeFlak(p.x, p.y, 10, 105, 85);
              score += 180;
              addFloatText(p.x, p.y - 24, 'FUEL DETONATION +180', '#ff9b42');
            }
            hit = true;
            break;
          }
        }
      }

      if (hit) bullets.splice(i, 1);
    }

    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;
      eb.life -= dt;
      if (eb.life <= 0) {
        enemyBullets.splice(i, 1);
        continue;
      }
      if (Math.hypot(eb.x - player.x, eb.y - player.y) < 13 + eb.radius) {
        damagePlayer(eb.dmg);
        enemyBullets.splice(i, 1);
      }
    }

    for (let i = railBeams.length - 1; i >= 0; i--) {
      railBeams[i].life -= dt;
      if (railBeams[i].life <= 0) railBeams.splice(i, 1);
    }
  }

  function explodeFlak(x, y, alt, radius, dmg) {
    spawnExplosion(x, y, alt, 1.15, true);
    for (let j = enemies.length - 1; j >= 0; j--) {
      if (Math.hypot(enemies[j].x - x, enemies[j].y - y) < radius + enemies[j].radius) {
        damageTarget(enemies[j], dmg, 'enemy', true);
      }
    }
    for (let j = tanks.length - 1; j >= 0; j--) {
      if (Math.hypot(tanks[j].x - x, tanks[j].y - y) < radius + tanks[j].radius) {
        damageTarget(tanks[j], dmg, 'tank', true);
      }
    }
    for (let j = turrets.length - 1; j >= 0; j--) {
      if (Math.hypot(turrets[j].x - x, turrets[j].y - y) < radius + turrets[j].radius) {
        damageTarget(turrets[j], dmg, 'turret', true);
      }
    }
  }

  function updateMissiles(dt) {
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i];
      m.life -= dt;
      if (m.life <= 0) {
        explodeFlak(m.x, m.y, m.alt, m.splash * 0.7, m.dmg * 0.7);
        missiles.splice(i, 1);
        continue;
      }

      if (!m.target || m.target.hp <= 0) {
        let best = null;
        let bestD = 380;
        for (let j = 0; j < enemies.length; j++) {
          const d = Math.hypot(enemies[j].x - m.x, enemies[j].y - m.y);
          if (d < bestD) {
            bestD = d;
            best = enemies[j];
          }
        }
        if (!best) {
          for (let j = 0; j < tanks.length; j++) {
            const d = Math.hypot(tanks[j].x - m.x, tanks[j].y - m.y);
            if (d < bestD) {
              bestD = d;
              best = tanks[j];
            }
          }
        }
        m.target = best;
      }

      if (m.target) {
        const desired = Math.atan2(m.target.y - m.y, m.target.x - m.x);
        m.angle = lerpAngle(m.angle, desired, Math.min(1, dt * 6.8));
      }
      m.vx = Math.cos(m.angle) * m.speed;
      m.vy = Math.sin(m.angle) * m.speed;
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      m.trailTimer -= dt;
      if (m.trailTimer <= 0) {
        m.trailTimer = 0.025;
        particles.push({
          kind: 'spark',
          x: m.x - Math.cos(m.angle) * 5,
          y: m.y - Math.sin(m.angle) * 5,
          alt: m.alt,
          vx: (Math.random() - 0.5) * 14,
          vy: (Math.random() - 0.5) * 14,
          vz: 0,
          size: 2.5,
          color: '#ede6d5',
          life: 0.34,
          maxLife: 0.34,
          drag: 0.9,
        });
      }

      let hit = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        if (Math.hypot(enemies[j].x - m.x, enemies[j].y - m.y) < enemies[j].radius + 7) {
          explodeFlak(m.x, m.y, m.alt, m.splash, m.dmg);
          hit = true;
          break;
        }
      }
      if (!hit) {
        for (let j = tanks.length - 1; j >= 0; j--) {
          if (Math.hypot(tanks[j].x - m.x, tanks[j].y - m.y) < tanks[j].radius + 7) {
            explodeFlak(m.x, m.y, 10, m.splash, m.dmg);
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (let j = turrets.length - 1; j >= 0; j--) {
          if (Math.hypot(turrets[j].x - m.x, turrets[j].y - m.y) < turrets[j].radius + 7) {
            explodeFlak(m.x, m.y, 14, m.splash, m.dmg);
            hit = true;
            break;
          }
        }
      }
      if (hit) missiles.splice(i, 1);
    }
  }

  function updatePickups(dt) {
    const magnetR = player.hoverMode ? 175 : 105;
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.life -= dt;
      if (p.life <= 0) {
        pickups.splice(i, 1);
        continue;
      }
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < magnetR && d > 1) {
        const pull = 280 + (1 - d / magnetR) * 260;
        p.vx += (dx / d) * pull * dt * 4;
        p.vy += (dy / d) * pull * dt * 4;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (d < 22) {
        sound.playPickup();
        if (p.kind === 'repair') {
          player.hp = Math.min(player.maxHp, player.hp + p.val);
          addFloatText(player.x, player.y - 34, `+${p.val} ARMOR`, '#75f09c');
        } else {
          grantXp(p.val);
          score += 25;
        }
        pickups.splice(i, 1);
      }
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'ring') {
        const t = 1 - p.life / p.maxLife;
        p.r = 4 + (p.maxR - 4) * t;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alt = Math.max(0, (p.alt || 0) + (p.vz || 0) * dt);
        p.vx *= Math.pow(p.drag || 0.92, dt * 60);
        p.vy *= Math.pow(p.drag || 0.92, dt * 60);
      }
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }
  }

  /* ------------------------------------------------------------------------
     RENDERING PIPELINE
     ------------------------------------------------------------------------ */
  function render() {
    const shakeX = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const shakeY = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const cx = cam.x + shakeX;
    const cy = cam.y + shakeY;

    ctx.imageSmoothingEnabled = false;

    // 1. Deep Sunlit Cloud Abyss
    world.renderAbyssBackdrop(ctx, cx, cy, viewW, viewH, time);

    const reflectList = [
      { x: player.x, y: player.y, alt: player.alt, angle: player.angle, stack: sprites.galefalcon },
    ];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const st =
        e.type === 'boss'
          ? sprites.leviathanBoss
          : e.type === 'corvette'
          ? sprites.shieldCorvette
          : e.type === 'valkyrie'
          ? sprites.valkyrieAce
          : sprites.dartDrone;
      reflectList.push({ x: e.x, y: e.y, alt: e.alt, angle: e.angle, stack: st });
    }

    // 2. Terrain, Concentric Twin-Rotor Water Ripples, Lake Reflections & Waterfalls
    world.renderTerrain(ctx, cx, cy, viewW, viewH, time, reflectList);

    // 3. 52,000+ Vortex-Shaded Grass Blades (Dark Emerald Basin + Lime-Gold Crest!)
    const vortices = getPlayerRotorVortices();
    world.updateAndRenderGrass(ctx, cx, cy, viewW, viewH, lastDt, time, vortices);

    // 4. Cast Ground Shadows
    const visibleProps = world.getVisibleProps(cx, cy, viewW, viewH);
    for (let i = 0; i < visibleProps.length; i++) {
      world.renderPropShadow(ctx, visibleProps[i], cx, cy);
    }
    for (let i = 0; i < turrets.length; i++) {
      sprites.drawStackShadow(ctx, sprites.turretBase, turrets[i].x - cx, turrets[i].y - cy, { alt: 4, alpha: 0.3 });
    }
    for (let i = 0; i < tanks.length; i++) {
      sprites.drawStackShadow(ctx, sprites.railTankHull, tanks[i].x - cx, tanks[i].y - cy, { angle: tanks[i].angle, alt: 3, alpha: 0.34 });
    }
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const st =
        e.type === 'boss'
          ? sprites.leviathanBoss
          : e.type === 'corvette'
          ? sprites.shieldCorvette
          : e.type === 'valkyrie'
          ? sprites.valkyrieAce
          : sprites.dartDrone;
      const overAbyss = world.getTerrainAt(e.x, e.y) === 0;
      sprites.drawStackShadow(ctx, st, e.x - cx, e.y - cy, {
        angle: e.angle,
        alt: overAbyss ? e.alt + 52 : e.alt,
        alpha: overAbyss ? 0.14 : 0.32,
      });
    }
    const playerOverAbyss = world.getTerrainAt(player.x, player.y) === 0;
    sprites.drawStackShadow(ctx, sprites.galefalcon, player.x - cx, player.y - cy, {
      angle: player.angle,
      alt: playerOverAbyss ? player.alt + 54 : player.alt,
      alpha: playerOverAbyss ? 0.14 : 0.38,
    });

    // 5. Shimmering Pickups
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      const sx = Math.round(p.x - cx);
      const sy = Math.round(p.y - cy - 6 - Math.sin(time * 6 + i) * 2);
      if (p.kind === 'repair') {
        ctx.fillStyle = '#142b20';
        ctx.fillRect(sx - 4, sy - 4, 8, 8);
        ctx.fillStyle = '#6cf096';
        ctx.fillRect(sx - 3, sy - 1, 6, 2);
        ctx.fillRect(sx - 1, sy - 3, 2, 6);
      } else {
        ctx.fillStyle = '#132436';
        ctx.fillRect(sx - 3, sy - 4, 6, 8);
        ctx.fillStyle = '#5ee8f5';
        ctx.fillRect(sx - 2, sy - 3, 4, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 1, sy - 2, 2, 2);
      }
    }

    // 6. Depth-Sorted Grounded Stacked Props, Armored Tanks, Wrecks & Turrets
    const groundItems = [];
    for (let i = 0; i < visibleProps.length; i++) {
      groundItems.push({ y: visibleProps[i].y, kind: 'prop', ref: visibleProps[i] });
    }
    for (let i = 0; i < turrets.length; i++) {
      groundItems.push({ y: turrets[i].y, kind: 'turret', ref: turrets[i] });
    }
    for (let i = 0; i < tanks.length; i++) {
      groundItems.push({ y: tanks[i].y, kind: 'tank', ref: tanks[i] });
    }
    for (let i = 0; i < wrecks.length; i++) {
      groundItems.push({ y: wrecks[i].y, kind: 'wreck', ref: wrecks[i] });
    }
    groundItems.sort((a, b) => a.y - b.y);

    for (let i = 0; i < groundItems.length; i++) {
      const item = groundItems[i];
      if (item.kind === 'prop') {
        world.renderPropBody(ctx, item.ref, cx, cy, time);
      } else if (item.kind === 'wreck') {
        const w = item.ref;
        sprites.drawStack(ctx, sprites.tankWreck, w.x - cx, w.y - cy, { angle: w.angle, sliceStep: 1.05 });
      } else if (item.kind === 'tank') {
        const tk = item.ref;
        const tx = tk.x - cx;
        const ty = tk.y - cy;
        sprites.drawStack(ctx, sprites.railTankHull, tx, ty, { angle: tk.angle, sliceStep: 1.1, flash: tk.hitFlash > 0 });
        sprites.drawStack(ctx, sprites.railTankTurret, tx, ty, {
          angle: tk.turretAngle,
          alt: 11,
          sliceStep: 1.0,
          flash: tk.hitFlash > 0,
        });
        if (tk.hp < tk.maxHp) drawMiniHpBar(ctx, tx, ty - 28, tk.hp / tk.maxHp, 24);
      } else {
        const t = item.ref;
        const tx = t.x - cx;
        const ty = t.y - cy;
        sprites.drawStack(ctx, sprites.turretBase, tx, ty, { sliceStep: 1.1, flash: t.hitFlash > 0 });
        sprites.drawStack(ctx, sprites.turretHead, tx, ty, {
          angle: t.angle,
          alt: 11,
          sliceStep: 1.0,
          flash: t.hitFlash > 0,
        });
        drawMiniHpBar(ctx, tx, ty - 28, t.hp / t.maxHp, 22);
      }
    }

    // Animated Airfield Windsocks!
    world.renderWindsocks(ctx, cx, cy, viewW, viewH, time);

    // 7. Airborne Entities
    const airList = [];
    airList.push({ sort: player.alt * 10 + player.y * 0.01, kind: 'player' });
    for (let i = 0; i < wingmen.length; i++) {
      airList.push({ sort: (player.alt + 3) * 10 + wingmen[i].y * 0.01, kind: 'wingman', ref: wingmen[i] });
    }
    for (let i = 0; i < enemies.length; i++) {
      airList.push({ sort: enemies[i].alt * 10 + enemies[i].y * 0.01, kind: 'enemy', ref: enemies[i] });
    }
    airList.sort((a, b) => a.sort - b.sort);

    for (let i = 0; i < airList.length; i++) {
      const item = airList[i];
      if (item.kind === 'player') {
        if (player.upgrades.vortex > 0 && (player.hoverMode || player.dashTimer > 0)) {
          const defR = 56 + player.upgrades.vortex * 18;
          ctx.save();
          ctx.strokeStyle = 'rgba(110, 240, 255, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.arc(Math.round(player.x - cx), Math.round(player.y - cy - player.alt), defR, time * 4, time * 4 + Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        sprites.drawTiltrotorCraft(ctx, sprites, player.x - cx, player.y - cy, {
          bodyStack: sprites.galefalcon,
          nacelleStack: sprites.nacelle,
          angle: player.angle,
          alt: player.alt,
          roll: player.roll,
          pitch: player.pitch,
          tilt: player.tilt,
          rotorAngle: player.rotorAngle,
          rpm: player.rpm,
          flash: player.hitFlash > 0,
          dashing: player.dashTimer > 0,
          hoverVortex: player.hoverMode,
        });
      } else if (item.kind === 'wingman') {
        const w = item.ref;
        sprites.drawStack(ctx, sprites.wingmanDrone, w.x - cx, w.y - cy, {
          angle: w.angle,
          alt: player.alt + 3 + Math.sin(time * 6 + w.orbitAngle) * 2,
          sliceStep: 1.0,
        });
      } else {
        renderEnemy(ctx, item.ref, cx, cy);
      }
    }

    // 8. Combat FX, Outlined Fireballs & Smoke Plumes
    renderCombatEffects(ctx, cx, cy);

    // 9. Atmospheric Snow, Sakura Petals & Ether Spores
    world.renderAtmosphericMotes(ctx, cx, cy, viewW, viewH);

    // 10. Lock-On Reticles & Crosshair
    if (mode === 'playing' || mode === 'freeflight') {
      renderReticleAndLocks(ctx, cx, cy);
    }

    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < floatTexts.length; i++) {
      const ft = floatTexts[i];
      ctx.globalAlpha = clamp(ft.life * 1.4, 0, 1);
      ctx.fillStyle = '#0d1524';
      ctx.fillText(ft.text, Math.round(ft.x - cx) + 1, Math.round(ft.y - cy) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x - cx), Math.round(ft.y - cy));
    }
    ctx.globalAlpha = 1;

    if (flashOverlay > 0) {
      ctx.fillStyle = `rgba(255, 240, 200, ${flashOverlay * 0.45})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    if (!ui.hudBottom.classList.contains('hidden')) {
      renderMinimap();
    }
  }

  function renderEnemy(ctx, e, cx, cy) {
    const sx = e.x - cx;
    const sy = e.y - cy;
    if (sx < -100 || sx > viewW + 100 || sy < -100 || sy > viewH + 100) return;

    if (e.type === 'valkyrie') {
      sprites.drawTiltrotorCraft(ctx, sprites, sx, sy, {
        bodyStack: sprites.valkyrieAce,
        nacelleStack: sprites.nacelle,
        angle: e.angle,
        alt: e.alt,
        roll: e.roll,
        pitch: 0.4,
        tilt: 0.55,
        rotorAngle: e.rotorAngle,
        rpm: 1,
        flash: e.hitFlash > 0,
        wingSpan: 17,
        rotorRadius: 12,
      });
    } else if (e.type === 'boss') {
      sprites.drawStack(ctx, sprites.leviathanBoss, sx, sy, {
        angle: e.angle,
        alt: e.alt,
        sliceStep: 1.35,
        flash: e.hitFlash > 0,
      });
      const cos = Math.cos(e.angle);
      const sin = Math.sin(e.angle);
      const perpX = -sin;
      const perpY = cos;
      for (const [fx, fy, dir] of [[-28, -33, -1], [-28, 33, 1], [24, -33, 1], [24, 33, -1]]) {
        const hx = sx + cos * fx + perpX * fy;
        const hy = sy + sin * fx + perpY * fy - e.alt - 22;
        ctx.save();
        ctx.translate(Math.round(hx), Math.round(hy));
        ctx.rotate(e.fanAngle * dir);
        ctx.fillStyle = 'rgba(105, 240, 250, 0.45)';
        ctx.fillRect(-10, -1, 20, 2);
        ctx.fillRect(-1, -10, 2, 20);
        ctx.restore();
      }
    } else {
      const stack = e.type === 'corvette' ? sprites.shieldCorvette : sprites.dartDrone;
      sprites.drawStack(ctx, stack, sx, sy, {
        angle: e.angle,
        alt: e.alt,
        roll: e.roll,
        sliceStep: 1.12,
        flash: e.hitFlash > 0,
      });
      if (e.hasShield) {
        ctx.save();
        ctx.translate(Math.round(sx), Math.round(sy - e.alt - 8));
        ctx.strokeStyle = 'rgba(96, 238, 252, 0.82)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 24, e.angle - 1.0, e.angle + 1.0);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (e.type !== 'boss' && e.hp < e.maxHp) {
      drawMiniHpBar(ctx, sx, sy - e.alt - 24, e.hp / e.maxHp, 20);
    }
  }

  function drawMiniHpBar(ctx, sx, sy, ratio, width) {
    const x = Math.round(sx - width * 0.5);
    const y = Math.round(sy);
    ctx.fillStyle = '#111826';
    ctx.fillRect(x - 1, y - 1, width + 2, 4);
    ctx.fillStyle = '#ef552d';
    ctx.fillRect(x, y, Math.max(1, Math.round(width * clamp(ratio, 0, 1))), 2);
  }

  function renderCombatEffects(ctx, cx, cy) {
    for (let i = 0; i < railBeams.length; i++) {
      const rb = railBeams[i];
      const a = rb.life / rb.maxLife;
      ctx.save();
      ctx.strokeStyle = `rgba(92, 242, 255, ${a * 0.85})`;
      ctx.lineWidth = 5 * a;
      ctx.beginPath();
      ctx.moveTo(rb.sx - cx, rb.sy - cy - rb.alt - 6);
      ctx.lineTo(rb.ex - cx, rb.ey - cy - rb.alt - 6);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 255, 255, ${a})`;
      ctx.lineWidth = 2 * a;
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      const bx = b.x - cx;
      const by = b.y - cy - b.alt - 6;
      if (b.kind === 'flak') {
        ctx.fillStyle = '#1a1216';
        ctx.fillRect(Math.round(bx - 4), Math.round(by - 4), 8, 8);
        ctx.fillStyle = '#ff6d3d';
        ctx.fillRect(Math.round(bx - 3), Math.round(by - 3), 6, 6);
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(Math.round(bx - 1), Math.round(by - 1), 2, 2);
      } else {
        const ang = Math.atan2(b.vy, b.vx);
        ctx.save();
        ctx.translate(Math.round(bx), Math.round(by));
        ctx.rotate(ang);
        ctx.fillStyle = b.color;
        ctx.fillRect(-5, -1, 9, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(1, -1, 3, 2);
        ctx.restore();
      }
    }

    for (let i = 0; i < missiles.length; i++) {
      const m = missiles[i];
      ctx.save();
      ctx.translate(Math.round(m.x - cx), Math.round(m.y - cy - m.alt - 6));
      ctx.rotate(m.angle);
      ctx.fillStyle = '#161e2c';
      ctx.fillRect(-5, -2, 10, 5);
      ctx.fillStyle = '#f2e8d0';
      ctx.fillRect(-4, -1, 7, 3);
      ctx.fillStyle = '#ef512b';
      ctx.fillRect(2, -1, 2, 3);
      ctx.fillStyle = '#ffcb47';
      ctx.fillRect(-7, -1, 3, 2);
      ctx.restore();
    }

    for (let i = 0; i < enemyBullets.length; i++) {
      const eb = enemyBullets[i];
      const bx = Math.round(eb.x - cx);
      const by = Math.round(eb.y - cy - eb.alt - 6);
      ctx.fillStyle = '#1b0f14';
      ctx.fillRect(bx - 3, by - 3, 6, 6);
      ctx.fillStyle = eb.color;
      ctx.fillRect(bx - 2, by - 2, 4, 4);
      ctx.fillStyle = '#fff8dc';
      ctx.fillRect(bx - 1, by - 1, 2, 2);
    }

    // Particles, Outlined Fireballs & Smoke Billows!
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const px = Math.round(p.x - cx);
      const py = Math.round(p.y - cy - (p.alt || 0));
      if (p.kind === 'ring') {
        const a = clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = a * 0.85;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'firePuff' || p.kind === 'smokePuff') {
        const ratio = clamp(p.life / p.maxLife, 0, 1);
        const s = Math.max(2, Math.round(p.size * (p.kind === 'smokePuff' ? 0.7 + (1 - ratio) * 0.6 : ratio + 0.35)));
        ctx.globalAlpha = p.kind === 'smokePuff' ? ratio * 0.78 : Math.min(1, ratio * 1.4);
        // Dark crisp pixel outline around fireball puffs (Reference #3!)
        ctx.fillStyle = '#1f161a';
        ctx.fillRect(px - (s >> 1) - 1, py - (s >> 1) - 1, s + 2, s + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(px - (s >> 1), py - (s >> 1), s, s);
      } else {
        const s = Math.max(1, Math.round(p.size));
        ctx.fillStyle = p.color;
        ctx.globalAlpha = clamp(p.life / (p.maxLife || 0.5), 0, 1);
        ctx.fillRect(px - (s >> 1), py - (s >> 1), s, s);
      }
    }
    ctx.globalAlpha = 1;
  }

  function renderReticleAndLocks(ctx, cx, cy) {
    for (let i = 0; i < lockedTargets.length; i++) {
      const t = lockedTargets[i].ref;
      const sx = Math.round(t.x - cx);
      const sy = Math.round(t.y - cy - (t.alt || 12) - 6);
      const r = t.radius + 7;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(time * 3.2);
      ctx.strokeStyle = '#ff6b42';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-r * 0.65, -r * 0.65, r * 1.3, r * 1.3);
      ctx.restore();
    }

    const mx = Math.round(mouse.sx);
    const my = Math.round(mouse.sy);
    ctx.strokeStyle = '#f5ebd6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mx, my, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e85a34';
    ctx.fillRect(mx - 1, my - 1, 2, 2);
    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(mx - 14, my, 4, 1);
    ctx.fillRect(mx + 11, my, 4, 1);
    ctx.fillRect(mx, my - 14, 1, 4);
    ctx.fillRect(mx, my + 11, 1, 4);
  }

  function renderMinimap() {
    miniCtx.imageSmoothingEnabled = false;
    miniCtx.drawImage(world.minimapCanvas, 0, 0);
    const sx = 148 / WORLD_W;
    const sy = 128 / WORLD_H;

    miniCtx.fillStyle = '#f2b749';
    miniCtx.fillRect(Math.round(world.helipad.x * sx) - 2, Math.round(world.helipad.y * sy) - 2, 4, 4);

    miniCtx.fillStyle = '#ff9840';
    for (let i = 0; i < turrets.length; i++) {
      miniCtx.fillRect(Math.round(turrets[i].x * sx) - 1, Math.round(turrets[i].y * sy) - 1, 3, 3);
    }
    miniCtx.fillStyle = '#f0d27a';
    for (let i = 0; i < tanks.length; i++) {
      miniCtx.fillRect(Math.round(tanks[i].x * sx) - 1, Math.round(tanks[i].y * sy) - 1, 3, 3);
    }

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.type === 'boss') {
        miniCtx.fillStyle = Math.sin(time * 10) > 0 ? '#ff4430' : '#ffd866';
        miniCtx.fillRect(Math.round(e.x * sx) - 3, Math.round(e.y * sy) - 3, 6, 6);
      } else {
        miniCtx.fillStyle = '#ff5738';
        miniCtx.fillRect(Math.round(e.x * sx) - 1, Math.round(e.y * sy) - 1, 2, 2);
      }
    }

    const px = Math.round(player.x * sx);
    const py = Math.round(player.y * sy);
    miniCtx.strokeStyle = 'rgba(245, 235, 214, 0.45)';
    miniCtx.lineWidth = 1;
    miniCtx.strokeRect(
      Math.round(cam.x * sx),
      Math.round(cam.y * sy),
      Math.round(viewW * sx),
      Math.round(viewH * sy)
    );
    miniCtx.fillStyle = '#73f5ff';
    miniCtx.fillRect(px - 2, py - 2, 4, 4);
  }

  /* ------------------------------------------------------------------------
     HUD DOM SYNC
     ------------------------------------------------------------------------ */
  function updateHudDom() {
    ui.hullFill.style.width = `${clamp((player.hp / player.maxHp) * 100, 0, 100)}%`;
    ui.hullText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;
    ui.boostFill.style.width = `${clamp((player.boost / player.maxBoost) * 100, 0, 100)}%`;

    ui.altBadge.textContent = player.hoverMode
      ? `低空风眼 ${Math.round(player.alt)}M`
      : `巡航 ${Math.round(player.alt)}M`;
    ui.altBadge.className = `mode-tag ${player.hoverMode ? 'hover' : 'cruise'}`;
    ui.slotRotor.className = `weap-slot ${player.hoverMode ? 'active' : ''}`;
    ui.rotorModeLabel.textContent = player.hoverMode ? '双风眼开启' : '高空巡航';

    ui.hudZone.textContent = world.getZoneName(player.x, player.y);

    ui.primaryName.textContent = `转管机炮 Lv.${player.upgrades.gatling}`;
    const mCap = 4 + (player.upgrades.missile - 1) * 2;
    ui.missileName.textContent =
      lockedTargets.length > 0 ? `已锁定 ×${lockedTargets.length}` : `蜂群导弹 ×${mCap}`;
    const cdPct = player.missileCd > 0 ? 1 - player.missileCd / player.missileMaxCd : 1;
    ui.missileCdFill.style.width = `${clamp(cdPct * 100, 0, 100)}%`;

    if (mode === 'freeflight') {
      ui.hudWave.textContent = 'FREE FLIGHT';
      ui.hudRemaining.textContent = '自由巡航观赏';
    } else {
      ui.hudWave.textContent = `WAVE ${String(wave).padStart(2, '0')}`;
      ui.hudRemaining.textContent = `敌机 ${enemies.length + waveSpawnQueue.length} · 装甲 ${tanks.length}`;
    }

    if (bossActive && bossActive.hp > 0) {
      const pct = clamp((bossActive.hp / bossActive.maxHp) * 100, 0, 100);
      ui.bossFill.style.width = `${pct}%`;
      ui.bossHpText.textContent = `${Math.ceil(pct)}%`;
    }

    ui.hudScore.textContent = String(score).padStart(6, '0');
    ui.hudCombo.textContent = `×${combo.toFixed(1)}`;
    ui.comboBadge.className = `combo-badge ${combo >= 3 ? 'hot' : ''}`;
    ui.comboFill.style.width = `${clamp((comboTimer / 5.0) * 100, 0, 100)}%`;

    ui.hudLevel.textContent = `武装 LV.${level}`;
    ui.xpFill.style.width = `${clamp((xp / xpNeeded) * 100, 0, 100)}%`;
  }

  function startSortie(targetMode) {
    sound.init();
    resetWorldRun();
    prevModeBeforePause = targetMode;
    takeoffTimer = 0;
    mode = 'takeoff';
    ui.titleOverlay.classList.add('hidden');
    ui.gameoverOverlay.classList.add('hidden');
    ui.pauseOverlay.classList.add('hidden');
    ui.upgradeOverlay.classList.add('hidden');
    ui.hud.classList.remove('hidden');
    ui.hudBottom.classList.remove('hidden');
    announce('双涵道倾转旋翼启动 · 满功率起飞', 1.5);
  }

  function togglePause() {
    if (mode === 'playing' || mode === 'freeflight') {
      prevModeBeforePause = mode;
      mode = 'paused';
      ui.pauseOverlay.classList.remove('hidden');
    } else if (mode === 'paused') {
      mode = prevModeBeforePause;
      ui.pauseOverlay.classList.add('hidden');
    }
  }

  ui.btnLaunch.addEventListener('click', () => startSortie('playing'));
  ui.btnFreeflight.addEventListener('click', () => startSortie('freeflight'));
  ui.btnRetry.addEventListener('click', () => startSortie('playing'));
  ui.btnRestartPause.addEventListener('click', () => startSortie(prevModeBeforePause));
  ui.btnResume.addEventListener('click', togglePause);
  ui.btnPause.addEventListener('click', togglePause);
  ui.btnBackTitle.addEventListener('click', () => {
    resetWorldRun();
    mode = 'title';
    ui.gameoverOverlay.classList.add('hidden');
    ui.hud.classList.add('hidden');
    ui.hudBottom.classList.add('hidden');
    ui.titleOverlay.classList.remove('hidden');
  });
  ui.btnAudio.addEventListener('click', () => {
    sound.init();
    const muted = sound.toggleMute();
    ui.btnAudio.textContent = muted ? '🔇 静音' : '🔊 音效';
  });

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (mode === 'playing' || mode === 'freeflight') {
        e.preventDefault();
        triggerDash();
      } else if (mode === 'title' && e.code === 'Space') {
        e.preventDefault();
        startSortie('playing');
      }
    } else if (e.code === 'KeyQ' || e.code === 'KeyF') {
      if (mode === 'playing' || mode === 'freeflight') {
        player.hoverMode = !player.hoverMode;
        addFloatText(
          player.x,
          player.y - 38,
          player.hoverMode ? '低空双风眼悬停' : '高空巡航姿态',
          player.hoverMode ? '#ffd260' : '#75f2ff'
        );
      }
    } else if (e.code === 'KeyE') {
      if (mode === 'playing' || mode === 'freeflight') fireSwarmMissiles();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      if (mode === 'playing' || mode === 'freeflight' || mode === 'paused') togglePause();
    } else if (e.code === 'KeyM') {
      sound.init();
      const muted = sound.toggleMute();
      ui.btnAudio.textContent = muted ? '🔇 静音' : '🔊 音效';
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.sx = ((e.clientX - rect.left) / rect.width) * viewW;
    mouse.sy = ((e.clientY - rect.top) / rect.height) * viewH;
    mouse.wx = cam.x + mouse.sx;
    mouse.wy = cam.y + mouse.sy;
  });

  canvas.addEventListener('mousedown', (e) => {
    sound.init();
    if (e.button === 0) mouse.left = true;
    if (e.button === 2) {
      mouse.right = true;
      if (mode === 'playing' || mode === 'freeflight') fireSwarmMissiles();
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.left = false;
    if (e.button === 2) mouse.right = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Expose tiny inspection helper on window for QA teleportation testing if needed
  window.__GALE_DEBUG__ = {
    teleport(x, y, hover = true) {
      player.x = x;
      player.y = y;
      player.vx = 0;
      player.vy = 0;
      player.hoverMode = hover;
      player.alt = hover ? 10 : 28;
      cam.x = clamp(x - viewW * 0.5, 0, WORLD_W - viewW);
      cam.y = clamp(y - viewH * 0.5, 0, WORLD_H - viewH);
    },
    getState() {
      return { mode, x: player.x, y: player.y, alt: player.alt, hover: player.hoverMode, zone: world.getZoneName(player.x, player.y), grassCount: world.grassCount, tanks: tanks.length, ripples: world.waterRipples.length };
    },
  };

  let lastTs = performance.now();
  let lastDt = 1 / 60;
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    lastDt = dt;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
