/* ==========================================================================
   GALEFALCON: SKY-CHASM — v2 Solarpunk Future Sky-Ark World Engine
   - Winding boulder-lined turquoise river beside the Sakura Wind-Plains
   - 52,000+ dense wind-reactive grass blades with deep shaded vortex basins
     + sunlit lime-gold crest rings under twin counter-rotating rotor wind eyes
   - Overlapping twin concentric pixel-art water ripples over rivers & lakes
   - Persistent snow tank tracks & charred craters, animated windsocks,
     sakura trees shedding petals, bio-domes, weather spires, & solar arrays
   ========================================================================== */
(function (global) {
  'use strict';

  const WORLD_W = 2200;
  const WORLD_H = 1760;
  const CELL_SIZE = 64;
  const GRID_COLS = Math.ceil(WORLD_W / CELL_SIZE);
  const GRID_ROWS = Math.ceil(WORLD_H / CELL_SIZE);

  const T_ABYSS = 0;
  const T_CLIFF = 1;
  const T_MEADOW = 2;
  const T_AUTUMN = 3;
  const T_SNOW = 4;
  const T_WATER = 5;
  const T_BRIDGE = 6;
  const T_PAD = 7;
  const T_PLAZA = 8;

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
      this.lake = { x: 1040, y: 410, rx: 220, ry: 120 };
      this.sanctuary = { x: 1750, y: 980 };
      this.bioDistrict = { x: 560, y: 1320 };

      this.terrainMask = new Uint8Array(WORLD_W * WORLD_H);
      this.baseTerrainCanvas = document.createElement('canvas');
      this.baseTerrainCanvas.width = WORLD_W;
      this.baseTerrainCanvas.height = WORLD_H;

      this.terrainCanvas = document.createElement('canvas');
      this.terrainCanvas.width = WORLD_W;
      this.terrainCanvas.height = WORLD_H;
      this.terrainCtx = this.terrainCanvas.getContext('2d');
      this.terrainCtx.imageSmoothingEnabled = false;

      this.minimapCanvas = document.createElement('canvas');
      this.minimapCanvas.width = 148;
      this.minimapCanvas.height = 128;

      this.props = [];
      this.waterfalls = [];
      this.windsocks = [];
      this.weatherSpires = [];
      this.turbines = [];
      this.cloudsDeep = [];
      this.cloudsMid = [];
      this.distantSpires = [];
      this.ambientMotes = [];
      this.shockwaves = [];
      this.waterRipples = [];
      this._rippleEmitCd = 0;

      this.grassCells = new Array(GRID_COLS * GRID_ROWS);
      this.grassCount = 0;

      this._buildTerrain();
      this._buildPropsAndLandmarks();
      this._buildGrassField();
      this._buildSkyAtmosphere();
      this._bakeMinimap();
    }

    resetDecals() {
      this.terrainCtx.clearRect(0, 0, WORLD_W, WORLD_H);
      this.terrainCtx.drawImage(this.baseTerrainCanvas, 0, 0);
      this.waterRipples = [];
      this.shockwaves = [];
    }

    // Winding scenic turquoise creek curving right past the Sakura Wind-Plains!
    _meadowRiverX(y) {
      return 845 + Math.sin(y * 0.0085) * 62 + Math.cos(y * 0.019) * 18;
    }

    _classifyLand(x, y) {
      const n1 = fbm(x * 0.0042, y * 0.0042);
      const n2 = fbm(x * 0.011 + 31, y * 0.011 + 12);

      // Central Abyssal Chasm slicing upward from the south
      const chasmCenterX = 1255 + Math.sin(y * 0.0048) * 108 + (n1 - 0.5) * 85;
      const chasmHalfW = y > 690 ? 112 + (y - 690) * 0.14 + (n2 - 0.5) * 34 : -10;
      const inChasm = y > 685 && Math.abs(x - chasmCenterX) < chasmHalfW;

      // Two futuristic Titanium-Brass Maglev Sky-Bridges spanning the chasm
      const onUpperBridge =
        y >= 888 && y <= 954 && x >= chasmCenterX - chasmHalfW - 44 && x <= chasmCenterX + chasmHalfW + 44;
      const onLowerBridge =
        y >= 1226 && y <= 1286 && x >= chasmCenterX - chasmHalfW - 40 && x <= chasmCenterX + chasmHalfW + 40;
      if (onUpperBridge || onLowerBridge) return T_BRIDGE;
      if (inChasm) return T_ABYSS;

      // Floating Archipelago Plateau Lobes
      const dWest = Math.hypot((x - 660) / 555, (y - 1045) / 500);
      const dNorth = Math.hypot((x - 1080) / 710, (y - 430) / 340);
      const dEast = Math.hypot((x - 1720) / 455, (y - 1005) / 480);

      const landField = Math.min(dWest, dNorth, dEast) + (n1 - 0.5) * 0.32 + (n2 - 0.5) * 0.1;
      if (landField > 0.96) return T_ABYSS;

      // 1) Northern Glacial Mirror Lake
      const dLake = Math.hypot((x - this.lake.x) / this.lake.rx, (y - this.lake.y) / this.lake.ry) + (n2 - 0.5) * 0.2;
      if (dLake < 0.92) return T_WATER;

      // 2) Chasm-feeder waterfall river (from Lake south-east into the chasm)
      const chasmRiverX = 1215 + Math.sin(y * 0.015) * 24;
      if (y > 495 && y < 745 && Math.abs(x - chasmRiverX) < 28 + (n2 - 0.5) * 10) {
        return T_WATER;
      }

      // 3) Scenic Boulder-Lined Sakura Meadow River winding RIGHT beside the Aerodrome!
      //    Lets player hover immediately over crystal water to trigger twin concentric ripple rings!
      const meadowRx = this._meadowRiverX(y);
      if (y > 510 && y < 1495 && Math.abs(x - meadowRx) < 38 + (n2 - 0.5) * 12) {
        // Small foot/maglev stone bridge crossing the meadow river toward the chasm viaduct
        if (y >= 904 && y <= 940) return T_BRIDGE;
        return T_WATER;
      }

      // Magnetic Hex-Deck Aerodrome Pad (West-Center)
      const dPad = Math.hypot(x - this.helipad.x, y - this.helipad.y);
      if (dPad < 82) return T_PAD;
      if (x > this.helipad.x - 165 && x < this.helipad.x - 74 && Math.abs(y - this.helipad.y) < 58) {
        return T_PAD;
      }

      // Future Hydroponic Bio-Dome Plaza (Southwest)
      if (Math.hypot(x - this.bioDistrict.x, y - this.bioDistrict.y) < 110) return T_PLAZA;

      // Eastern Orbital Ring-Gate & Weather-Spire Sanctuary Plaza
      if (Math.hypot(x - this.sanctuary.x, y - this.sanctuary.y) < 122) return T_PLAZA;
      if (Math.abs(y - 920) < 30 && x > 1385 && x < 1750) return T_PLAZA;

      const snowBoundary = 685 + (n1 - 0.5) * 130 + (x - 1080) * 0.08;
      if (y < snowBoundary) return T_SNOW;
      if (x > chasmCenterX) return T_AUTUMN;
      return T_MEADOW;
    }

    _buildTerrain() {
      const ctx = this.baseTerrainCanvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const img = ctx.createImageData(WORLD_W, WORLD_H);
      const buf = new Uint32Array(img.data.buffer);
      const mask = this.terrainMask;

      for (let y = 0; y < WORLD_H; y++) {
        const row = y * WORLD_W;
        for (let x = 0; x < WORLD_W; x++) {
          mask[row + x] = this._classifyLand(x, y);
        }
      }

      // Extrude sheer 82px stratified cliff faces below island edges
      const CLIFF_DEPTH = 82;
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

      // Rich vibrant pixel palette inspired by Reference #1, #2, #3!
      const C_MEADOW = [
        packABGR(38, 96, 62),    // rich deep forest emerald
        packABGR(56, 128, 66),   // vibrant meadow green
        packABGR(88, 162, 70),   // sunlit spring grass
        packABGR(132, 188, 72),  // sunlit chartreuse highlight
        packABGR(174, 206, 84),  // golden-lime meadow crest
      ];
      const C_AUTUMN = [
        packABGR(82, 46, 54),    // twilight plum-umber shadow
        packABGR(132, 62, 52),   // terracotta rust
        packABGR(178, 88, 52),   // vivid vermilion ochre
        packABGR(214, 132, 62),  // warm amber
        packABGR(238, 182, 92),  // sunlit gold
      ];
      const C_SNOW = [
        packABGR(142, 170, 198), // glacier shadow blue
        packABGR(182, 206, 226), // crisp alpine frost
        packABGR(216, 232, 244), // bright winter snow
        packABGR(240, 248, 255), // sunlit snow highlight
      ];
      const C_WATER = [
        packABGR(16, 78, 118),   // deep cobalt river trough
        packABGR(24, 110, 152),  // rich cerulean stream
        packABGR(44, 148, 184),  // sparkling turquoise
        packABGR(118, 214, 232), // shallow shoreline foam
      ];

      const C_CLIFF_DARK = packABGR(32, 40, 58);
      const C_CLIFF_MID = packABGR(56, 67, 88);
      const C_CLIFF_LIT = packABGR(94, 105, 124);
      const C_CLIFF_RIM = packABGR(142, 148, 156);
      const C_CLIFF_ICE = packABGR(134, 174, 202);
      const C_PAD_BASE = packABGR(60, 70, 84);
      const C_PAD_LIT = packABGR(78, 88, 104);
      const C_PLAZA_BASE = packABGR(118, 122, 128);
      const C_PLAZA_LIT = packABGR(154, 156, 154);
      const C_PLAZA_GRID = packABGR(66, 76, 92);
      const C_BRIDGE_DECK = packABGR(128, 134, 140);
      const C_BRIDGE_CYAN = packABGR(82, 224, 240);
      const C_BRIDGE_BRASS = packABGR(214, 162, 68);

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
          const n = fbm(x * 0.015, y * 0.015);
          const micro = hash2(x, y);
          const fine = hash2(x >> 1, y >> 1);

          if (t === T_CLIFF) {
            const rawD = cliffDist[idx];
            const isSnowCliff = rawD >= 128;
            const d = rawD & 127;
            const strata = Math.sin(d * 0.34 + n * 4.5);
            const fade = Math.max(0, 1 - d / 78);
            const alpha = Math.min(255, Math.floor(fade * 360));
            let col;
            if (d < 4) col = isSnowCliff ? C_CLIFF_ICE : C_CLIFF_RIM;
            else if (strata > 0.32 && fine > 0.28) col = isSnowCliff && d < 32 ? C_CLIFF_ICE : C_CLIFF_LIT;
            else if (strata > -0.25) col = C_CLIFF_MID;
            else col = C_CLIFF_DARK;
            buf[idx] = (col & 0x00ffffff) | (alpha << 24);
            continue;
          }

          const isRim =
            (y > 2 && mask[(y - 2) * WORLD_W + x] === T_ABYSS) ||
            (x > 2 && mask[row + x - 2] === T_ABYSS);

          if (t === T_MEADOW) {
            // Crisp pixel-dithered textured turf floor!
            const elev = Math.floor(n * 4.3 + bayer * 0.62 + (micro - 0.5) * 0.28);
            const ci = Math.max(0, Math.min(C_MEADOW.length - 1, elev));
            buf[idx] = isRim ? C_MEADOW[4] : C_MEADOW[ci];
          } else if (t === T_AUTUMN) {
            const elev = Math.floor(n * 4.3 + bayer * 0.62 + (micro - 0.5) * 0.25);
            const ci = Math.max(0, Math.min(C_AUTUMN.length - 1, elev));
            buf[idx] = isRim ? C_AUTUMN[4] : C_AUTUMN[ci];
          } else if (t === T_SNOW) {
            // Crisp wind-swept snowdrifts with tiny blue-slate pebble flecks (Reference #3!)
            const drift = Math.sin(x * 0.025 + y * 0.018 + n * 3.5) * 0.35;
            const elev = Math.floor((n + drift) * 3.2 + bayer * 0.55);
            const ci = Math.max(0, Math.min(C_SNOW.length - 1, elev));
            buf[idx] = isRim ? C_SNOW[3] : C_SNOW[ci];
          } else if (t === T_WATER) {
            const shore =
              (y > 4 && mask[(y - 4) * WORLD_W + x] !== T_WATER) ||
              (y < WORLD_H - 4 && mask[(y + 4) * WORLD_W + x] !== T_WATER) ||
              (x > 4 && mask[row + x - 4] !== T_WATER) ||
              (x < WORLD_W - 4 && mask[row + x + 4] !== T_WATER);
            if (shore) {
              buf[idx] = fine > 0.35 ? C_WATER[3] : C_WATER[2];
            } else {
              const streak = Math.sin(x * 0.08 + y * 0.04 + n * 5) * 0.35;
              const wi = Math.max(0, Math.min(2, Math.floor((n + streak) * 2.8 + bayer * 0.45)));
              buf[idx] = C_WATER[wi];
            }
          } else if (t === T_PAD) {
            // Futuristic hexagonal / paneled titanium landing deck
            const panel = x % 14 === 0 || y % 14 === 0;
            buf[idx] = panel ? C_CLIFF_DARK : (fine > 0.5 ? C_PAD_LIT : C_PAD_BASE);
          } else if (t === T_PLAZA) {
            const tile = x % 16 === 0 || y % 16 === 0;
            buf[idx] = tile ? C_PLAZA_GRID : (fine > 0.45 ? C_PLAZA_LIT : C_PLAZA_BASE);
          } else if (t === T_BRIDGE) {
            const edge =
              (y > 3 && mask[(y - 3) * WORLD_W + x] !== T_BRIDGE) ||
              (y < WORLD_H - 3 && mask[(y + 3) * WORLD_W + x] !== T_BRIDGE);
            if (edge) buf[idx] = C_BRIDGE_BRASS;
            else if (Math.abs((y % 32) - 16) <= 1 && x % 12 < 7) buf[idx] = C_BRIDGE_CYAN;
            else if (x % 20 < 2) buf[idx] = C_PLAZA_GRID;
            else buf[idx] = fine > 0.5 ? C_BRIDGE_DECK : C_PLAZA_BASE;
          }
        }
      }

      ctx.putImageData(img, 0, 0);
      this._paintSurfaceDetails(ctx);
      this.terrainCtx.drawImage(this.baseTerrainCanvas, 0, 0);
    }

    _paintSurfaceDetails(ctx) {
      // 1) Futuristic Magnetic VTOL Helipad with cyan energy ring & vermilion launch guides
      const px = this.helipad.x;
      const py = this.helipad.y;
      ctx.save();
      ctx.strokeStyle = '#4ee8f5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 68, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#f2b749';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.arc(px, py, 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Futuristic tactical "H" emblem with cyan center crosshairs
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(px - 18, py - 22, 6, 44);
      ctx.fillRect(px + 12, py - 22, 6, 44);
      ctx.fillRect(px - 18, py - 4, 36, 8);
      ctx.fillStyle = '#5cf2ff';
      ctx.fillRect(px - 4, py - 2, 8, 4);

      // Vermilion blast chevrons on apron
      ctx.fillStyle = '#ef542b';
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(px - 148, py + i * 20 - 4, 18, 6);
      }
      ctx.restore();

      // 2) Bio-Dome District glowing cyan conduit ring (Southwest)
      const bx = this.bioDistrict.x;
      const by = this.bioDistrict.y;
      ctx.save();
      ctx.strokeStyle = '#4adce8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, 84, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#dfa540';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 3) Eastern Orbital Ring-Gate & Weather-Spire Mandala
      const sx = this.sanctuary.x;
      const sy = this.sanctuary.y;
      ctx.save();
      ctx.strokeStyle = '#dfa540';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, 102, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#4fdde8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 66, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(a) * 26, sy + Math.sin(a) * 26);
        ctx.lineTo(sx + Math.cos(a) * 100, sy + Math.sin(a) * 100);
        ctx.strokeStyle = i % 2 === 0 ? '#dfa540' : '#58eaf5';
        ctx.lineWidth = i % 2 === 0 ? 3 : 2;
        ctx.stroke();
      }
      ctx.fillStyle = '#5eeef8';
      ctx.beginPath();
      ctx.arc(sx, sy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Stamp persistent dark blue-slate tank tread tracks onto snow/ground (Reference #3!)
    stampTreadTrack(x, y, angle) {
      const t = this.getTerrainAt(x, y);
      if (t !== T_SNOW && t !== T_MEADOW && t !== T_AUTUMN) return;
      const perpX = -Math.sin(angle);
      const perpY = Math.cos(angle);
      this.terrainCtx.fillStyle =
        t === T_SNOW ? 'rgba(98, 126, 158, 0.52)' : 'rgba(34, 46, 38, 0.34)';
      for (const side of [-8.5, 8.5]) {
        const tx = Math.round(x + perpX * side);
        const ty = Math.round(y + perpY * side);
        this.terrainCtx.fillRect(tx - 1, ty - 1, 3, 3);
      }
    }

    // Stamp persistent blackened explosion crater onto ground (Reference #3!)
    stampScorchCrater(x, y, radius = 18) {
      const t = this.getTerrainAt(x, y);
      if (t === T_ABYSS || t === T_CLIFF || t === T_WATER) return;
      const c = this.terrainCtx;
      c.save();
      c.fillStyle = 'rgba(28, 22, 24, 0.55)';
      c.beginPath();
      c.ellipse(Math.round(x), Math.round(y), radius, radius * 0.72, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(18, 14, 16, 0.65)';
      c.beginPath();
      c.ellipse(Math.round(x), Math.round(y), radius * 0.55, radius * 0.4, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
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
        if (type === 'weatherSpire') this.weatherSpires.push(prop);
        return prop;
      };

      // --- 1. Aerodrome & Animated Airfield Windsocks (West-Center) ---
      addProp('controlTower', this.helipad.x - 115, this.helipad.y - 78, { radius: 18 });
      addProp('hangar', this.helipad.x - 135, this.helipad.y + 42, { radius: 26 });
      addProp('hangar', this.helipad.x - 135, this.helipad.y - 14, { radius: 26 });
      addProp('fuelSilo', this.helipad.x - 74, this.helipad.y + 92, { destructible: true, hp: 35, radius: 12 });
      addProp('fuelSilo', this.helipad.x - 42, this.helipad.y + 104, { destructible: true, hp: 35, radius: 12 });

      // Animated Red-and-White Airfield Windsocks (Reference #2!)
      this.windsocks = [
        { x: this.helipad.x + 86, y: this.helipad.y - 54, dir: 0.2, whip: 0.4 },
        { x: this.helipad.x - 86, y: this.helipad.y + 72, dir: 0.2, whip: 0.4 },
        { x: 1080, y: 605, dir: 0.3, whip: 0.4 }, // Snow valley windsock (Reference #3!)
      ];

      // --- 2. Hydroponic Bio-Dome Ecological Conservatory District (Southwest!) ---
      addProp('bioDome', this.bioDistrict.x, this.bioDistrict.y, { scale: 1.05, radius: 26 });
      addProp('bioDome', this.bioDistrict.x - 86, this.bioDistrict.y - 52, { scale: 0.82, radius: 20 });
      addProp('bioDome', this.bioDistrict.x + 84, this.bioDistrict.y + 48, { scale: 0.82, radius: 20 });
      addProp('solarArray', this.bioDistrict.x - 135, this.bioDistrict.y + 24, { radius: 14 });
      addProp('solarArray', this.bioDistrict.x - 102, this.bioDistrict.y + 76, { radius: 14 });
      addProp('solarArray', this.bioDistrict.x + 128, this.bioDistrict.y - 18, { radius: 14 });
      addProp('etherFern', this.bioDistrict.x + 22, this.bioDistrict.y - 96, { scale: 1.05, radius: 12 });
      addProp('etherFern', this.bioDistrict.x - 44, this.bioDistrict.y + 104, { scale: 0.95, radius: 12 });

      // --- 3. Futuristic Atmospheric Weather-Harvester Spires & Orbital Ring-Gates (East!) ---
      addProp('brassRingGate', 1490, 920, { angle: Math.PI / 2, scale: 1.05, radius: 10 });
      addProp('brassRingGate', 1625, 920, { angle: Math.PI / 2, scale: 1.05, radius: 10 });
      addProp('brassRingGate', 1750, 840, { angle: 0, scale: 1.1, radius: 10 });
      addProp('weatherSpire', 1885, 860, { scale: 1.08, radius: 18 });
      addProp('weatherSpire', 1885, 1110, { scale: 1.08, radius: 18 });
      addProp('bioDome', 1650, 1190, { scale: 0.88, radius: 22 });
      addProp('solarArray', 1530, 1185, { radius: 14 });
      addProp('solarArray', 1580, 1245, { radius: 14 });

      // Ancient-Future Monolith Pylons & Crystal Clusters
      const monoliths = [
        [1865, 985], [1750, 1120], [1645, 1085],
        [910, 310], [1245, 310], [1425, 445], [775, 535],
        [1075, 920], [1085, 1256], [1435, 1256],
      ];
      for (const [mx, my] of monoliths) {
        if (this.isSolidLand(mx, my)) addProp('monolithPillar', mx, my, { radius: 14 });
      }

      const crystals = [
        [1700, 920], [1805, 920], [1750, 1060], [640, 1265],
        [490, 1230], [1165, 520], [935, 530], [1455, 760],
      ];
      for (const [cx, cy] of crystals) {
        if (this.isSolidLand(cx, cy)) addProp('crystalCluster', cx, cy, { radius: 10 });
      }

      // Giant Spinning Wind-Turbines overlooking cliffs
      const turbineCoords = [
        [390, 860], [470, 725], [745, 1385],
        [1945, 785], [1965, 1140], [1640, 1345],
        [760, 340], [1465, 355],
      ];
      for (const [tx, ty] of turbineCoords) {
        if (this.isSolidLand(tx, ty)) addProp('windTurbine', tx, ty, { radius: 12 });
      }

      // Volatile Fuel Silos
      const siloCoords = [
        [1520, 1045], [1548, 1062], [1820, 1190], [1852, 1198],
        [960, 625], [992, 632], [1375, 605], [725, 1195],
      ];
      for (const [fx, fy] of siloCoords) {
        if (this.isSolidLand(fx, fy)) addProp('fuelSilo', fx, fy, { destructible: true, hp: 32, radius: 12 });
      }

      // --- 4. Mossy Granite River Boulders lining the Sakura Meadow River (Reference #1 & #2!) ---
      for (let ry = 540; ry <= 1455; ry += 34) {
        const cx = this._meadowRiverX(ry);
        for (const side of [-1, 1]) {
          const bx = cx + side * (36 + (hash2(ry, side + 9) - 0.5) * 14);
          const by = ry + (hash2(ry + 3, side + 2) - 0.5) * 14;
          const t = this.getTerrainAt(bx, by);
          if (t !== T_BRIDGE && t !== T_ABYSS && t !== T_CLIFF) {
            addProp('mossBoulder', bx, by, { scale: 0.8 + hash2(ry, side + 19) * 0.45, radius: 8 });
          }
        }
      }

      // --- 5. Iconic Lush Crystalline Sakura Grove right around the Aerodrome & River! ---
      const heroSakuras = [
        [525, 920], [565, 860], [670, 865], [745, 895], [775, 970],
        [765, 1125], [515, 1135], [470, 1055], [945, 995], [965, 1095],
        [925, 845], [970, 1190], [690, 1215], [440, 955],
      ];
      for (const [sx, sy] of heroSakuras) {
        if (this.isSolidLand(sx, sy)) {
          addProp('sakuraTree', sx, sy, { scale: 0.9 + hash2(sx, sy) * 0.3, radius: 12 });
        }
      }

      // --- 6. Diverse Procedural Multi-Biome Forests (Sakura, Glacier Pines, Ether-Ferns, Autumn Pines!) ---
      let seed = 2026;
      const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967295;
      };

      for (let i = 0; i < 460; i++) {
        const tx = 160 + rand() * (WORLD_W - 320);
        const ty = 140 + rand() * (WORLD_H - 290);
        const t = this.getTerrainAt(tx, ty);
        if (t !== T_MEADOW && t !== T_SNOW && t !== T_AUTUMN) continue;

        // Keep open meadow showcase ring around the helipad for dramatic twin wind-eyes!
        if (Math.hypot(tx - this.helipad.x, ty - this.helipad.y) < 165) continue;
        if (Math.hypot(tx - this.sanctuary.x, ty - this.sanctuary.y) < 155) continue;
        if (Math.hypot(tx - this.bioDistrict.x, ty - this.bioDistrict.y) < 135) continue;
        if (Math.abs(ty - 920) < 62 && tx > 1350 && tx < 1760) continue;

        const cluster = fbm(tx * 0.009 + 7, ty * 0.009 + 3);
        if (cluster < 0.45) continue;

        let tooClose = false;
        for (let j = 0; j < this.props.length; j++) {
          const p = this.props[j];
          if (Math.hypot(p.x - tx, p.y - ty) < 30) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        let treeType;
        const r = rand();
        if (t === T_SNOW) {
          treeType = r < 0.14 ? 'crystalCluster' : 'pineSnow';
        } else if (t === T_AUTUMN) {
          treeType = r < 0.32 ? 'etherFern' : r < 0.55 ? 'sakuraTree' : 'pineAutumn';
        } else {
          treeType = r < 0.34 ? 'sakuraTree' : r < 0.44 ? 'etherFern' : 'pineGreen';
        }
        addProp(treeType, tx, ty, { scale: 0.85 + rand() * 0.38, radius: 11 });
      }

      // --- 7. Cascading Sky-Waterfalls pouring off cliffs into the cloud sea ---
      this.waterfalls = [
        { x: 1215, y: 722, width: 42, height: 160, speed: 98 },
        { x: this._meadowRiverX(1485), y: 1475, width: 48, height: 140, speed: 92 },
        { x: 1895, y: 1385, width: 24, height: 122, speed: 82 },
        { x: 1360, y: 745, width: 22, height: 118, speed: 88 },
      ];
    }

    /* ------------------------------------------------------------------------
       52,000+ ULTRA-DENSE WIND-REACTIVE GRASS BLADES IN SPATIAL BUCKETS
       ------------------------------------------------------------------------ */
    _buildGrassField() {
      const tempBuckets = Array.from({ length: GRID_COLS * GRID_ROWS }, () => []);
      let seed = 9001;
      const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967295;
      };

      const TARGET_ATTEMPTS = 135000;
      for (let i = 0; i < TARGET_ATTEMPTS; i++) {
        const x = 130 + rand() * (WORLD_W - 260);
        const y = 130 + rand() * (WORLD_H - 260);
        const t = this.getTerrainAt(x, y);
        if (t !== T_MEADOW && t !== T_AUTUMN && t !== T_SNOW) continue;

        // Sparse frosty winter sedge tufts on snow (Reference #3!)
        if (t === T_SNOW && rand() > 0.14) continue;

        const dPad = Math.hypot(x - this.helipad.x, y - this.helipad.y);
        if (dPad < 84) continue;

        // Extra-lush dense carpet around the Aerodrome & Sakura River!
        const nearHero = dPad < 380;
        if (!nearHero && t !== T_SNOW && rand() < 0.28) continue;

        const cx = Math.floor(x / CELL_SIZE);
        const cy = Math.floor(y / CELL_SIZE);
        const cellIdx = cy * GRID_COLS + cx;

        let cIdx;
        const r = rand();
        if (t === T_SNOW) {
          cIdx = r < 0.22 ? 8 : 9; // Frosty red winter berry / pale snow-grass reed
        } else if (t === T_MEADOW) {
          if (r < 0.04) cIdx = 7;       // glowing lavender-blue wildflower (Reference #1/#2!)
          else if (r < 0.07) cIdx = 8;  // sunlit yellow/coral blossom
          else cIdx = Math.floor(rand() * 4);
        } else {
          if (r < 0.05) cIdx = 7;
          else cIdx = 4 + Math.floor(rand() * 3);
        }

        const height = t === T_SNOW ? 3.5 + rand() * 3.0 : 5.0 + rand() * 4.6;
        const phase = rand() * Math.PI * 2;
        tempBuckets[cellIdx].push(x, y, height, cIdx, phase);
        this.grassCount++;
      }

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
      for (let i = 0; i < 36; i++) {
        this.cloudsMid.push({
          x: Math.random() * 1800,
          y: Math.random() * 1300,
          rx: 42 + Math.random() * 72,
          ry: 16 + Math.random() * 24,
          speed: 9 + Math.random() * 11,
        });
      }
      for (let i = 0; i < 14; i++) {
        this.distantSpires.push({
          x: Math.random() * 1300,
          y: Math.random() * 950,
          w: 22 + Math.random() * 44,
          h: 36 + Math.random() * 68,
        });
      }
      for (let i = 0; i < 110; i++) {
        this.ambientMotes.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          vx: 14 + Math.random() * 24,
          vy: 6 + Math.random() * 14,
          size: Math.random() < 0.4 ? 2 : 1,
          phase: Math.random() * Math.PI * 2,
          kind: Math.random() < 0.45 ? 'petal' : 'mote',
        });
      }
    }

    _bakeMinimap() {
      const mctx = this.minimapCanvas.getContext('2d');
      mctx.imageSmoothingEnabled = false;
      mctx.fillStyle = '#0f1c2e';
      mctx.fillRect(0, 0, 148, 128);
      mctx.drawImage(this.baseTerrainCanvas, 0, 0, WORLD_W, WORLD_H, 0, 0, 148, 128);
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
      if (t === T_BRIDGE) return '磁浮云桥';
      if (t === T_ABYSS || t === T_CLIFF) return '万丈云渊';
      if (t === T_WATER) return y < 600 ? '镜面霜湖' : '晶樱碧溪';
      if (t === T_PAD) return '岚隼磁浮坪';
      if (Math.hypot(x - this.bioDistrict.x, y - this.bioDistrict.y) < 185) return '生态穹顶区';
      if (t === T_SNOW || y < 650) return '冰脊霜谷';
      if (x > 1360) return '天穹气象圣殿';
      return '晶樱风原';
    }

    addShockwave(x, y, radius, strength) {
      this.shockwaves.push({ x, y, radius: 10, maxRadius: radius, strength, life: 1 });
      if (this.getTerrainAt(x, y) === T_WATER) {
        this.waterRipples.push({
          x,
          y,
          r: 6,
          maxR: radius * 0.9,
          life: 1.0,
          maxLife: 1.0,
          seed: Math.random() * 10,
        });
      }
    }

    update(dt, time, vortices, spawnPetalCb) {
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
      for (let i = 0; i < this.turbines.length; i++) {
        this.turbines[i].spin += dt * (1.2 + (i % 3) * 0.22);
      }

      // Update animated airfield windsocks reacting dynamically to rotor wash!
      for (let i = 0; i < this.windsocks.length; i++) {
        const ws = this.windsocks[i];
        let vx = 14 + Math.sin(time * 2.5 + i) * 5;
        let vy = Math.cos(time * 1.9 + i) * 3;
        for (let v = 0; v < vortices.length; v++) {
          const vor = vortices[v];
          const dx = ws.x - vor.x;
          const dy = ws.y - vor.y;
          const d = Math.hypot(dx, dy);
          if (d < vor.radius * 2.2 && d > 1) {
            const f = (1 - d / (vor.radius * 2.2)) * vor.strength * 95;
            vx += (dx / d) * f;
            vy += (dy / d) * f;
          }
        }
        const targetDir = Math.atan2(vy, vx);
        const diff = ((targetDir - ws.dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        ws.dir += diff * Math.min(1, dt * 8);
        ws.whip = Math.min(1.4, Math.hypot(vx, vy) / 42);
      }

      // Emit overlapping concentric water ripples under BOTH rotors whenever over water (Reference #1!)
      this._rippleEmitCd -= dt;
      if (this._rippleEmitCd <= 0 && vortices && vortices.length > 0) {
        this._rippleEmitCd = 0.095;
        for (let v = 0; v < vortices.length; v++) {
          const vor = vortices[v];
          if (vor.strength < 0.25) continue;
          if (this.getTerrainAt(vor.x, vor.y) === T_WATER) {
            this.waterRipples.push({
              x: vor.x + (Math.random() - 0.5) * 4,
              y: vor.y + (Math.random() - 0.5) * 4,
              r: 4,
              maxR: 34 + vor.strength * 38,
              life: 0.95,
              maxLife: 0.95,
              seed: Math.random() * 6.28,
            });
          }
        }
      }

      for (let i = this.waterRipples.length - 1; i >= 0; i--) {
        const wr = this.waterRipples[i];
        wr.life -= dt;
        const p = 1 - wr.life / wr.maxLife;
        wr.r = 4 + (wr.maxR - 4) * Math.pow(p, 0.72);
        if (wr.life <= 0) this.waterRipples.splice(i, 1);
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 8) + dt * 95;
        sw.life -= dt * 2.2;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }

      // Tree sway + Sakura trees shed swirling pink petals when rotor wash passes!
      for (let i = 0; i < this.props.length; i++) {
        const p = this.props[i];
        const isTree =
          p.type === 'pineGreen' ||
          p.type === 'pineSnow' ||
          p.type === 'pineAutumn' ||
          p.type === 'sakuraTree' ||
          p.type === 'etherFern';
        if (!isTree) continue;

        let tx = Math.sin(time * 2.0 + p.phase + p.x * 0.01) * 1.4;
        let ty = Math.cos(time * 1.4 + p.phase) * 0.7;
        for (let v = 0; v < vortices.length; v++) {
          const vor = vortices[v];
          if (vor.strength <= 0.02) continue;
          const dx = p.x - vor.x;
          const dy = p.y - vor.y;
          const d2 = dx * dx + dy * dy;
          const rMax = vor.radius * 1.35;
          if (d2 < rMax * rMax && d2 > 4) {
            const d = Math.sqrt(d2);
            const falloff = (1 - d / rMax) * vor.strength;
            const nx = dx / d;
            const ny = dy / d;
            tx += (nx * 4.5 - ny * vor.dir * 3.2) * falloff;
            ty += (ny * 4.5 + nx * vor.dir * 3.2) * falloff;
            if (p.type === 'sakuraTree' && spawnPetalCb && Math.random() < falloff * 0.25) {
              spawnPetalCb(p.x + (Math.random() - 0.5) * 18, p.y + (Math.random() - 0.5) * 18, nx * 42, ny * 42);
            }
          }
        }
        p.swayX += (tx - p.swayX) * Math.min(1, dt * 8);
        p.swayY += (ty - p.swayY) * Math.min(1, dt * 8);
      }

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
      const grad = ctx.createLinearGradient(0, 0, 0, viewH);
      grad.addColorStop(0, '#182c47');
      grad.addColorStop(0.45, '#294c6b');
      grad.addColorStop(0.82, '#5a8098');
      grad.addColorStop(1, '#d1ad8a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewW, viewH);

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

      for (let i = 0; i < this.cloudsDeep.length; i++) {
        const c = this.cloudsDeep[i];
        const sx = ((c.x - camX * 0.32) % (viewW + 320) + (viewW + 320)) % (viewW + 320) - 160;
        const sy = ((c.y - camY * 0.32) % (viewH + 220) + (viewH + 220)) % (viewH + 220) - 110;
        const rx = Math.round(c.rx);
        const ry = Math.round(c.ry);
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

      ctx.fillStyle = 'rgba(248, 236, 214, 0.24)';
      for (let i = 0; i < this.cloudsMid.length; i++) {
        const c = this.cloudsMid[i];
        const sx = ((c.x - camX * 0.52) % (viewW + 340) + (viewW + 340)) % (viewW + 340) - 170;
        const sy = ((c.y - camY * 0.52) % (viewH + 240) + (viewH + 240)) % (viewH + 240) - 120;
        ctx.fillRect(Math.round(sx - c.rx * 0.5), Math.round(sy), Math.round(c.rx), Math.round(c.ry * 0.45));
      }
    }

    /* ------------------------------------------------------------------------
       RENDER LAYER 2: Terrain, Twin-Rotor Water Ripples, Reflections & Waterfalls
       ------------------------------------------------------------------------ */
    renderTerrain(ctx, camX, camY, viewW, viewH, time, reflectEntities) {
      const sx = Math.max(0, Math.floor(camX));
      const sy = Math.max(0, Math.floor(camY));
      const sw = Math.min(WORLD_W - sx, Math.ceil(viewW + 2));
      const sh = Math.min(WORLD_H - sy, Math.ceil(viewH + 2));
      if (sw > 0 && sh > 0) {
        ctx.drawImage(this.terrainCanvas, sx, sy, sw, sh, sx - camX, sy - camY, sw, sh);
      }

      // Animated sparkling river current flecks along the Sakura Meadow River!
      const startY = Math.max(520, Math.floor(camY / 18) * 18);
      const endY = Math.min(1480, Math.ceil(camY + viewH + 24));
      for (let ry = startY; ry < endY; ry += 16) {
        const rx = this._meadowRiverX(ry);
        if (rx < camX - 60 || rx > camX + viewW + 60) continue;
        const flowOff = (time * 34 + ry * 1.7) % 16;
        const wy = ry + flowOff;
        if (this.getTerrainAt(rx, wy) !== T_WATER) continue;
        const ox = Math.sin(ry * 0.37) * 20;
        ctx.fillStyle = (ry % 32 === 0) ? 'rgba(225, 252, 255, 0.65)' : 'rgba(128, 224, 240, 0.45)';
        ctx.fillRect(Math.round(rx + ox - camX), Math.round(wy - camY), 2, 5);
      }

      // OVERLAPPING CONCENTRIC PIXEL-ART WATER RIPPLE RINGS (Reference #1!)
      // Crisp dotted cyan-white wave crests clipped strictly to T_WATER pixels!
      for (let i = 0; i < this.waterRipples.length; i++) {
        const wr = this.waterRipples[i];
        if (wr.x + wr.r < camX - 10 || wr.x - wr.r > camX + viewW + 10 || wr.y + wr.r < camY - 10 || wr.y - wr.r > camY + viewH + 10) {
          continue;
        }
        const alpha = Math.min(1, (wr.life / wr.maxLife) * 1.25);
        const steps = Math.max(18, Math.round(wr.r * 1.9));
        for (let s = 0; s < steps; s++) {
          // Dotted crisp pixel foam crests with subtle organic wave gaps
          if ((s + Math.floor(wr.seed * 5)) % 3 === 0) continue;
          const a = (s * Math.PI * 2) / steps + wr.seed;
          const wx = wr.x + Math.cos(a) * wr.r;
          const wy = wr.y + Math.sin(a) * wr.r * 0.82; // slight 3/4 perspective foreshortening!
          if (this.getTerrainAt(wx, wy) !== T_WATER) continue;
          ctx.fillStyle = alpha > 0.55
            ? `rgba(232, 253, 255, ${alpha * 0.92})`
            : `rgba(112, 224, 244, ${alpha * 0.85})`;
          ctx.fillRect(Math.round(wx - camX), Math.round(wy - camY), 2, 1);
        }
      }

      // Mythical hovering Sky-Crystal & orbiting brass energy rings at Eastern Sanctuary
      const sancX = this.sanctuary.x - camX;
      const sancY = this.sanctuary.y - camY;
      if (sancX > -120 && sancX < viewW + 120 && sancY > -120 && sancY < viewH + 120) {
        const bob = Math.sin(time * 2.4) * 5;
        ctx.save();
        ctx.strokeStyle = `rgba(110, 242, 248, ${0.35 + Math.sin(time * 3.2) * 0.18})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.round(sancX), Math.round(sancY), 22 + Math.sin(time * 2.4) * 4, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 3; k++) {
          const oa = time * 1.4 + (k * Math.PI * 2) / 3;
          const ox = Math.round(sancX + Math.cos(oa) * 34);
          const oy = Math.round(sancY + Math.sin(oa) * 18 - 18 - bob * 0.6);
          ctx.fillStyle = '#dfa540';
          ctx.fillRect(ox - 3, oy - 3, 6, 6);
          ctx.fillStyle = '#9ef8ff';
          ctx.fillRect(ox - 1, oy - 1, 2, 2);
        }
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

      // Live reflections inside Frozen Mirror Lake
      const lx = this.lake.x - camX;
      const ly = this.lake.y - camY;
      if (lx + this.lake.rx > -40 && lx - this.lake.rx < viewW + 40 && ly + this.lake.ry > -40 && ly - this.lake.ry < viewH + 40) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(lx, ly, this.lake.rx - 14, this.lake.ry - 14, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = 'rgba(235, 248, 255, 0.22)';
        for (let i = 0; i < 6; i++) {
          const rx = lx - 180 + ((i * 78 + time * 10) % 380);
          const ry = ly - 75 + (i % 3) * 52 + Math.sin(time * 2 + i) * 3;
          ctx.fillRect(Math.round(rx), Math.round(ry), 44, 6);
          ctx.fillRect(Math.round(rx + 8), Math.round(ry - 4), 26, 4);
        }
        if (reflectEntities) {
          for (let i = 0; i < reflectEntities.length; i++) {
            const e = reflectEntities[i];
            const ex = e.x - camX;
            const ey = e.y - camY + e.alt * 0.55;
            ctx.save();
            ctx.globalAlpha = 0.24;
            ctx.translate(Math.round(ex), Math.round(ey));
            ctx.rotate(e.angle);
            ctx.scale(1, -0.75);
            ctx.drawImage(e.stack.slices[Math.floor(e.stack.slices.length * 0.6)], -e.stack.w * 0.5, -e.stack.h * 0.5);
            ctx.restore();
          }
        }
        ctx.restore();
      }

      // Animated Sky-Waterfalls
      for (let i = 0; i < this.waterfalls.length; i++) {
        const wf = this.waterfalls[i];
        const wx = wf.x - camX;
        const wy = wf.y - camY;
        if (wx + wf.width < -20 || wx - wf.width > viewW + 20 || wy > viewH + 20 || wy + wf.height < -20) continue;
        ctx.fillStyle = 'rgba(48, 168, 204, 0.86)';
        ctx.fillRect(Math.round(wx - wf.width * 0.5), Math.round(wy), wf.width, wf.height);
        for (let s = 0; s < wf.width; s += 4) {
          const off = (time * wf.speed + s * 17) % wf.height;
          ctx.fillStyle = s % 8 === 0 ? '#effcff' : '#9ee8f2';
          const streakH = 14 + (s % 12);
          ctx.fillRect(Math.round(wx - wf.width * 0.5 + s), Math.round(wy + off), 2, Math.min(streakH, wf.height - off));
        }
        ctx.fillStyle = '#f4feff';
        ctx.fillRect(Math.round(wx - wf.width * 0.5 - 2), Math.round(wy - 2), wf.width + 4, 4);
        for (let m = 0; m < 6; m++) {
          const ph = (time * 1.8 + m * 1.1) % 1;
          const mx = wx + Math.sin(time * 2.5 + m * 2.1) * (wf.width * 0.55);
          const my = wy + wf.height - ph * 22;
          const mr = 7 + ph * 10;
          ctx.fillStyle = `rgba(242, 250, 255, ${(1 - ph) * 0.55})`;
          ctx.fillRect(Math.round(mx - mr), Math.round(my - mr * 0.5), Math.round(mr * 2), Math.round(mr));
        }
      }

      // Helipad pulsing magnetic beacons
      const pulse = (Math.sin(time * 5.2) + 1) * 0.5;
      const hx = this.helipad.x - camX;
      const hy = this.helipad.y - camY;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const bx = Math.round(hx + Math.cos(a) * 68);
        const by = Math.round(hy + Math.sin(a) * 68);
        ctx.fillStyle = '#1b2434';
        ctx.fillRect(bx - 3, by - 3, 6, 6);
        ctx.fillStyle = pulse > 0.45 ? '#69f4ff' : '#2a788c';
        ctx.fillRect(bx - 1, by - 1, 2, 2);
      }
    }

    /* ------------------------------------------------------------------------
       RENDER LAYER 3: 52,000+ ULTRA-DENSE GRASS WITH REFERENCE-GRADE WIND EYES!
       - Inner vortex basin reveals deep shaded emerald-teal undersides
       - Outer compressed rim bursts into sunlit golden-lime crest waves!
       ------------------------------------------------------------------------ */
    updateAndRenderGrass(ctx, camX, camY, viewW, viewH, dt, time, vortices) {
      const minCol = Math.max(0, Math.floor((camX - 24) / CELL_SIZE));
      const maxCol = Math.min(GRID_COLS - 1, Math.floor((camX + viewW + 24) / CELL_SIZE));
      const minRow = Math.max(0, Math.floor((camY - 24) / CELL_SIZE));
      const maxRow = Math.min(GRID_ROWS - 1, Math.floor((camY + viewH + 24) / CELL_SIZE));

      // Subtle soft shaded basin directly under strong vortices (NO smooth vector stroke rings — pure pixel grass!)
      if (vortices) {
        for (let v = 0; v < vortices.length; v++) {
          const vor = vortices[v];
          if (vor.strength < 0.38) continue;
          const t = this.getTerrainAt(vor.x, vor.y);
          if (t !== T_MEADOW && t !== T_AUTUMN) continue;
          const vx = vor.x - camX;
          const vy = vor.y - camY;
          if (vx + vor.radius < -20 || vx - vor.radius > viewW + 20 || vy + vor.radius < -20 || vy - vor.radius > viewH + 20) continue;

          ctx.save();
          const basinR = vor.radius * 0.65;
          ctx.fillStyle = t === T_MEADOW
            ? `rgba(12, 64, 48, ${Math.min(0.42, vor.strength * 0.30)})`
            : `rgba(64, 24, 24, ${Math.min(0.38, vor.strength * 0.28)})`;
          ctx.beginPath();
          ctx.ellipse(Math.round(vx), Math.round(vy), basinR, basinR * 0.84, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      const TIP_COLORS = [
        '#3a8c50', // 0 deep forest green
        '#62b858', // 1 lush emerald
        '#9cd65e', // 2 bright sunlit lime
        '#d6e66c', // 3 golden meadow blade
        '#d15430', // 4 autumn vermilion
        '#eb8a3b', // 5 burnt amber
        '#f7c552', // 6 sunlit autumn gold
        '#a8a4ff', // 7 alpine lavender wildflower
        '#ff8854', // 8 coral/orange poppy
        '#b8cbd9', // 9 snow reed
      ];
      const ROOT_COLORS = [
        '#1b4f38', '#25663e', '#417d42', '#688a42',
        '#632722', '#823924', '#995c28', '#3c6e44', '#406e44', '#72889e',
      ];

      const tipBatches = Array.from({ length: 10 }, () => []);
      const rootBatches = Array.from({ length: 10 }, () => []);
      const vortexDarkBatch = [];  // Shaded deep-teal spiral blades inside vortex basin!
      const vortexCrestBatch = []; // Blazing sunlit yellow-lime blades around vortex crest ring!

      const damp = Math.min(1, dt * 12.5);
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

            const gust = Math.sin(time * 2.5 + gx * 0.018 + gy * 0.012 + phase * 0.3);
            let targetX = 1.6 + gust * 2.3;
            let targetY = gust * 0.7;
            let inBasin = false;
            let inCrest = false;

            if (hasVortices) {
              for (let v = 0; v < vortices.length; v++) {
                const vor = vortices[v];
                if (vor.strength <= 0.04) continue;
                const dx = gx - vor.x;
                const dy = (gy - vor.y) * 1.15; // 3/4 perspective oval wind eye!
                const d2 = dx * dx + dy * dy;
                const rMax = vor.radius;
                if (d2 < rMax * rMax && d2 > 1) {
                  const d = Math.sqrt(d2);
                  const ratio = d / rMax;
                  const eyeRing = d < 9 ? d / 9 : 1;
                  const falloff = 1 - ratio;
                  const force = falloff * eyeRing * vor.strength * 18.0;
                  const nx = dx / d;
                  const ny = dy / d;
                  // Counter-rotating tangential swirl + radial outward blast!
                  targetX += (nx * 0.68 - ny * vor.dir * 1.08) * force;
                  targetY += (ny * 0.68 + nx * vor.dir * 1.08) * force;

                  if (vor.strength > 0.38) {
                    if (ratio < 0.64) inBasin = true;
                    else if (ratio < 0.92) inCrest = true;
                  }
                }
              }
            }

            for (let s = 0; s < swCount; s++) {
              const sw = this.shockwaves[s];
              const dx = gx - sw.x;
              const dy = gy - sw.y;
              const d = Math.hypot(dx, dy);
              const band = Math.abs(d - sw.radius);
              if (band < 28 && d > 1) {
                const push = (1 - band / 28) * sw.strength * sw.life * 10;
                targetX += (dx / d) * push;
                targetY += (dy / d) * push;
                inCrest = true;
              }
            }

            const bLen = Math.hypot(targetX, targetY);
            const maxBend = gh * 1.32;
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
            const flatFactor = Math.max(0.18, 1 - (Math.abs(bx) + Math.abs(by)) / (gh * 1.65));
            const tipX = (sx + bx) | 0;
            const tipY = (sy - gh * flatFactor + by * 0.55) | 0;
            const midX = (sx + bx * 0.48) | 0;
            const midY = (sy - gh * flatFactor * 0.5 + by * 0.25) | 0;

            rootBatches[cIdx].push(sx, sy - 1, midX, midY);
            if (inCrest && cIdx < 7) {
              vortexCrestBatch.push(tipX, tipY);
            } else if (inBasin && cIdx < 4) {
              vortexDarkBatch.push(tipX, tipY);
            } else {
              tipBatches[cIdx].push(tipX, tipY);
            }
          }
        }
      }

      // Draw crisp stalks
      for (let c = 0; c < 10; c++) {
        const rb = rootBatches[c];
        if (rb.length === 0) continue;
        ctx.fillStyle = ROOT_COLORS[c];
        for (let i = 0; i < rb.length; i += 4) {
          ctx.fillRect(rb[i], rb[i + 1], 1, 2);
          ctx.fillRect(rb[i + 2], rb[i + 3], 1, 2);
        }
      }

      // Draw sunlit bent tips & wildflowers
      for (let c = 0; c < 10; c++) {
        const tb = tipBatches[c];
        if (tb.length === 0) continue;
        ctx.fillStyle = TIP_COLORS[c];
        const isFlower = c === 7 || c === 8;
        for (let i = 0; i < tb.length; i += 2) {
          ctx.fillRect(tb[i], tb[i + 1], isFlower ? 2 : 1, 2);
        }
      }

      // Deep shaded spiral tips inside vortex basin (Reference #2!)
      if (vortexDarkBatch.length > 0) {
        ctx.fillStyle = '#1e7350';
        for (let i = 0; i < vortexDarkBatch.length; i += 2) {
          ctx.fillRect(vortexDarkBatch[i], vortexDarkBatch[i + 1], 2, 1);
        }
      }

      // Blazing sunlit golden-lime outer vortex crest ring (Reference #2!)
      if (vortexCrestBatch.length > 0) {
        ctx.fillStyle = '#e8f56c';
        for (let i = 0; i < vortexCrestBatch.length; i += 2) {
          ctx.fillRect(vortexCrestBatch[i], vortexCrestBatch[i + 1], 2, 2);
        }
      }
    }

    getVisibleProps(camX, camY, viewW, viewH) {
      const out = [];
      const pad = 120;
      for (let i = 0; i < this.props.length; i++) {
        const p = this.props[i];
        if (!p.alive) continue;
        if (p.x >= camX - pad && p.x <= camX + viewW + pad && p.y >= camY - pad && p.y <= camY + viewH + pad) {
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
        alt: p.type === 'brassRingGate' || p.type === 'weatherSpire' ? 14 : p.type === 'windTurbine' ? 12 : 6,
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

      const step =
        p.type === 'brassRingGate' || p.type === 'weatherSpire'
          ? 1.45
          : p.type === 'monolithPillar'
          ? 1.35
          : 1.18;

      S.drawStack(ctx, stack, sx, sy, {
        angle: p.angle,
        alt: 0,
        scale: p.scale,
        sliceStep: step,
        roll: p.swayX || 0,
        pitch: p.swayY || 0,
      });

      // Control Tower rotating holographic cyan radar ring!
      if (p.type === 'controlTower') {
        const topY = sy - 20 * 1.18;
        ctx.save();
        ctx.translate(Math.round(sx), Math.round(topY - 2));
        ctx.rotate(time * 2.4);
        ctx.fillStyle = '#f2e8d0';
        ctx.fillRect(-9, -1, 18, 2);
        ctx.fillStyle = '#ef542b';
        ctx.fillRect(7, -2, 3, 4);
        ctx.restore();
      }

      // Futuristic Weather-Harvester Spire counter-rotating plasma containment halos!
      if (p.type === 'weatherSpire') {
        const topY = sy - 22 * 1.45;
        ctx.save();
        ctx.translate(Math.round(sx), Math.round(topY));
        ctx.strokeStyle = 'rgba(102, 245, 255, 0.72)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 8, Math.sin(time * 1.4) * 0.25, time * 2, time * 2 + 4.4);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 198, 84, 0.65)';
        ctx.beginPath();
        ctx.ellipse(0, -6, 15, 5, -Math.sin(time * 1.8) * 0.2, -time * 3, -time * 3 + 4.0);
        ctx.stroke();
        ctx.restore();
      }

      // Giant Wind Turbine spinning blades + moving ground shadow
      if (p.type === 'windTurbine') {
        const hubX = sx + 5;
        const hubY = sy - 24 * 1.18 - 1;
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

        ctx.save();
        ctx.translate(Math.round(hubX), Math.round(hubY));
        ctx.rotate(p.spin);
        for (let b = 0; b < 3; b++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.fillStyle = '#182230';
          ctx.fillRect(0, -2, 30, 5);
          ctx.fillStyle = '#f2ead8';
          ctx.fillRect(1, -1, 28, 3);
          ctx.fillStyle = '#ef542b';
          ctx.fillRect(23, -1, 6, 3);
        }
        ctx.fillStyle = '#dfa540';
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    }

    // Render Animated Airfield Windsocks (Reference #2 & #3!)
    renderWindsocks(ctx, camX, camY, viewW, viewH, time) {
      for (let i = 0; i < this.windsocks.length; i++) {
        const ws = this.windsocks[i];
        const sx = Math.round(ws.x - camX);
        const sy = Math.round(ws.y - camY);
        if (sx < -30 || sx > viewW + 30 || sy < -30 || sy > viewH + 30) continue;

        // Ground shadow
        ctx.fillStyle = 'rgba(12, 22, 36, 0.32)';
        ctx.fillRect(sx + 2, sy - 1, 14, 3);

        // Tall dark-outlined steel mast
        ctx.fillStyle = '#161e2c';
        ctx.fillRect(sx - 2, sy - 24, 4, 25);
        ctx.fillStyle = '#dce2ea';
        ctx.fillRect(sx - 1, sy - 23, 2, 23);

        // Striped red-white segmented windsock whipping with rotor wash!
        const cos = Math.cos(ws.dir);
        const sin = Math.sin(ws.dir) * 0.45;
        for (let seg = 0; seg < 5; seg++) {
          const flutter = Math.sin(time * (10 + ws.whip * 8) - seg * 0.9) * (1.2 + ws.whip * 1.4) * (seg / 4);
          const bx = sx + Math.round(cos * (3 + seg * 3.2));
          const by = sy - 22 + Math.round(sin * (3 + seg * 3.2) + flutter + (1 - Math.min(1, ws.whip)) * seg * 1.4);
          const h = Math.max(3, 7 - seg);
          ctx.fillStyle = '#161e2c';
          ctx.fillRect(bx - 1, by - Math.floor(h / 2) - 1, 5, h + 2);
          ctx.fillStyle = seg % 2 === 0 ? '#ef4c29' : '#f7f3e8';
          ctx.fillRect(bx, by - Math.floor(h / 2), 3, h);
        }
      }
    }

    _stackForProp(type) {
      const S = this.sprites;
      switch (type) {
        case 'sakuraTree': return S.sakuraTree;
        case 'pineGreen': return S.pineGreen;
        case 'pineSnow': return S.pineSnow;
        case 'pineAutumn': return S.pineAutumn;
        case 'etherFern': return S.etherFern;
        case 'mossBoulder': return S.mossBoulder;
        case 'crystalCluster': return S.crystalCluster;
        case 'bioDome': return S.bioDome;
        case 'weatherSpire': return S.weatherSpire;
        case 'solarArray': return S.solarArray;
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
        if (m.y < 670) {
          ctx.fillStyle = 'rgba(242, 250, 255, 0.82)'; // Snow flake
        } else if (m.x < 1150 && m.kind === 'petal') {
          ctx.fillStyle = 'rgba(255, 184, 214, 0.85)'; // Floating pink sakura petal!
        } else if (m.x > 1340) {
          ctx.fillStyle = 'rgba(122, 245, 255, 0.72)'; // Future ether spore mote
        } else {
          ctx.fillStyle = 'rgba(255, 244, 198, 0.68)';
        }
        ctx.fillRect(sx | 0, sy | 0, m.size, m.size);
      }
    }
  }

  global.SkyWorld = SkyWorld;
  global.WORLD_CONST = { WORLD_W, WORLD_H, T_ABYSS, T_WATER, T_BRIDGE, T_PAD, T_SNOW };
})(window);
