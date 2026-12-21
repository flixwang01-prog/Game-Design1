/* ==========================================================================
   GALEFALCON: SKY-CHASM — Grand Floating Alpine Archipelago & Wind-Grass World
   - 2200 x 1760 handcrafted pixel-art floating caldera above a sunlit cloud sea
   - 4 Grand Landmarks: Wind-Plains Aerodrome, Glacial Mirror Basin,
     Abyssal Chasm Viaducts, and Colossal Brass Ring-Gate Sanctuary
   - 38,000+ wind-reactive grass blades with Twin Counter-Rotating Rotor
     Downwash Vortices (双反向风眼) via spatially-bucketed TypedArrays
   ========================================================================== */
(function (global) {
  'use strict';

  const WORLD_W = 2200;
  const WORLD_H = 1760;
  const CELL_SIZE = 64;
  const GRID_COLS = Math.ceil(WORLD_W / CELL_SIZE);
  const GRID_ROWS = Math.ceil(WORLD_H / CELL_SIZE);

  // Terrain codes
  const T_ABYSS = 0;
  const T_CLIFF = 1;
  const T_MEADOW = 2;
  const T_AUTUMN = 3;
  const T_SNOW = 4;
  const T_WATER = 5;
  const T_BRIDGE = 6;
  const T_PAD = 7;
  const T_PLAZA = 8;

  // Deterministic 2D hash & smooth value noise
  function hash2(x, y) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function valueNoise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi);
    const b = hash2(xi + 1, yi);
    const c = hash2(xi, yi + 1);
    const d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function fbm(x, y) {
    return (
      valueNoise(x, y) * 0.58 +
      valueNoise(x * 2.03 + 17.3, y * 2.03 + 9.1) * 0.28 +
      valueNoise(x * 4.11 + 5.7, y * 4.11 + 21.4) * 0.14
    );
  }

  function packABGR(r, g, b, a = 255) {
    return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
  }

  // Ordered Bayer 4x4 dithering matrix for crisp hand-crafted pixel transitions
  const BAYER4 = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5,
  ];

  class SkyWorld {
    constructor(sprites) {
      this.w = WORLD_W;
      this.h = WORLD_H;
      this.sprites = sprites;
      this.helipad = { x: 640, y: 1030 };
      this.lake = { x: 1080, y: 420, rx: 225, ry: 122 };
      this.sanctuary = { x: 1740, y: 980 };

      this.terrainMask = new Uint8Array(WORLD_W * WORLD_H);
      this.terrainCanvas = document.createElement('canvas');
      this.terrainCanvas.width = WORLD_W;
      this.terrainCanvas.height = WORLD_H;

      this.minimapCanvas = document.createElement('canvas');
      this.minimapCanvas.width = 148;
      this.minimapCanvas.height = 128;

      this.props = [];         // Stacked 2.5D trees, arches, towers, turbines, monoliths
      this.waterfalls = [];    // Animated sky-waterfalls pouring off cliff edges
      this.cloudsDeep = [];    // Parallax cloud sea puffs deep in the abyss
      this.cloudsMid = [];     // Mid-altitude sunlit clouds drifting past cliff walls
      this.distantSpires = []; // Distant floating island silhouettes below
      this.ambientMotes = [];  // Floating snow crystals, autumn petals, sun motes
      this.shockwaves = [];    // Active wind shockwaves distorting grass
      this.turbines = [];      // References to spinning wind turbine props

      // Spatial grid of grass cells
      this.grassCells = new Array(GRID_COLS * GRID_ROWS);
      this.grassCount = 0;

      this._buildTerrain();
      this._buildPropsAndLandmarks();
      this._buildGrassField();
      this._buildSkyAtmosphere();
      this._bakeMinimap();
    }

    // Determine raw surface type (before cliff extrusion)
    _classifyLand(x, y) {
      const n1 = fbm(x * 0.0042, y * 0.0042);
      const n2 = fbm(x * 0.011 + 31, y * 0.011 + 12);

      // Central Abyssal Chasm slicing upward from the south between West Plains & East Sanctuary!
      const chasmCenterX = 1240 + Math.sin(y * 0.0048) * 115 + (n1 - 0.5) * 90;
      const chasmHalfW = y > 690 ? 115 + (y - 690) * 0.14 + (n2 - 0.5) * 38 : -10;
      const inChasm = y > 685 && Math.abs(x - chasmCenterX) < chasmHalfW;

      // Two colossal Stone & Brass Viaduct Bridges spanning the chasm!
      const onUpperBridge =
        y >= 888 && y <= 952 && x >= chasmCenterX - chasmHalfW - 42 && x <= chasmCenterX + chasmHalfW + 42;
      const onLowerBridge =
        y >= 1228 && y <= 1284 && x >= chasmCenterX - chasmHalfW - 38 && x <= chasmCenterX + chasmHalfW + 38;
      if (onUpperBridge || onLowerBridge) {
        return T_BRIDGE;
      }
      if (inChasm) return T_ABYSS;

      // Three main overlapping floating plateau lobes:
      // 1) West Sun-Meadow Plateau (Aerodrome & Wind-Plains)
      const dWest = Math.hypot((x - 660) / 530, (y - 1030) / 480);
      // 2) North Glacial Spine & Mirror Basin
      const dNorth = Math.hypot((x - 1100) / 690, (y - 440) / 335);
      // 3) East Autumn Highland & Brass Ring-Gate Sanctuary
      const dEast = Math.hypot((x - 1710) / 440, (y - 1010) / 470);

      const landField = Math.min(dWest, dNorth, dEast) + (n1 - 0.5) * 0.34 + (n2 - 0.5) * 0.11;
      if (landField > 0.96) return T_ABYSS;

      // Glacial Mirror Lake (North) + Feeder River plunging south into the chasm!
      const dLake = Math.hypot((x - this.lake.x) / this.lake.rx, (y - this.lake.y) / this.lake.ry) + (n2 - 0.5) * 0.22;
      if (dLake < 0.92) return T_WATER;

      const riverX = 1205 + Math.sin(y * 0.015) * 26;
      if (y > 490 && y < 740 && Math.abs(x - riverX) < 28 + (n2 - 0.5) * 10) {
        return T_WATER;
      }

      // Aerodrome Helipad & Runway Apron (West-Center)
      const dPad = Math.hypot(x - this.helipad.x, y - this.helipad.y);
      if (dPad < 84) return T_PAD;
      if (x > this.helipad.x - 165 && x < this.helipad.x - 75 && Math.abs(y - this.helipad.y) < 58) {
        return T_PAD;
      }

      // Ancient Brass Sanctuary Circular Plaza (East)
      const dSanc = Math.hypot(x - this.sanctuary.x, y - this.sanctuary.y);
      if (dSanc < 118) return T_PLAZA;
      // Ceremonial stone avenue approaching the Ring-Gates
      if (Math.abs(y - 920) < 30 && x > 1380 && x < 1740) return T_PLAZA;

      // Biome split: North = Glacial Snow, East = Crimson Autumn Highlands, West = Lush Sun-Meadow
      const snowBoundary = 695 + (n1 - 0.5) * 140 + (x - 1100) * 0.08;
      if (y < snowBoundary) return T_SNOW;

      if (x > chasmCenterX) return T_AUTUMN;
      return T_MEADOW;
    }

    _buildTerrain() {
      const ctx = this.terrainCanvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const img = ctx.createImageData(WORLD_W, WORLD_H);
      const buf = new Uint32Array(img.data.buffer);
      const mask = this.terrainMask;

      // Pass 1: Classify top surface
      for (let y = 0; y < WORLD_H; y++) {
        const row = y * WORLD_W;
        for (let x = 0; x < WORLD_W; x++) {
          mask[row + x] = this._classifyLand(x, y);
        }
      }

      // Pass 2: Extrude dramatic multi-tiered sheer cliff walls downward below every land rim!
      const CLIFF_DEPTH = 78;
      const cliffDist = new Uint8Array(WORLD_W * WORLD_H);
      for (let x = 0; x < WORLD_W; x++) {
        let lastLandY = -999;
        let lastLandType = T_MEADOW;
        for (let y = 0; y < WORLD_H; y++) {
          const idx = y * WORLD_W + x;
          const t = mask[idx];
          if (t !== T_ABYSS && t !== T_BRIDGE) {
            lastLandY = y;
            lastLandType = t;
          } else if (t === T_ABYSS && lastLandY >= 0) {
            const dy = y - lastLandY;
            const jag = Math.floor(hash2(x >> 2, 77) * 18);
            if (dy < CLIFF_DEPTH - jag) {
              mask[idx] = T_CLIFF;
              cliffDist[idx] = dy + (lastLandType === T_SNOW ? 128 : 0);
            }
          }
        }
      }

      // Pass 3: Paint rich, dithered, sunlit pixel art into Uint32Array
      const C_MEADOW = [
        packABGR(54, 108, 66),   // deep sage shadow
        packABGR(74, 134, 74),   // alpine emerald
        packABGR(106, 158, 76),  // sunlit grass
        packABGR(149, 174, 82),  // warm meadow highlight
        packABGR(185, 166, 86),  // golden sunlit patch
      ];
      const C_AUTUMN = [
        packABGR(98, 52, 46),    // warm umber shadow
        packABGR(146, 70, 48),   // burnt sienna
        packABGR(188, 96, 52),   // vermilion ochre
        packABGR(216, 136, 62),  // autumn amber
        packABGR(232, 176, 88),  // sunlit gold
      ];
      const C_SNOW = [
        packABGR(122, 152, 178), // glacier shadow blue
        packABGR(164, 194, 214), // alpine ice midtone
        packABGR(208, 228, 238), // crisp snow
        packABGR(238, 246, 250), // sunlit snowdrift
      ];
      const C_WATER = [
        packABGR(32, 92, 122),
        packABGR(46, 126, 156),
        packABGR(72, 162, 186),
        packABGR(132, 206, 218),
      ];
      const C_CLIFF_DARK = packABGR(36, 44, 62);
      const C_CLIFF_MID = packABGR(60, 70, 88);
      const C_CLIFF_LIT = packABGR(94, 102, 118);
      const C_CLIFF_RIM = packABGR(136, 138, 144);
      const C_CLIFF_ICE = packABGR(126, 162, 188);
      const C_PAD_BASE = packABGR(78, 86, 98);
      const C_PAD_LIT = packABGR(96, 104, 114);
      const C_PLAZA_BASE = packABGR(134, 128, 116);
      const C_PLAZA_LIT = packABGR(164, 156, 138);
      const C_BRIDGE_STONE = packABGR(138, 130, 116);
      const C_BRIDGE_BRASS = packABGR(198, 150, 68);
      const C_BRIDGE_DARK = packABGR(74, 72, 78);

      for (let y = 0; y < WORLD_H; y++) {
        const row = y * WORLD_W;
        const by = (y & 3) * 4;
        for (let x = 0; x < WORLD_W; x++) {
          const idx = row + x;
          const t = mask[idx];
          if (t === T_ABYSS) {
            buf[idx] = 0;
            continue;
          }

          const bayer = BAYER4[by + (x & 3)] / 16 - 0.5;
          const n = fbm(x * 0.014, y * 0.014);
          const fine = hash2(x >> 1, y >> 1);

          if (t === T_CLIFF) {
            const rawD = cliffDist[idx];
            const isSnowCliff = rawD >= 128;
            const d = rawD & 127;
            // Stratified pixel rock ledges fading into deep cloud mist near bottom
            const strata = Math.sin(d * 0.34 + n * 4.5);
            const fade = Math.max(0, 1 - d / 74);
            const alpha = Math.min(255, Math.floor(fade * 360));
            let col;
            if (d < 4) {
              col = isSnowCliff ? C_CLIFF_ICE : C_CLIFF_RIM;
            } else if (strata > 0.35 && fine > 0.3) {
              col = isSnowCliff && d < 28 ? C_CLIFF_ICE : C_CLIFF_LIT;
            } else if (strata > -0.25) {
              col = C_CLIFF_MID;
            } else {
              col = C_CLIFF_DARK;
            }
            buf[idx] = (col & 0x00ffffff) | (alpha << 24);
            continue;
          }

          // Top-edge cliff rim highlight if abyss/water directly above or left
          const isRim =
            (y > 2 && mask[(y - 2) * WORLD_W + x] === T_ABYSS) ||
            (x > 2 && mask[row + x - 2] === T_ABYSS);

          if (t === T_MEADOW) {
            // Subtle topographic sunlit elevation contours!
            const elev = Math.floor((n * 4.4) + bayer * 0.55);
            const ci = Math.max(0, Math.min(C_MEADOW.length - 1, elev));
            buf[idx] = isRim ? C_MEADOW[4] : C_MEADOW[ci];
          } else if (t === T_AUTUMN) {
            const elev = Math.floor((n * 4.4) + bayer * 0.55);
            const ci = Math.max(0, Math.min(C_AUTUMN.length - 1, elev));
            buf[idx] = isRim ? C_AUTUMN[4] : C_AUTUMN[ci];
          } else if (t === T_SNOW) {
            const elev = Math.floor((n * 3.5) + bayer * 0.5);
            const ci = Math.max(0, Math.min(C_SNOW.length - 1, elev));
            buf[idx] = isRim ? C_SNOW[3] : C_SNOW[ci];
          } else if (t === T_WATER) {
            // Detect shoreline for frothy glacial ice edge
            const shore =
              (y > 4 && mask[(y - 4) * WORLD_W + x] !== T_WATER) ||
              (y < WORLD_H - 4 && mask[(y + 4) * WORLD_W + x] !== T_WATER) ||
              (x > 4 && mask[row + x - 4] !== T_WATER) ||
              (x < WORLD_W - 4 && mask[row + x + 4] !== T_WATER);
            if (shore) {
              buf[idx] = C_WATER[3];
            } else {
              const wi = Math.max(0, Math.min(2, Math.floor(n * 3 + bayer * 0.4)));
              buf[idx] = C_WATER[wi];
            }
          } else if (t === T_PAD) {
            const grid = (x % 16 === 0 || y % 16 === 0);
            buf[idx] = grid ? C_CLIFF_MID : (fine > 0.5 ? C_PAD_LIT : C_PAD_BASE);
          } else if (t === T_PLAZA) {
            const tile = (x % 14 === 0 || y % 14 === 0);
            buf[idx] = tile ? C_BRIDGE_DARK : (fine > 0.45 ? C_PLAZA_LIT : C_PLAZA_BASE);
          } else if (t === T_BRIDGE) {
            const edge =
              (y > 3 && mask[(y - 3) * WORLD_W + x] !== T_BRIDGE) ||
              (y < WORLD_H - 3 && mask[(y + 3) * WORLD_W + x] !== T_BRIDGE);
            if (edge) {
              buf[idx] = C_BRIDGE_BRASS;
            } else if (x % 22 < 2) {
              buf[idx] = C_BRIDGE_DARK;
            } else {
              buf[idx] = (fine > 0.5 ? C_BRIDGE_STONE : C_PLAZA_BASE);
            }
          }
        }
      }

      ctx.putImageData(img, 0, 0);

      // Pass 4: Crisp architectural surface markings (Helipad ring, Sanctuary compass, Viaduct arches)
      this._paintSurfaceDetails(ctx);
    }

    _paintSurfaceDetails(ctx) {
      // 1. Helipad "07 // GALE" precision markings
      const px = this.helipad.x;
      const py = this.helipad.y;
      ctx.save();
      ctx.strokeStyle = '#e8b648';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(px, py, 64, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#f2e8d0';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(px, py, 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Bold pixel "H" emblem in center of helipad
      ctx.fillStyle = '#f2e8d0';
      ctx.fillRect(px - 18, py - 22, 7, 44);
      ctx.fillRect(px + 11, py - 22, 7, 44);
      ctx.fillRect(px - 18, py - 4, 36, 8);

      // Vermilion caution chevrons around pad apron
      ctx.fillStyle = '#de5431';
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(px - 148, py + i * 20 - 4, 18, 6);
      }
      ctx.restore();

      // 2. Ancient Brass Sanctuary Sun-Compass Mandala (East)
      const sx = this.sanctuary.x;
      const sy = this.sanctuary.y;
      ctx.save();
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, 96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#4ea69a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 62, 0, Math.PI * 2);
      ctx.stroke();
      // Compass rays
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(a) * 24, sy + Math.sin(a) * 24);
        ctx.lineTo(sx + Math.cos(a) * 94, sy + Math.sin(a) * 94);
        ctx.strokeStyle = i % 2 === 0 ? '#d9a441' : '#5acbd4';
        ctx.lineWidth = i % 2 === 0 ? 3 : 2;
        ctx.stroke();
      }
      ctx.fillStyle = '#58d6de';
      ctx.beginPath();
      ctx.arc(sx, sy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _buildPropsAndLandmarks() {
      const addProp = (type, x, y, opts = {}) => {
        const prop = {
          type,
          x,
          y,
          angle: opts.angle || 0,
          scale: opts.scale || 1,
          swayX: 0,
          swayY: 0,
          phase: Math.random() * Math.PI * 2,
          destructible: !!opts.destructible,
          hp: opts.hp || 40,
          maxHp: opts.hp || 40,
          alive: true,
          radius: opts.radius || 16,
          spin: Math.random() * Math.PI * 2,
        };
        this.props.push(prop);
        if (type === 'windTurbine') this.turbines.push(prop);
        return prop;
      };

      // --- Aerodrome Complex (West-Center) ---
      addProp('controlTower', this.helipad.x - 115, this.helipad.y - 78, { radius: 18 });
      addProp('hangar', this.helipad.x - 135, this.helipad.y + 42, { radius: 26 });
      addProp('hangar', this.helipad.x - 135, this.helipad.y - 12, { radius: 26 });
      addProp('fuelSilo', this.helipad.x - 74, this.helipad.y + 92, { destructible: true, hp: 35, radius: 12 });
      addProp('fuelSilo', this.helipad.x - 42, this.helipad.y + 104, { destructible: true, hp: 35, radius: 12 });

      // --- Colossal Brass Ring-Gates (East Ceremonial Avenue!) ---
      addProp('brassRingGate', 1485, 920, { angle: Math.PI / 2, scale: 1.05, radius: 10 });
      addProp('brassRingGate', 1620, 920, { angle: Math.PI / 2, scale: 1.05, radius: 10 });
      addProp('brassRingGate', 1740, 845, { angle: 0, scale: 1.1, radius: 10 });

      // --- Ancient Monolith Obelisks encircling the Brass Sanctuary & Northern Ridge ---
      const monolithCoords = [
        [1855, 980], [1740, 1110], [1640, 1080], [1845, 865],
        [930, 315], [1260, 310], [1420, 445], [815, 535],
        [1065, 920], [1075, 1255], [1425, 1255],
      ];
      for (const [mx, my] of monolithCoords) {
        if (this.isSolidLand(mx, my)) {
          addProp('monolithPillar', mx, my, { radius: 14 });
        }
      }

      // --- Giant Spinning Wind-Turbines overlooking the cliffs ---
      const turbineCoords = [
        [420, 860], [495, 735], [755, 1345],
        [1910, 785], [1955, 1130], [1630, 1320],
        [780, 345], [1455, 360],
      ];
      for (const [tx, ty] of turbineCoords) {
        if (this.isSolidLand(tx, ty)) {
          addProp('windTurbine', tx, ty, { radius: 12 });
        }
      }

      // --- Volatile Enemy Supply Fuel Silos scattered around battle zones ---
      const siloCoords = [
        [1520, 1045], [1548, 1062], [1820, 1185], [1852, 1192],
        [950, 620], [982, 628], [1375, 600], [835, 1285],
      ];
      for (const [fx, fy] of siloCoords) {
        if (this.isSolidLand(fx, fy)) {
          addProp('fuelSilo', fx, fy, { destructible: true, hp: 32, radius: 12 });
        }
      }

      // --- Dense Stacked Alpine Pine Forests (Green, Snow-Dusted, and Autumn Gold!) ---
      let seed = 1337;
      const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967295;
      };

      for (let i = 0; i < 420; i++) {
        const tx = 180 + rand() * (WORLD_W - 360);
        const ty = 150 + rand() * (WORLD_H - 320);
        const t = this.getTerrainAt(tx, ty);
        if (t !== T_MEADOW && t !== T_SNOW && t !== T_AUTUMN) continue;

        // Keep wide dramatic open grass meadows around the helipad so twin wind eyes shine!
        if (Math.hypot(tx - this.helipad.x, ty - this.helipad.y) < 235) continue;
        // Keep sanctuary avenue clear
        if (Math.hypot(tx - this.sanctuary.x, ty - this.sanctuary.y) < 155) continue;
        if (Math.abs(ty - 920) < 62 && tx > 1340 && tx < 1760) continue;

        // Cluster trees naturally along ridges using noise
        const cluster = fbm(tx * 0.009 + 7, ty * 0.009 + 3);
        if (cluster < 0.48) continue;

        // Avoid overlapping existing props
        let tooClose = false;
        for (let j = 0; j < this.props.length; j++) {
          const p = this.props[j];
          if (Math.hypot(p.x - tx, p.y - ty) < 28) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const treeType =
          t === T_SNOW ? 'pineSnow' : t === T_AUTUMN ? 'pineAutumn' : 'pineGreen';
        addProp(treeType, tx, ty, {
          scale: 0.85 + rand() * 0.42,
          radius: 10,
        });
      }

      // --- Cascading Sky-Waterfalls pouring off cliff rims into the cloud abyss! ---
      this.waterfalls = [
        // Main Glacial Cataract pouring from Mirror Lake river right into the central chasm!
        { x: 1205, y: 718, width: 42, height: 155, speed: 95 },
        // Secondary West Meadow waterfall
        { x: 545, y: 1465, width: 28, height: 125, speed: 84 },
        // Eastern Sanctuary twin cliff falls
        { x: 1895, y: 1385, width: 24, height: 120, speed: 80 },
        { x: 1360, y: 745, width: 20, height: 115, speed: 88 },
      ];
    }

    /* ------------------------------------------------------------------------
       38,000+ WIND-REACTIVE GRASS BLADES IN SPATIAL BUCKETS
       ------------------------------------------------------------------------ */
    _buildGrassField() {
      const tempBuckets = Array.from({ length: GRID_COLS * GRID_ROWS }, () => []);
      let seed = 9001;
      const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967295;
      };

      const TARGET_ATTEMPTS = 98000;
      for (let i = 0; i < TARGET_ATTEMPTS; i++) {
        const x = 140 + rand() * (WORLD_W - 280);
        const y = 140 + rand() * (WORLD_H - 280);
        const t = this.getTerrainAt(x, y);
        if (t !== T_MEADOW && t !== T_AUTUMN) continue;

        // Keep helipad clear but let grass grow lushly right up to its stone rim!
        const dPad = Math.hypot(x - this.helipad.x, y - this.helipad.y);
        if (dPad < 88) continue;

        // Extra lush density right around the Wind-Plains & Helipad so takeoff wind-eyes look INSANE!
        const nearPad = dPad < 340;
        if (!nearPad && rand() < 0.36) continue;

        const cx = Math.floor(x / CELL_SIZE);
        const cy = Math.floor(y / CELL_SIZE);
        const cellIdx = cy * GRID_COLS + cx;

        // Color index:
        // 0..3 = meadow emerald/sage/gold; 4..6 = autumn vermilion/amber; 7..8 = bright wildflowers
        let cIdx;
        const r = rand();
        if (t === T_MEADOW) {
          if (r < 0.045) cIdx = 7; // ivory/gold wildflower
          else if (r < 0.075) cIdx = 8; // vermilion poppy
          else cIdx = Math.floor(rand() * 4);
        } else {
          if (r < 0.06) cIdx = 7;
          else cIdx = 4 + Math.floor(rand() * 3);
        }

        const height = 4.5 + rand() * 4.2;
        const phase = rand() * Math.PI * 2;
        tempBuckets[cellIdx].push(x, y, height, cIdx, phase);
        this.grassCount++;
      }

      // Pack each cell into tight Float32Arrays: stride = 7 [x, y, h, cIdx, phase, bendX, bendY]
      for (let c = 0; c < tempBuckets.length; c++) {
        const src = tempBuckets[c];
        const count = src.length / 5;
        if (count === 0) {
          this.grassCells[c] = null;
          continue;
        }
        const arr = new Float32Array(count * 7);
        for (let i = 0; i < count; i++) {
          const s = i * 5;
          const d = i * 7;
          arr[d] = src[s];
          arr[d + 1] = src[s + 1];
          arr[d + 2] = src[s + 2];
          arr[d + 3] = src[s + 3];
          arr[d + 4] = src[s + 4];
          arr[d + 5] = 0;
          arr[d + 6] = 0;
        }
        this.grassCells[c] = arr;
      }
    }

    _buildSkyAtmosphere() {
      // Deep abyss cloud sea puffs (parallax 0.28)
      for (let i = 0; i < 68; i++) {
        this.cloudsDeep.push({
          x: Math.random() * 1400,
          y: Math.random() * 1000,
          rx: 56 + Math.random() * 96,
          ry: 24 + Math.random() * 38,
          speed: 4 + Math.random() * 7,
          shade: Math.random(),
        });
      }
      // Mid sunlit cloud ribbons (parallax 0.55)
      for (let i = 0; i < 36; i++) {
        this.cloudsMid.push({
          x: Math.random() * 1800,
          y: Math.random() * 1300,
          rx: 42 + Math.random() * 72,
          ry: 16 + Math.random() * 24,
          speed: 9 + Math.random() * 11,
        });
      }
      // Distant floating monolith silhouettes far below the archipelago
      for (let i = 0; i < 14; i++) {
        this.distantSpires.push({
          x: Math.random() * 1300,
          y: Math.random() * 950,
          w: 22 + Math.random() * 44,
          h: 36 + Math.random() * 68,
        });
      }
      // Drifting atmospheric motes (alpine snow sparkles, golden pollen, autumn leaves)
      for (let i = 0; i < 90; i++) {
        this.ambientMotes.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          vx: 14 + Math.random() * 24,
          vy: 6 + Math.random() * 14,
          size: Math.random() < 0.35 ? 2 : 1,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    _bakeMinimap() {
      const mctx = this.minimapCanvas.getContext('2d');
      mctx.imageSmoothingEnabled = false;
      mctx.fillStyle = '#0f1c2e';
      mctx.fillRect(0, 0, 148, 128);
      mctx.drawImage(this.terrainCanvas, 0, 0, WORLD_W, WORLD_H, 0, 0, 148, 128);
    }

    getTerrainAt(x, y) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      if (ix < 0 || iy < 0 || ix >= WORLD_W || iy >= WORLD_H) return T_ABYSS;
      return this.terrainMask[iy * WORLD_W + ix];
    }

    isSolidLand(x, y) {
      const t = this.getTerrainAt(x, y);
      return t >= T_MEADOW && t !== T_WATER;
    }

    getZoneName(x, y) {
      const t = this.getTerrainAt(x, y);
      if (t === T_BRIDGE) return '断刃云桥';
      if (t === T_ABYSS || t === T_CLIFF) return '万丈云渊';
      if (t === T_WATER) return '镜面霜湖';
      if (t === T_PAD) return '岚隼停机坪';
      if (t === T_SNOW || y < 650) return '冰脊霜谷';
      if (x > 1360) return '古铜穹门';
      return '风息原野';
    }

    addShockwave(x, y, radius, strength) {
      this.shockwaves.push({ x, y, radius: 10, maxRadius: radius, strength, life: 1 });
    }

    update(dt, time, vortices) {
      // Drift clouds
      for (let i = 0; i < this.cloudsDeep.length; i++) {
        const c = this.cloudsDeep[i];
        c.x += c.speed * dt;
        if (c.x > 1450) c.x = -160;
      }
      for (let i = 0; i < this.cloudsMid.length; i++) {
        const c = this.cloudsMid[i];
        c.x += c.speed * dt;
        if (c.x > 1850) c.x = -140;
      }

      // Spin giant wind turbines
      for (let i = 0; i < this.turbines.length; i++) {
        this.turbines[i].spin += dt * (1.15 + (i % 3) * 0.22);
      }

      // Update wind shockwaves
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 8) + dt * 95;
        sw.life -= dt * 2.2;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }

      // Update pine tree sway from ambient breeze + rotor downwash!
      for (let i = 0; i < this.props.length; i++) {
        const p = this.props[i];
        if (p.type !== 'pineGreen' && p.type !== 'pineSnow' && p.type !== 'pineAutumn') continue;
        let tx = Math.sin(time * 2.0 + p.phase + p.x * 0.01) * 1.4;
        let ty = Math.cos(time * 1.4 + p.phase) * 0.7;
        for (let v = 0; v < vortices.length; v++) {
          const vor = vortices[v];
          if (vor.strength <= 0.02) continue;
          const dx = p.x - vor.x;
          const dy = p.y - vor.y;
          const d2 = dx * dx + dy * dy;
          const rMax = vor.radius * 1.2;
          if (d2 < rMax * rMax && d2 > 4) {
            const d = Math.sqrt(d2);
            const falloff = (1 - d / rMax) * vor.strength;
            const nx = dx / d;
            const ny = dy / d;
            tx += (nx * 4.2 - ny * vor.dir * 3.0) * falloff;
            ty += (ny * 4.2 + nx * vor.dir * 3.0) * falloff;
          }
        }
        p.swayX += (tx - p.swayX) * Math.min(1, dt * 8);
        p.swayY += (ty - p.swayY) * Math.min(1, dt * 8);
      }

      // Drift ambient weather motes
      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        m.x += (m.vx + Math.sin(time * 1.7 + m.phase) * 9) * dt;
        m.y += (m.vy + Math.cos(time * 1.3 + m.phase) * 5) * dt;
        if (m.x > WORLD_W) m.x -= WORLD_W;
        if (m.y > WORLD_H) m.y -= WORLD_H;
      }
    }

    /* ------------------------------------------------------------------------
       RENDER LAYER 1: Sunlit Deep Cloud Abyss & Floating Distant Spires
       ------------------------------------------------------------------------ */
    renderAbyssBackdrop(ctx, camX, camY, viewW, viewH, time) {
      // Rich sunlit alpine sky-abyss gradient (warm gold horizon into deep glacial teal-slate)
      const grad = ctx.createLinearGradient(0, 0, 0, viewH);
      grad.addColorStop(0, '#1a2f4a');
      grad.addColorStop(0.45, '#2b4f6e');
      grad.addColorStop(0.82, '#5a7f96');
      grad.addColorStop(1, '#c9a684');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewW, viewH);

      // Diagonal golden crepuscular sunbeams cutting across the abyss
      ctx.save();
      ctx.globalAlpha = 0.09;
      ctx.fillStyle = '#ffe9b8';
      for (let i = 0; i < 4; i++) {
        const bx = ((i * 220 - camX * 0.14 + time * 5) % (viewW + 260)) - 130;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 76, 0);
        ctx.lineTo(bx - 64, viewH);
        ctx.lineTo(bx - 140, viewH);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Distant floating rock spires suspended in the abyss (parallax 0.22)
      for (let i = 0; i < this.distantSpires.length; i++) {
        const sp = this.distantSpires[i];
        const sx = ((sp.x - camX * 0.22) % (viewW + 200) + (viewW + 200)) % (viewW + 200) - 100;
        const sy = ((sp.y - camY * 0.22) % (viewH + 180) + (viewH + 180)) % (viewH + 180) - 90;
        ctx.fillStyle = '#243a54';
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(sp.w), Math.round(sp.h * 0.45));
        ctx.fillStyle = '#1b2d44';
        ctx.fillRect(Math.round(sx + sp.w * 0.18), Math.round(sy + sp.h * 0.45), Math.round(sp.w * 0.64), Math.round(sp.h * 0.32));
        ctx.fillStyle = '#476882';
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(sp.w), 3);
      }

      // Deep sunlit pixel-sculpted cumulus cloud sea (parallax 0.32)
      for (let i = 0; i < this.cloudsDeep.length; i++) {
        const c = this.cloudsDeep[i];
        const sx = ((c.x - camX * 0.32) % (viewW + 320) + (viewW + 320)) % (viewW + 320) - 160;
        const sy = ((c.y - camY * 0.32) % (viewH + 220) + (viewH + 220)) % (viewH + 220) - 110;
        const rx = Math.round(c.rx);
        const ry = Math.round(c.ry);
        // Sculpted 3-lobe pixel cumulus silhouette
        ctx.fillStyle = '#364f6d';
        ctx.fillRect(Math.round(sx - rx * 0.5), Math.round(sy - ry * 0.15), rx, Math.round(ry * 0.85));
        ctx.fillRect(Math.round(sx - rx * 0.38), Math.round(sy - ry * 0.35), Math.round(rx * 0.76), Math.round(ry * 0.9));

        ctx.fillStyle = c.shade > 0.5 ? '#c9b49f' : '#9fb4c7';
        ctx.fillRect(Math.round(sx - rx * 0.44), Math.round(sy - ry * 0.36), Math.round(rx * 0.88), Math.round(ry * 0.62));
        ctx.fillRect(Math.round(sx - rx * 0.28), Math.round(sy - ry * 0.56), Math.round(rx * 0.56), Math.round(ry * 0.45));

        ctx.fillStyle = '#f7ebd5';
        ctx.fillRect(Math.round(sx - rx * 0.24), Math.round(sy - ry * 0.62), Math.round(rx * 0.48), Math.round(ry * 0.26));
        ctx.fillRect(Math.round(sx - rx * 0.38), Math.round(sy - ry * 0.42), Math.round(rx * 0.24), Math.round(ry * 0.2));
        ctx.fillRect(Math.round(sx + rx * 0.14), Math.round(sy - ry * 0.44), Math.round(rx * 0.22), Math.round(ry * 0.18));
      }

      // Faster mid-layer sunlit mist ribbons (parallax 0.52)
      ctx.fillStyle = 'rgba(248, 236, 214, 0.24)';
      for (let i = 0; i < this.cloudsMid.length; i++) {
        const c = this.cloudsMid[i];
        const sx = ((c.x - camX * 0.52) % (viewW + 340) + (viewW + 340)) % (viewW + 340) - 170;
        const sy = ((c.y - camY * 0.52) % (viewH + 240) + (viewH + 240)) % (viewH + 240) - 120;
        ctx.fillRect(Math.round(sx - c.rx * 0.5), Math.round(sy), Math.round(c.rx), Math.round(c.ry * 0.45));
      }
    }

    /* ------------------------------------------------------------------------
       RENDER LAYER 2: Baked Pixel Archipelago, Mirror Lake Reflections & Waterfalls
       ------------------------------------------------------------------------ */
    renderTerrain(ctx, camX, camY, viewW, viewH, time, reflectEntities) {
      const sx = Math.max(0, Math.floor(camX));
      const sy = Math.max(0, Math.floor(camY));
      const sw = Math.min(WORLD_W - sx, Math.ceil(viewW + 2));
      const sh = Math.min(WORLD_H - sy, Math.ceil(viewH + 2));
      if (sw > 0 && sh > 0) {
        ctx.drawImage(this.terrainCanvas, sx, sy, sw, sh, sx - camX, sy - camY, sw, sh);
      }

      // Mythical hovering Sky-Crystal & orbiting brass energy rings at the Eastern Sanctuary!
      const sancX = this.sanctuary.x - camX;
      const sancY = this.sanctuary.y - camY;
      if (sancX > -120 && sancX < viewW + 120 && sancY > -120 && sancY < viewH + 120) {
        const bob = Math.sin(time * 2.4) * 5;
        // Pulsing turquoise ground aura
        ctx.save();
        ctx.strokeStyle = `rgba(110, 242, 248, ${0.35 + Math.sin(time * 3.2) * 0.18})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.round(sancX), Math.round(sancY), 22 + Math.sin(time * 2.4) * 4, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting brass glyph satellites
        for (let k = 0; k < 3; k++) {
          const oa = time * 1.4 + (k * Math.PI * 2) / 3;
          const ox = Math.round(sancX + Math.cos(oa) * 34);
          const oy = Math.round(sancY + Math.sin(oa) * 18 - 18 - bob * 0.6);
          ctx.fillStyle = '#d9a441';
          ctx.fillRect(ox - 3, oy - 3, 6, 6);
          ctx.fillStyle = '#9ef8ff';
          ctx.fillRect(ox - 1, oy - 1, 2, 2);
        }

        // Floating stacked cyan-gold octahedron crystal
        const cy = Math.round(sancY - 22 - bob);
        for (let s = -10; s <= 10; s++) {
          const w = Math.max(2, 11 - Math.abs(s));
          ctx.fillStyle = s < -2 ? '#c4fdff' : s < 4 ? '#58dce8' : '#2a8fa8';
          ctx.fillRect(Math.round(sancX - w * 0.5), cy + s, w, 1);
        }
        ctx.fillStyle = '#fff9df';
        ctx.fillRect(Math.round(sancX - 2), cy - 5, 2, 5);
        ctx.restore();
      }

      // Animated shimmer & live aircraft reflections inside the Frozen Mirror Basin!
      const lx = this.lake.x - camX;
      const ly = this.lake.y - camY;
      if (lx + this.lake.rx > -40 && lx - this.lake.rx < viewW + 40 && ly + this.lake.ry > -40 && ly - this.lake.ry < viewH + 40) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(lx, ly, this.lake.rx - 14, this.lake.ry - 14, 0, 0, Math.PI * 2);
        ctx.clip();

        // Drifting cloud reflections on the glacial water
        ctx.fillStyle = 'rgba(235, 248, 255, 0.22)';
        for (let i = 0; i < 6; i++) {
          const rx = lx - 180 + ((i * 78 + time * 10) % 380);
          const ry = ly - 75 + (i % 3) * 52 + Math.sin(time * 2 + i) * 3;
          ctx.fillRect(Math.round(rx), Math.round(ry), 44, 6);
          ctx.fillRect(Math.round(rx + 8), Math.round(ry - 4), 26, 4);
        }

        // Crisp sparkling ice-water glints
        ctx.fillStyle = 'rgba(255, 252, 240, 0.45)';
        for (let i = 0; i < 16; i++) {
          const gx = lx - 160 + ((i * 47) % 320);
          const gy = ly - 80 + ((i * 31) % 160);
          const pulse = Math.sin(time * 3.5 + i * 1.9);
          if (pulse > 0.3) {
            ctx.fillRect(Math.round(gx), Math.round(gy), Math.round(4 + pulse * 6), 1);
          }
        }

        // Live inverted silhouettes of aircraft flying over the lake!
        if (reflectEntities) {
          for (let i = 0; i < reflectEntities.length; i++) {
            const e = reflectEntities[i];
            const ex = e.x - camX;
            const ey = e.y - camY + e.alt * 0.55;
            ctx.save();
            ctx.globalAlpha = 0.22;
            ctx.translate(Math.round(ex), Math.round(ey));
            ctx.rotate(e.angle);
            ctx.scale(1, -0.75);
            ctx.drawImage(e.stack.slices[Math.floor(e.stack.slices.length * 0.6)], -e.stack.w * 0.5, -e.stack.h * 0.5);
            ctx.restore();
          }
        }
        ctx.restore();
      }

      // Animated Sky-Waterfalls pouring off cliffs straight into the cloud sea!
      for (let i = 0; i < this.waterfalls.length; i++) {
        const wf = this.waterfalls[i];
        const wx = wf.x - camX;
        const wy = wf.y - camY;
        if (wx + wf.width < -20 || wx - wf.width > viewW + 20 || wy > viewH + 20 || wy + wf.height < -20) {
          continue;
        }
        // Main turquoise falling water ribbon
        ctx.fillStyle = 'rgba(72, 178, 204, 0.82)';
        ctx.fillRect(Math.round(wx - wf.width * 0.5), Math.round(wy), wf.width, wf.height);

        // Animated pixel foam streaks rushing downward
        for (let s = 0; s < wf.width; s += 4) {
          const off = ((time * wf.speed + s * 17) % wf.height);
          ctx.fillStyle = s % 8 === 0 ? '#effcff' : '#9ee8f2';
          const streakH = 14 + (s % 12);
          ctx.fillRect(
            Math.round(wx - wf.width * 0.5 + s),
            Math.round(wy + off),
            2,
            Math.min(streakH, wf.height - off)
          );
        }

        // Top crest white foam lip
        ctx.fillStyle = '#f4feff';
        ctx.fillRect(Math.round(wx - wf.width * 0.5 - 2), Math.round(wy - 2), wf.width + 4, 4);

        // Billowing rising pixel mist plume where waterfall meets cloud abyss
        for (let m = 0; m < 6; m++) {
          const ph = (time * 1.8 + m * 1.1) % 1;
          const mx = wx + Math.sin(time * 2.5 + m * 2.1) * (wf.width * 0.55);
          const my = wy + wf.height - ph * 22;
          const mr = 7 + ph * 10;
          ctx.fillStyle = `rgba(242, 250, 255, ${(1 - ph) * 0.55})`;
          ctx.fillRect(Math.round(mx - mr), Math.round(my - mr * 0.5), Math.round(mr * 2), Math.round(mr));
        }
      }

      // Helipad blinking amber approach beacons
      const pulse = (Math.sin(time * 5.2) + 1) * 0.5;
      const hx = this.helipad.x - camX;
      const hy = this.helipad.y - camY;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const bx = Math.round(hx + Math.cos(a) * 68);
        const by = Math.round(hy + Math.sin(a) * 68);
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(bx - 2, by - 2, 5, 5);
        ctx.fillStyle = pulse > 0.45 ? '#ffbe44' : '#7a451a';
        ctx.fillRect(bx - 1, by - 1, 3, 3);
      }
    }

    /* ------------------------------------------------------------------------
       RENDER LAYER 3: 38,000+ Interactive Grass Blades + Twin Rotor Wind Eyes!
       ------------------------------------------------------------------------ */
    updateAndRenderGrass(ctx, camX, camY, viewW, viewH, dt, time, vortices) {
      const minCol = Math.max(0, Math.floor((camX - 24) / CELL_SIZE));
      const maxCol = Math.min(GRID_COLS - 1, Math.floor((camX + viewW + 24) / CELL_SIZE));
      const minRow = Math.max(0, Math.floor((camY - 24) / CELL_SIZE));
      const maxRow = Math.min(GRID_ROWS - 1, Math.floor((camY + viewH + 24) / CELL_SIZE));

      // Curated bold grass palette (root shadow -> sunlit tip)
      const TIP_COLORS = [
        '#5ea35d', // 0 deep lush emerald
        '#86c462', // 1 sunlit bright green
        '#b8d468', // 2 golden meadow grass
        '#dfd278', // 3 sunlit wheat-ochre
        '#cf5934', // 4 autumn vermilion
        '#e6883c', // 5 burnt amber
        '#f2be54', // 6 sunlit autumn gold
        '#fff2c2', // 7 ivory alpine flower
        '#ff6942', // 8 crimson poppy
      ];
      const ROOT_COLORS = [
        '#2d5e3d', '#3b7344', '#568545', '#788547',
        '#6e2e24', '#8c3f26', '#9e622b', '#4d7a45', '#4d7a45',
      ];

      // Bucket draw batches by color index + sunlit wind-flattened glint batch!
      const tipBatches = Array.from({ length: 9 }, () => []);
      const rootBatches = Array.from({ length: 9 }, () => []);
      const windSheenBatch = [];

      const damp = Math.min(1, dt * 11.5);
      const hasVortices = vortices && vortices.length > 0;
      const swCount = this.shockwaves.length;

      for (let row = minRow; row <= maxRow; row++) {
        const rowOff = row * GRID_COLS;
        for (let col = minCol; col <= maxCol; col++) {
          const arr = this.grassCells[rowOff + col];
          if (!arr) continue;
          const len = arr.length;

          for (let i = 0; i < len; i += 7) {
            const gx = arr[i];
            const gy = arr[i + 1];
            const gh = arr[i + 2];
            const cIdx = arr[i + 3] | 0;
            const phase = arr[i + 4];

            // 1) Rolling alpine wind wave across the whole meadow
            const gust = Math.sin(time * 2.4 + gx * 0.017 + gy * 0.011 + phase * 0.3);
            let targetX = 1.6 + gust * 2.4;
            let targetY = gust * 0.7;
            let vortexHit = 0;

            // 2) Twin Counter-Rotating Rotor Downwash Vortices (两个反向风眼!)
            if (hasVortices) {
              for (let v = 0; v < vortices.length; v++) {
                const vor = vortices[v];
                if (vor.strength <= 0.03) continue;
                const dx = gx - vor.x;
                const dy = gy - vor.y;
                const d2 = dx * dx + dy * dy;
                const rMax = vor.radius;
                if (d2 < rMax * rMax && d2 > 1) {
                  const d = Math.sqrt(d2);
                  // Calm eye right at dead center, peaking at the rotor ring wall (r ~ 22px)
                  const eyeRing = d < 12 ? d / 12 : 1;
                  const falloff = (1 - d / rMax);
                  const force = falloff * falloff * eyeRing * vor.strength * 15.5;
                  const nx = dx / d;
                  const ny = dy / d;
                  // Radial outward blast + counter-rotating tangential swirl (vor.dir = -1 CCW or +1 CW)!
                  targetX += (nx * 0.74 - ny * vor.dir * 0.96) * force;
                  targetY += (ny * 0.74 + nx * vor.dir * 0.96) * force;
                  vortexHit = Math.max(vortexHit, force);
                }
              }
            }

            // 3) Explosion & missile shockwaves rippling through grass
            for (let s = 0; s < swCount; s++) {
              const sw = this.shockwaves[s];
              const dx = gx - sw.x;
              const dy = gy - sw.y;
              const d = Math.hypot(dx, dy);
              const band = Math.abs(d - sw.radius);
              if (band < 28 && d > 1) {
                const push = (1 - band / 28) * sw.strength * sw.life * 9.5;
                targetX += (dx / d) * push;
                targetY += (dy / d) * push;
                vortexHit = Math.max(vortexHit, push);
              }
            }

            // Clamp maximum realistic blade bend
            const bLen = Math.hypot(targetX, targetY);
            const maxBend = gh * 1.24;
            if (bLen > maxBend) {
              const sc = maxBend / bLen;
              targetX *= sc;
              targetY *= sc;
            }

            const bx = arr[i + 5] + (targetX - arr[i + 5]) * damp;
            const by = arr[i + 6] + (targetY - arr[i + 6]) * damp;
            arr[i + 5] = bx;
            arr[i + 6] = by;

            const sx = (gx - camX) | 0;
            const sy = (gy - camY) | 0;
            // Flatten vertical height when heavily blown flat by rotor wind eye!
            const flatFactor = Math.max(0.2, 1 - (Math.abs(bx) + Math.abs(by)) / (gh * 1.75));
            const tipX = (sx + bx) | 0;
            const tipY = (sy - gh * flatFactor + by * 0.55) | 0;
            const midX = (sx + bx * 0.45) | 0;
            const midY = (sy - gh * flatFactor * 0.5 + by * 0.25) | 0;

            rootBatches[cIdx].push(sx, sy - 1, midX, midY);
            if (vortexHit > 4.2 && cIdx < 7) {
              windSheenBatch.push(tipX, tipY);
            } else {
              tipBatches[cIdx].push(tipX, tipY);
            }
          }
        }
      }

      // Draw crisp pixel grass roots & stalks
      for (let c = 0; c < 9; c++) {
        const rb = rootBatches[c];
        if (rb.length === 0) continue;
        ctx.fillStyle = ROOT_COLORS[c];
        for (let i = 0; i < rb.length; i += 4) {
          ctx.fillRect(rb[i], rb[i + 1], 1, 2);
          ctx.fillRect(rb[i + 2], rb[i + 3], 1, 2);
        }
      }

      // Draw sunlit bent pixel tips & wildflowers
      for (let c = 0; c < 9; c++) {
        const tb = tipBatches[c];
        if (tb.length === 0) continue;
        ctx.fillStyle = TIP_COLORS[c];
        const isFlower = c >= 7;
        for (let i = 0; i < tb.length; i += 2) {
          ctx.fillRect(tb[i], tb[i + 1], isFlower ? 2 : 1, isFlower ? 2 : 2);
        }
      }

      // Draw sunlit pale-gold shimmer on blades bent flat along the twin rotor wind-eye rings!
      if (windSheenBatch.length > 0) {
        ctx.fillStyle = '#f2e89d';
        for (let i = 0; i < windSheenBatch.length; i += 2) {
          ctx.fillRect(windSheenBatch[i], windSheenBatch[i + 1], 2, 1);
        }
      }
    }

    /* ------------------------------------------------------------------------
       RENDER STACKED 2.5D ARCHITECTURE & TREES (Depth-Sorted!)
       ------------------------------------------------------------------------ */
    getVisibleProps(camX, camY, viewW, viewH) {
      const out = [];
      const pad = 110;
      for (let i = 0; i < this.props.length; i++) {
        const p = this.props[i];
        if (!p.alive) continue;
        if (
          p.x >= camX - pad &&
          p.x <= camX + viewW + pad &&
          p.y >= camY - pad &&
          p.y <= camY + viewH + pad
        ) {
          out.push(p);
        }
      }
      return out;
    }

    renderPropShadow(ctx, p, camX, camY) {
      const sx = p.x - camX;
      const sy = p.y - camY;
      const S = this.sprites;
      const stack = this._stackForProp(p.type);
      if (!stack) return;
      S.drawStackShadow(ctx, stack, sx, sy, {
        angle: p.angle,
        alt: p.type === 'brassRingGate' ? 14 : p.type === 'windTurbine' ? 12 : 6,
        scale: p.scale,
        alpha: 0.28,
        extraX: 4,
        extraY: 3,
      });
    }

    renderPropBody(ctx, p, camX, camY, time) {
      const sx = p.x - camX;
      const sy = p.y - camY;
      const S = this.sprites;
      const stack = this._stackForProp(p.type);
      if (!stack) return;

      S.drawStack(ctx, stack, sx, sy, {
        angle: p.angle,
        alt: 0,
        scale: p.scale,
        sliceStep: p.type === 'brassRingGate' ? 1.45 : p.type === 'monolithPillar' ? 1.35 : 1.15,
        roll: p.swayX || 0,
        pitch: p.swayY || 0,
      });

      // Animated rotating radar dish on Control Tower
      if (p.type === 'controlTower') {
        const topY = sy - 18 * 1.15;
        ctx.save();
        ctx.translate(Math.round(sx), Math.round(topY - 2));
        ctx.rotate(time * 2.2);
        ctx.fillStyle = '#f2e8d0';
        ctx.fillRect(-8, -1, 16, 2);
        ctx.fillStyle = '#e65532';
        ctx.fillRect(6, -2, 3, 4);
        ctx.restore();
      }

      // Giant slowly turning 3-blade Wind Turbine rotor!
      if (p.type === 'windTurbine') {
        const hubX = sx + 5;
        const hubY = sy - 22 * 1.15 - 1;
        // Sweeping ground shadow of turbine blades
        ctx.save();
        ctx.translate(Math.round(sx + 24), Math.round(sy + 14));
        ctx.scale(1, 0.55);
        ctx.rotate(p.spin);
        ctx.fillStyle = 'rgba(13, 22, 38, 0.22)';
        for (let b = 0; b < 3; b++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.fillRect(0, -2, 32, 3);
        }
        ctx.restore();

        // Crisp sunlit pixel turbine blades
        ctx.save();
        ctx.translate(Math.round(hubX), Math.round(hubY));
        ctx.rotate(p.spin);
        for (let b = 0; b < 3; b++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.fillStyle = '#f2ead8';
          ctx.fillRect(0, -1, 29, 3);
          ctx.fillStyle = '#df5431';
          ctx.fillRect(23, -1, 6, 3);
        }
        ctx.fillStyle = '#d9a441';
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    }

    _stackForProp(type) {
      const S = this.sprites;
      switch (type) {
        case 'pineGreen': return S.pineGreen;
        case 'pineSnow': return S.pineSnow;
        case 'pineAutumn': return S.pineAutumn;
        case 'controlTower': return S.controlTower;
        case 'hangar': return S.hangar;
        case 'monolithPillar': return S.monolithPillar;
        case 'brassRingGate': return S.brassRingGate;
        case 'windTurbine': return S.windTurbineMast;
        case 'fuelSilo': return S.fuelSilo;
        default: return null;
      }
    }

    renderAtmosphericMotes(ctx, camX, camY, viewW, viewH) {
      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        const sx = m.x - camX;
        const sy = m.y - camY;
        if (sx < -4 || sx > viewW + 4 || sy < -4 || sy > viewH + 4) continue;
        if (m.y < 680) {
          ctx.fillStyle = 'rgba(240, 250, 255, 0.78)'; // Glacial snow flake
        } else if (m.x > 1340) {
          ctx.fillStyle = 'rgba(245, 160, 74, 0.78)'; // Autumn ember leaf
        } else {
          ctx.fillStyle = 'rgba(255, 244, 198, 0.65)'; // Sunlit meadow pollen
        }
        ctx.fillRect(sx | 0, sy | 0, m.size, m.size);
      }
    }
  }

  global.SkyWorld = SkyWorld;
  global.WORLD_CONST = { WORLD_W, WORLD_H, T_ABYSS, T_WATER, T_BRIDGE, T_PAD };
})(window);
