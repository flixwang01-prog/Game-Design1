/* ==========================================================================
   GALEFALCON: SKY-CHASM — v8 Flagship Tactile World & Fluid-Vortex Engine
   - Velvety directional vertical grass-blade carpet with twin counter-rotating
     spiraling grass-stream wind eyes & ordered Bayer depth dithering
   - Translucent pebble-bed turquoise river with natural mossy/icy margins
     and delicate 1px broken shimmering hover ripples (ZERO cyan outline!)
   - Frosted alpine grass-blade snowline transition & sculpted sastrugi snow
   - Craggy faceted basalt floating-island cliffs with overhanging grass tufts
   - Tread-lugged snow tank trenches, weathered timber footbridge & zero quad bugs
   ========================================================================== */
(function (global) {
  'use strict';

  const WORLD_W = 2240;
  const WORLD_H = 1680;

  const T_ABYSS = 0;
  const T_CLIFF = 1;
  const T_MEADOW = 2;
  const T_AUTUMN = 3;
  const T_SNOW = 4;
  const T_TUNDRA = 5;
  const T_WATER = 6;
  const T_PAD = 7;
  const T_BRIDGE = 8;
  const T_PLAZA = 9;
  const T_PATH = 10;
  const T_FOOTBRIDGE = 11;

  const BAYER4 = new Uint8Array([
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5,
  ]);

  function packABGR(r, g, b, a = 255) {
    return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
  }

  function hashInt(x, y) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = (h ^ (h >>> 13)) >>> 0;
    h = Math.imul(h, 1274126177) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }

  function hash2(ix, iy) {
    return (hashInt(ix | 0, iy | 0) & 0xffff) / 65535;
  }

  function smoothNoise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function fbm(x, y) {
    return (
      smoothNoise(x, y) * 0.54 +
      smoothNoise(x * 2.02 + 13.7, y * 2.02 + 7.3) * 0.28 +
      smoothNoise(x * 4.05 + 31.1, y * 4.05 + 19.4) * 0.18
    );
  }

  const SIN_N = 1024;
  const SIN_LUT = new Float32Array(SIN_N);
  for (let i = 0; i < SIN_N; i++) SIN_LUT[i] = Math.sin((i * Math.PI * 2) / SIN_N);
  const SIN_SCALE = SIN_N / (Math.PI * 2);
  function fastSin(rad) {
    return SIN_LUT[((rad * SIN_SCALE) | 0) & 1023];
  }

  // Cohesive Velvety Meadow Grass Palettes (Painterly emerald -> sunlit meadow -> soft warm tip, ZERO TV static!)
  const MEADOW_ROOT = [
    packABGR(34, 88, 40),
    packABGR(42, 102, 42),
    packABGR(52, 118, 45),
    packABGR(62, 132, 48),
  ];
  const MEADOW_MID = [
    packABGR(46, 114, 44),
    packABGR(58, 132, 47),
    packABGR(72, 148, 50),
    packABGR(88, 164, 54),
  ];
  const MEADOW_TIP = [
    packABGR(64, 138, 48),
    packABGR(82, 158, 52),
    packABGR(102, 176, 56),
    packABGR(126, 194, 62),
  ];

  // Frosted Alpine Tundra Grass Palettes (seamless snowline transition, ZERO bare green polygon!)
  const TUNDRA_ROOT = [packABGR(44, 84, 62), packABGR(54, 98, 68)];
  const TUNDRA_MID = [packABGR(64, 114, 76), packABGR(80, 130, 86)];
  const TUNDRA_TIP = [packABGR(104, 150, 102), packABGR(164, 196, 198)];

  const FLOWER_COLORS = [
    packABGR(248, 242, 214), // Warm cream daisy
    packABGR(246, 196, 216), // Fallen sakura petal
    packABGR(196, 184, 242), // Soft wild lavender
    packABGR(242, 206, 92),  // Meadow buttercup
  ];

  // Moodboard-Calibrated Counter-Rotating Wind-Eye Fluid Colors
  // Cool teal-jade exposed inner trough -> swirling emerald-lime streams -> controlled sunlit golden-olive crest!
  const EYE_DEEP = packABGR(14, 56, 44);
  const EYE_ROOT = packABGR(20, 74, 52);
  const EYE_MID = packABGR(32, 98, 58);
  const EYE_STREAM = packABGR(68, 142, 62);
  const EYE_STREAM_LIT = packABGR(116, 178, 68);
  const CREST_MID = packABGR(126, 184, 62);
  const CREST_LIT = packABGR(166, 208, 76);
  const CREST_SUN = packABGR(204, 224, 96);

  // Autumn Highland Grass Palettes
  const AUTUMN_ROOT = [packABGR(102, 46, 32), packABGR(128, 62, 36), packABGR(154, 82, 40), packABGR(178, 106, 46)];
  const AUTUMN_MID = [packABGR(142, 70, 38), packABGR(172, 96, 44), packABGR(198, 126, 52), packABGR(222, 158, 66)];
  const AUTUMN_TIP = [packABGR(182, 106, 48), packABGR(210, 138, 58), packABGR(234, 176, 76), packABGR(250, 212, 104)];
  const AUTUMN_EYE = packABGR(68, 30, 24);
  const AUTUMN_CREST = packABGR(238, 204, 112);

  // Delicate Shimmering Water Ripple & Glint Colors (1px broken arcs, ZERO solid Wi-Fi rings!)
  const WATER_CREST_FOAM = packABGR(242, 253, 255, 225);
  const WATER_CREST_MID = packABGR(148, 226, 244, 185);
  const WATER_TROUGH = packABGR(16, 68, 104, 135);
  const WATER_SPARKLE = packABGR(238, 253, 255, 215);

  class SkyWorld {
    constructor(sprites) {
      this.sprites = sprites;
      this.width = WORLD_W;
      this.height = WORLD_H;

      this.terrainMask = new Uint8Array(WORLD_W * WORLD_H);
      this.toneMap = new Uint8Array(WORLD_W * WORLD_H);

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

      this._fxCanvas = document.createElement('canvas');
      this._fxCanvas.width = 520;
      this._fxCanvas.height = 300;
      this._fxCtx = this._fxCanvas.getContext('2d');
      this._fxImg = this._fxCtx.createImageData(520, 300);
      this._fxU32 = new Uint32Array(this._fxImg.data.buffer);

      this.helipad = { x: 560, y: 1055, r: 76 };
      this.bioDistrict = { x: 545, y: 1335 };
      this.sanctuary = { x: 1750, y: 980 };
      this.lake = { x: 1070, y: 390, rx: 225, ry: 122 };

      this.props = [];
      this.turbines = [];
      this.weatherSpires = [];
      this.windsocks = [];
      this.waterfalls = [];
      this.shockwaves = [];
      this.cloudsDeep = [];
      this.cloudsMid = [];
      this.cloudShadows = [];
      this.distantIslets = [];
      this.ambientMotes = [];

      this._buildTerrainMask();
      this._bakeTerrain();
      this._buildPropsAndLandmarks();
      this._paintSurfaceAccents();
      this._buildSkyAtmosphere();
      this._bakeMinimap();
    }

    resetDecals() {
      this.terrainCtx.clearRect(0, 0, WORLD_W, WORLD_H);
      this.terrainCtx.drawImage(this.baseTerrainCanvas, 0, 0);
      this.shockwaves = [];
    }

    // Smooth winding river centerline that flows CONTINUOUSLY out of Mirror Lake (ZERO 90-degree cutoff!)
    _meadowRiverX(y) {
      const base = 905 + Math.sin(y * 0.0046) * 58 + Math.cos(y * 0.009) * 20;
      if (y < 560) {
        // Gracefully curve northeast directly into the heart of Mirror Lake!
        const t = Math.max(0, Math.min(1, (560 - y) / 170));
        const ease = t * t * (3 - 2 * t);
        return base + ease * (this.lake.x - 45 - base);
      }
      return base;
    }

    _buildTerrainMask() {
      const mask = this.terrainMask;
      const tone = this.toneMap;

      for (let y = 0; y < WORLD_H; y++) {
        const riverCenterX = this._meadowRiverX(y);
        for (let x = 0; x < WORLD_W; x++) {
          const idx = y * WORLD_W + x;
          // Rich multi-octave organic coastline warping (ZERO prototype circular blobs on minimap!)
          const nMacro = (fbm(x * 0.0032 + 1.4, y * 0.0032 + 2.8) - 0.5) * 340;
          const nEdge = (fbm(x * 0.0075 + 9.2, y * 0.0075 + 4.1) - 0.5) * 145;
          const nTone = fbm(x * 0.011 + 4, y * 0.011 + 9);
          tone[idx] = Math.max(0, Math.min(255, Math.floor(nTone * 255)));

          // Sweeping organic crescent sky-continent with natural bays, peninsulas & central sky-fjord!
          const nx = (x - 1120) / 960;
          const ny = (y - 870) / 680;
          const continentBase = Math.hypot(nx, ny * 1.05) + (nMacro + nEdge) * 0.00095;
          // Carve dramatic southern central sky-fjord chasm separating Western Meadow & Eastern Citadel!
          const fjordX = 1235 + Math.sin(y * 0.005) * 65 + nEdge * 0.35;
          const fjordHalfW = y > 690 ? Math.min(210, (y - 690) * 0.42 + 88) : 0;
          const inFjord = y > 690 && Math.abs(x - fjordX) < fjordHalfW;
          // Carve northern coastal cove on far NW & NE for organic archipelago silhouette
          const nwBay = Math.hypot((x - 240) / 260, (y - 340) / 230) < 0.85;
          const neBay = Math.hypot((x - 1980) / 260, (y - 360) / 220) < 0.82;

          // Ensure key gameplay areas are guaranteed solid land
          const safeWest = Math.hypot((x - 635) / 485, (y - 1090) / 380) + nEdge * 0.001 < 0.98;
          const safeNorth = Math.hypot((x - 960) / 620, (y - 455) / 285) + nEdge * 0.001 < 0.98;
          const safeEast = Math.hypot((x - 1720) / 390, (y - 1030) / 365) + nEdge * 0.001 < 0.98;

          const isLand = ((continentBase < 0.96 && !nwBay && !neBay) || safeWest || safeNorth || safeEast) && !inFjord;

          const inBridgeMain = x >= 995 && x <= 1465 && y >= 888 && y <= 952;
          const inBridgeSouth = x >= 1015 && x <= 1475 && y >= 1228 && y <= 1284;

          let type = T_ABYSS;
          if (isLand) {
            // Sweeping organic diagonal alpine snowline!
            const snowBorder = 638 + Math.sin(x * 0.0042) * 58 + (nTone - 0.5) * 95;
            if (y < snowBorder) {
              type = T_SNOW;
            } else if (y < snowBorder + 68) {
              type = T_TUNDRA;
            } else if (x > 1345 + (nTone - 0.5) * 80) {
              type = T_AUTUMN;
            } else {
              type = T_MEADOW;
            }
          }

          if (type === T_ABYSS && (inBridgeMain || inBridgeSouth)) {
            type = T_BRIDGE;
          }

          // Mirror Lake in Northern Snow Valley (organically shaped glacier basin)
          if (type !== T_ABYSS && type !== T_BRIDGE) {
            const lakeWarp = (fbm(x * 0.014 + 2.3, y * 0.014 + 6.1) - 0.5) * 40;
            const dLake = Math.hypot((x - this.lake.x) / this.lake.rx, (y - this.lake.y) / this.lake.ry);
            if (dLake + lakeWarp * 0.005 < 1.0) {
              type = T_WATER;
            }
          }

          // Continuous Winding Turquoise River emerging organically from Mirror Lake down through Meadow!
          if (type !== T_ABYSS && type !== T_BRIDGE && y >= 400 && y <= 1510) {
            const inletFlare = y < 530 ? (530 - y) * 0.16 : 0;
            const rw = 35 + Math.sin(y * 0.014) * 5 + inletFlare + (nTone - 0.5) * 8;
            if (Math.abs(x - riverCenterX) < rw) {
              type = T_WATER;
            }
          }

          // Eastern Citadel Sanctuary Stream
          if (type !== T_ABYSS && type !== T_BRIDGE && x > 1470 && y > 1060 && y < 1410) {
            const cStream = 1860 + Math.sin(y * 0.012) * 34;
            if (Math.abs(x - cStream) < 20) type = T_WATER;
          }

          // Keep Sky-Bridges spanning cleanly over the chasm
          if ((inBridgeMain || inBridgeSouth) && x >= 985 && x <= 1480) {
            type = T_BRIDGE;
          }

          // Winding stone-gravel pathway connecting Helipad, Bio-Dome & East Bridge
          const pNorthY = 922 + Math.sin(x * 0.012) * 18;
          if (x > 545 && x < 1010 && Math.abs(y - pNorthY) < 11) {
            if (type === T_WATER) {
              // Charming weathered timber-and-stone arch footbridge crossing the meadow river!
              type = T_FOOTBRIDGE;
            } else if (type === T_MEADOW) {
              type = T_PATH;
            }
          }
          if (type === T_MEADOW) {
            const pSouthX = 558 + Math.sin(y * 0.014) * 14;
            if (y > 1130 && y < 1275 && Math.abs(x - pSouthX) < 11) {
              type = T_PATH;
            }
          }

          // Helipad concrete circle
          if (Math.hypot(x - this.helipad.x, y - this.helipad.y) < this.helipad.r) {
            type = T_PAD;
          }

          // Bio-Dome District paved deck
          if (Math.hypot(x - this.bioDistrict.x, y - this.bioDistrict.y) < 110 && type !== T_ABYSS && type !== T_WATER) {
            type = T_PLAZA;
          }

          // Eastern Weather Sanctuary grand plaza
          if (Math.hypot(x - this.sanctuary.x, y - this.sanctuary.y) < 138 && type !== T_ABYSS) {
            type = T_PLAZA;
          }

          mask[idx] = type;
        }
      }

      // Monumental Stratified Floating Sky-Island Cliffs along South AND East edges!
      for (let x = 0; x < WORLD_W; x++) {
        const cliffDepth = 52 + Math.floor(fbm(x * 0.025, 1.5) * 36);
        let run = 0;
        for (let y = 1; y < WORLD_H; y++) {
          const idx = y * WORLD_W + x;
          const above = mask[(y - 1) * WORLD_W + x];
          if (mask[idx] === T_ABYSS) {
            if (above >= T_MEADOW && above !== T_BRIDGE && above !== T_FOOTBRIDGE) {
              run = cliffDepth;
            }
            if (run > 0) {
              mask[idx] = T_CLIFF;
              run--;
            }
          } else {
            run = 0;
          }
        }
      }
      for (let y = 0; y < WORLD_H; y++) {
        const row = y * WORLD_W;
        const sideDepth = 18 + Math.floor(fbm(2.7, y * 0.03) * 16);
        for (let x = 2; x < WORLD_W - 2; x++) {
          if (mask[row + x] === T_ABYSS) {
            const left = mask[row + x - 1];
            if (left >= T_MEADOW && left !== T_BRIDGE && left !== T_FOOTBRIDGE) {
              for (let k = 0; k < sideDepth && x + k < WORLD_W; k++) {
                if (mask[row + x + k] === T_ABYSS) mask[row + x + k] = T_CLIFF;
                else break;
              }
            }
          }
        }
      }
    }

    _bakeTerrain() {
      const ctx = this.baseTerrainCanvas.getContext('2d');
      const img = ctx.createImageData(WORLD_W, WORLD_H);
      const buf = new Uint32Array(img.data.buffer);
      const mask = this.terrainMask;
      const tone = this.toneMap;

      // Deep rich mossy soil-green base underneath the dense vertical grass blades!
      const C_MEADOW = [
        packABGR(40, 96, 42),
        packABGR(52, 114, 46),
        packABGR(66, 134, 50),
        packABGR(82, 152, 56),
      ];
      const C_AUTUMN = [
        packABGR(116, 56, 38),
        packABGR(148, 76, 44),
        packABGR(178, 104, 50),
        packABGR(206, 138, 60),
      ];
      // Tactile windswept alpine snow (crisp Bayer-dithered sastrugi ridges + bright snow-crystal glints!)
      const C_SNOW = [
        packABGR(164, 192, 220),
        packABGR(194, 218, 238),
        packABGR(220, 235, 248),
        packABGR(240, 248, 255),
        packABGR(253, 255, 255),
      ];
      const C_ALPINE_GRASS = [packABGR(48, 92, 62), packABGR(62, 108, 70)];
      const C_SNOW_SLUSH = [packABGR(138, 168, 186), packABGR(184, 210, 228)];

      const C_PATH = [packABGR(126, 110, 88), packABGR(148, 132, 108), packABGR(170, 154, 128)];
      // Translucent pebble-bed river palette (NO harsh cyan outline!)
      const C_WATER_DEEP = [
        packABGR(22, 92, 134),
        packABGR(28, 108, 150),
        packABGR(38, 124, 166),
      ];
      const C_WATER_SHALLOW = [
        packABGR(46, 132, 154),
        packABGR(62, 146, 158),
      ];
      const C_WATER_EDGE_MOSS = [
        packABGR(62, 112, 92),
        packABGR(78, 128, 102),
      ];
      const C_WATER_ICE = [
        packABGR(182, 222, 240),
        packABGR(218, 240, 252),
        packABGR(240, 250, 255),
      ];
      const C_WATER_PEBBLE_DARK = packABGR(28, 76, 98);
      const C_WATER_PEBBLE_MID = packABGR(48, 104, 122);
      const C_WATER_PEBBLE_LIT = packABGR(84, 142, 148);

      const C_CLIFF_TOP = packABGR(132, 140, 148);
      const C_CLIFF_LIT = packABGR(98, 108, 122);
      const C_CLIFF_MID = packABGR(64, 76, 94);
      const C_CLIFF_DARK = packABGR(38, 49, 68);
      const C_CLIFF_DEEP = packABGR(22, 31, 48);
      const C_CLIFF_MOSS = packABGR(58, 118, 52);
      const C_CLIFF_MOSS_LIT = packABGR(92, 154, 62);

      const C_BANK_WET = packABGR(66, 74, 58);
      const C_BANK_PEBBLE = packABGR(102, 108, 96);
      const C_BANK_MOSS = packABGR(66, 104, 56);
      const C_BANK_SNOW = packABGR(148, 178, 208);

      const C_PAD_BASE = packABGR(88, 96, 106);
      const C_PAD_LIT = packABGR(102, 111, 122);
      const C_PAD_SEAM = packABGR(66, 74, 84);
      const C_PLAZA_BASE = packABGR(126, 132, 140);
      const C_PLAZA_LIT = packABGR(150, 155, 162);
      const C_PLAZA_GRID = packABGR(94, 100, 110);
      const C_BRIDGE_DECK = packABGR(98, 108, 120);
      const C_BRIDGE_LIT = packABGR(122, 132, 144);
      const C_BRIDGE_WEAR = packABGR(72, 80, 92);
      const C_BRIDGE_AMBER = packABGR(226, 168, 58);

      // Keep track of snow-covered tundra pixels so Pass B grows frosted grass ONLY on non-snow tundra!
      this.tundraSnowMask = new Uint8Array(WORLD_W * WORLD_H);

      for (let y = 0; y < WORLD_H; y++) {
        const row = y * WORLD_W;
        for (let x = 0; x < WORLD_W; x++) {
          const idx = row + x;
          const t = mask[idx];
          if (t === T_ABYSS) {
            buf[idx] = 0;
            continue;
          }

          const n = tone[idx] / 255;
          const fine = hash2(x >> 1, y >> 1);
          const bayerVal = BAYER4[((y & 3) << 2) + (x & 3)] / 16 - 0.5;
          const bayer = bayerVal * 0.45;

          if (t === T_CLIFF) {
            // CRAGGY VERTICAL FACETED BASALT CLIFF COLUMNS + OVERHANGING GRASS LIP (ZERO zebra stripes!)
            let dUp = 0;
            while (dUp < 42 && y - dUp > 0 && mask[(y - dUp) * WORLD_W + x] === T_CLIFF) dUp++;
            let dLeft = 0;
            while (dLeft < 26 && x - dLeft > 0 && mask[row + x - dLeft] === T_CLIFF) dLeft++;

            // Overhanging grass lip & hanging vines draping organically over the cliff rim!
            const tuftLen = 2 + Math.floor(hash2(x >> 1, 41) * 5);
            const vineNoise = hash2(x >> 2, 77);
            if (dUp <= tuftLen && y > 670 && dLeft > 1) {
              buf[idx] = dUp <= 2 ? C_CLIFF_MOSS_LIT : C_CLIFF_MOSS;
              continue;
            }
            if (dUp < 10 + vineNoise * 9 && vineNoise > 0.76 && y > 680 && (x & 3) === 1) {
              buf[idx] = dUp < 5 ? C_CLIFF_MOSS : C_CLIFF_DARK;
              continue;
            }

            // Sculpted vertical rock columns & angular craggy facets!
            const colId = Math.floor((x + Math.sin(y * 0.08 + n * 4) * 3.5) / 9);
            const colHash = hash2(colId, 13);
            const colLocal = ((x + Math.floor(Math.sin(y * 0.08 + n * 4) * 3.5)) % 9 + 9) % 9;
            const ledgeY = (y + Math.floor(colHash * 14)) % 15;
            const vertCrack = colLocal === 0 || (colLocal === 8 && colHash > 0.45);
            const horizShelf = ledgeY === 0 || (ledgeY === 1 && colHash > 0.5);

            if (vertCrack) {
              buf[idx] = C_CLIFF_DEEP;
            } else if (dUp <= tuftLen + 2 || dLeft <= 2 || horizShelf) {
              buf[idx] = colLocal < 4 ? C_CLIFF_TOP : C_CLIFF_LIT;
            } else if (dUp > 30 || dLeft > 14) {
              buf[idx] = colLocal < 3 ? C_CLIFF_MID : colLocal < 6 ? C_CLIFF_DARK : C_CLIFF_DEEP;
            } else {
              // Directional NW rock-column lighting: left side lit, center mid, right side shadowed!
              const facetLum = (4 - colLocal) * 0.14 + (colHash - 0.5) * 0.35 + (fine - 0.5) * 0.18;
              if (facetLum > 0.24) buf[idx] = C_CLIFF_LIT;
              else if (facetLum > -0.08) buf[idx] = C_CLIFF_MID;
              else if (facetLum > -0.34) buf[idx] = C_CLIFF_DARK;
              else buf[idx] = C_CLIFF_DEEP;
            }
            continue;
          }

          // Organic overhanging grass-and-rock cliff edge (not a solid grey stripe!)
          const dropDist =
            t !== T_BRIDGE && t !== T_FOOTBRIDGE
              ? (y < WORLD_H - 4 && (mask[(y + 3) * WORLD_W + x] === T_CLIFF || mask[(y + 3) * WORLD_W + x] === T_ABYSS)) ||
                (x < WORLD_W - 4 && (mask[row + x + 3] === T_CLIFF || mask[row + x + 3] === T_ABYSS)) ||
                (x > 4 && (mask[row + x - 3] === T_CLIFF || mask[row + x - 3] === T_ABYSS))
              : false;
          if (dropDist && fine > 0.42) {
            buf[idx] = fine > 0.72 ? C_CLIFF_TOP : C_CLIFF_LIT;
            continue;
          }

          // Organic mossy-pebble / frosty shoreline margin (ZERO hard outline!)
          if (t !== T_WATER && t !== T_BRIDGE && t !== T_FOOTBRIDGE) {
            const waterNear =
              (y < WORLD_H - 4 && mask[(y + 3) * WORLD_W + x] === T_WATER) ||
              (y > 4 && mask[(y - 3) * WORLD_W + x] === T_WATER) ||
              (x < WORLD_W - 4 && mask[row + x + 3] === T_WATER) ||
              (x > 4 && mask[row + x - 3] === T_WATER);
            if (waterNear) {
              if (t === T_SNOW) {
                buf[idx] = fine > 0.45 ? C_SNOW[2] : C_BANK_SNOW;
              } else {
                const pRoll = hash2(x >> 1, y >> 1);
                buf[idx] = pRoll > 0.72 ? C_BANK_PEBBLE : pRoll > 0.38 ? C_BANK_MOSS : C_BANK_WET;
              }
              continue;
            }
          }

          if (t === T_MEADOW) {
            const hillWave = Math.sin(x * 0.011 + y * 0.008 + n * 2.8) * 0.28;
            const elev = Math.floor((n + hillWave) * 3.4 + bayer * 0.25);
            buf[idx] = C_MEADOW[Math.max(0, Math.min(3, elev))];
          } else if (t === T_TUNDRA) {
            // Organic Bayer-dithered snowdrift tongues & frosted slush over alpine grass (ZERO flat green blob!)
            const snowBorder = 638 + Math.sin(x * 0.0042) * 58 + (n - 0.5) * 95;
            const driftField =
              (snowBorder + 68 - y) / 68 +
              Math.sin(x * 0.024 + y * 0.015) * 0.2 +
              (fine - 0.5) * 0.14 +
              bayer * 0.28;
            if (driftField > 0.58) {
              buf[idx] = driftField > 0.84 ? C_SNOW[3] : C_SNOW[2];
              this.tundraSnowMask[idx] = 1;
            } else if (driftField > 0.46) {
              buf[idx] = driftField > 0.52 ? C_SNOW_SLUSH[1] : C_SNOW_SLUSH[0];
              this.tundraSnowMask[idx] = driftField > 0.53 ? 1 : 0;
            } else {
              buf[idx] = n + bayer * 0.18 > 0.5 ? C_ALPINE_GRASS[1] : C_ALPINE_GRASS[0];
            }
          } else if (t === T_AUTUMN) {
            const hillWave = Math.sin(x * 0.012 + y * 0.009 + n * 2.5) * 0.25;
            const elev = Math.floor((n + hillWave) * 3.5 + bayer * 0.2);
            buf[idx] = C_AUTUMN[Math.max(0, Math.min(3, elev))];
          } else if (t === T_SNOW) {
            // Tactile wind-carved snow crust with Bayer-dithered sastrugi ridges & sunlit ice-crystal glints!
            const driftA = Math.sin(x * 0.015 + y * 0.024 + n * 3.1) * 0.34;
            const driftB = Math.cos(x * 0.009 - y * 0.015 + n * 2.2) * 0.19;
            const sastrugi = Math.sin(y * 0.38 + x * 0.12 + n * 7.5) * 0.14;
            const val = 0.54 + driftA + driftB + sastrugi + bayer * 0.22;
            const glint = val > 0.72 && (hashInt(x, y) & 127) === 0;
            const ci = glint ? 4 : val > 0.84 ? 4 : val > 0.64 ? 3 : val > 0.44 ? 2 : val > 0.25 ? 1 : 0;
            buf[idx] = C_SNOW[ci];
          } else if (t === T_PATH) {
            // Soft organic pebble dirt path blending naturally into meadow grass
            const edgeNear =
              (y > 3 && mask[(y - 3) * WORLD_W + x] === T_MEADOW) ||
              (y < WORLD_H - 3 && mask[(y + 3) * WORLD_W + x] === T_MEADOW) ||
              (x > 3 && mask[row + x - 3] === T_MEADOW) ||
              (x < WORLD_W - 3 && mask[row + x + 3] === T_MEADOW);
            if (edgeNear && fine > 0.52) {
              buf[idx] = C_MEADOW[1];
            } else {
              buf[idx] = C_PATH[Math.max(0, Math.min(2, Math.floor(fine * 2.8)))];
            }
          } else if (t === T_FOOTBRIDGE) {
            // Detailed weathered oak timber footbridge with stone abutments, dark grain & side guardrails!
            const pNorthY = 922 + Math.sin(x * 0.012) * 18;
            const dy = y - pNorthY;
            const nearBank =
              (x > 4 && mask[row + x - 4] !== T_FOOTBRIDGE && mask[row + x - 4] !== T_WATER) ||
              (x < WORLD_W - 4 && mask[row + x + 4] !== T_FOOTBRIDGE && mask[row + x + 4] !== T_WATER);
            const rail = Math.abs(dy) >= 8.2;
            const post = rail && ((x % 15) < 3);
            const plankIdx = (x / 5) | 0;
            const plankSeam = x % 5 === 0;
            const grain = hash2(x >> 1, y >> 1);
            if (nearBank) {
              buf[idx] = grain > 0.55 ? packABGR(142, 146, 150) : packABGR(96, 102, 110);
            } else if (post) {
              buf[idx] = dy < 0 ? packABGR(182, 146, 106) : packABGR(78, 56, 40);
            } else if (rail) {
              buf[idx] = dy < 0 ? packABGR(158, 122, 86) : packABGR(92, 66, 46);
            } else if (plankSeam) {
              buf[idx] = packABGR(62, 44, 32);
            } else {
              const pShade = (plankIdx * 7 + (grain > 0.65 ? 1 : 0)) % 3;
              buf[idx] =
                pShade === 0
                  ? packABGR(154, 118, 84)
                  : pShade === 1
                  ? packABGR(134, 100, 70)
                  : packABGR(116, 86, 60);
            }
          } else if (t === T_WATER) {
            // TRANSLUCENT PEBBLE-BED RIVER & ICY GLACIAL SHORELINES (ZERO 2px neon-cyan outline!)
            let shoreDist = 12;
            const checkShore = (dist) => {
              const up = y > dist ? mask[(y - dist) * WORLD_W + x] : T_WATER;
              const dn = y < WORLD_H - dist ? mask[(y + dist) * WORLD_W + x] : T_WATER;
              const lt = x > dist ? mask[row + x - dist] : T_WATER;
              const rt = x < WORLD_W - dist ? mask[row + x + dist] : T_WATER;
              return (
                (up !== T_WATER && up !== T_BRIDGE && up !== T_FOOTBRIDGE) ||
                (dn !== T_WATER && dn !== T_BRIDGE && dn !== T_FOOTBRIDGE) ||
                (lt !== T_WATER && lt !== T_BRIDGE && lt !== T_FOOTBRIDGE) ||
                (rt !== T_WATER && rt !== T_BRIDGE && rt !== T_FOOTBRIDGE)
              );
            };
            if (checkShore(2)) shoreDist = 2;
            else if (checkShore(5)) shoreDist = 5;
            else if (checkShore(9)) shoreDist = 9;

            const isSnowWater = y < 685;
            const edgeWarp = (n - 0.5) * 3.8 + bayer * 1.4;
            const effDist = shoreDist + edgeWarp;

            // Organic rounded submerged river cobbles visible beneath the clear water!
            const cxCell = Math.floor(x / 5);
            const cyCell = Math.floor(y / 4);
            const cobbleHash = hash2(cxCell * 3 + 11, cyCell * 5 + 7);
            const lx = (x % 5) - 2 + (hash2(cxCell, cyCell) - 0.5) * 1.2;
            const ly = (y % 4) - 1.5;
            const inCobble = cobbleHash > 0.56 && lx * lx * 0.45 + ly * ly * 0.85 < 1.35;

            if (effDist < 2.6) {
              if (isSnowWater) {
                // Frosted pale-ice shelf clinging organically to snowy riverbanks!
                buf[idx] = effDist < 1.3 ? C_WATER_ICE[2] : fine > 0.45 ? C_WATER_ICE[1] : C_WATER_ICE[0];
              } else {
                // Translucent mossy/pebbled shallow water rim (soft natural transition, NO bright cyan line!)
                buf[idx] = inCobble ? C_WATER_PEBBLE_LIT : fine > 0.5 ? C_WATER_EDGE_MOSS[1] : C_WATER_EDGE_MOSS[0];
              }
            } else if (effDist < 6.8) {
              // Shallow crystal-clear turquoise shelf revealing rounded submerged river stones!
              if (inCobble) {
                buf[idx] = lx + ly < -0.2 ? C_WATER_PEBBLE_LIT : C_WATER_PEBBLE_MID;
              } else {
                buf[idx] = effDist < 4.5 ? C_WATER_SHALLOW[1] : C_WATER_SHALLOW[0];
              }
            } else {
              // Deep azure-cerulean center channel with faint submerged darker cobbles & gentle current flow
              if (inCobble && cobbleHash > 0.7) {
                buf[idx] = lx + ly < -0.2 ? C_WATER_PEBBLE_MID : C_WATER_PEBBLE_DARK;
              } else {
                const flow = Math.sin(x * 0.04 + y * 0.028 + n * 4.0) * 0.35 + bayer * 0.2;
                const wi = Math.max(0, Math.min(2, Math.floor((n + flow) * 2.4)));
                buf[idx] = C_WATER_DEEP[wi];
              }
            }
          } else if (t === T_PAD) {
            const seam = x % 16 === 0 || y % 16 === 0;
            const rivet = (x % 16 === 2 || x % 16 === 14) && (y % 16 === 2 || y % 16 === 14);
            buf[idx] = seam ? C_PAD_SEAM : rivet ? C_PAD_SEAM : fine > 0.5 ? C_PAD_LIT : C_PAD_BASE;
          } else if (t === T_PLAZA) {
            const tile = x % 16 === 0 || y % 16 === 0;
            buf[idx] = tile ? C_PLAZA_GRID : fine > 0.46 ? C_PLAZA_LIT : C_PLAZA_BASE;
          } else if (t === T_BRIDGE) {
            const edge =
              (y > 3 && mask[(y - 3) * WORLD_W + x] !== T_BRIDGE) ||
              (y < WORLD_H - 3 && mask[(y + 3) * WORLD_W + x] !== T_BRIDGE);
            const curb =
              (y > 6 && mask[(y - 6) * WORLD_W + x] !== T_BRIDGE) ||
              (y < WORLD_H - 6 && mask[(y + 6) * WORLD_W + x] !== T_BRIDGE);
            const seam = x % 24 === 0 || x % 24 === 1;
            const relY = y < 1050 ? y - 888 : y - 1228;
            const centerLine = Math.abs(relY - 32) <= 1 && (x % 16) < 9;
            const tireLane = Math.abs(relY - 18) <= 3 || Math.abs(relY - 46) <= 3;
            if (edge) buf[idx] = C_CLIFF_MID;
            else if (curb) buf[idx] = ((x >> 3) & 1) === 0 ? C_BRIDGE_AMBER : C_CLIFF_DARK;
            else if (centerLine) buf[idx] = packABGR(226, 220, 200);
            else if (seam) buf[idx] = C_CLIFF_MID;
            else if (tireLane) buf[idx] = C_BRIDGE_WEAR;
            else buf[idx] = fine > 0.56 ? C_BRIDGE_LIT : C_BRIDGE_DECK;
          }
        }
      }

      ctx.putImageData(img, 0, 0);
      this._paintSurfaceDetails(ctx);
      this.terrainCtx.drawImage(this.baseTerrainCanvas, 0, 0);
    }

    _plotPixelRing(ctx, cx, cy, r, thickness, color, dashed = false) {
      ctx.fillStyle = color;
      const rOut = r + thickness * 0.5;
      const rIn = r - thickness * 0.5;
      const ro2 = rOut * rOut;
      const ri2 = rIn * rIn;
      const ri = Math.ceil(rOut);
      const ix = Math.round(cx);
      const iy = Math.round(cy);
      for (let dy = -ri; dy <= ri; dy++) {
        for (let dx = -ri; dx <= ri; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 <= ro2 && d2 >= ri2) {
            if (dashed) {
              const ang = Math.atan2(dy, dx);
              if (Math.floor((ang + Math.PI) * 5.2) % 2 === 1) continue;
            }
            ctx.fillRect(ix + dx, iy + dy, 1, 1);
          }
        }
      }
    }

    _paintSurfaceDetails(ctx) {
      // 1) Weathered, Moss-Encroached Concrete Helipad (organic grass cracks & blast scorch!)
      const px = this.helipad.x;
      const py = this.helipad.y;

      this._plotPixelRing(ctx, px, py, 75, 4, '#5a6e59');
      this._plotPixelRing(ctx, px, py, 72, 2, '#929ea8');

      // Heavy organic turbine blast scorch & oil-drip stains around the center H!
      for (let dy = -42; dy <= 42; dy++) {
        for (let dx = -42; dx <= 42; dx++) {
          const d = Math.hypot(dx, dy) / 42;
          if (d >= 1) continue;
          const n = hash2((px + dx) >> 1, (py + dy) >> 1);
          if (1 - d > n * 0.55 + 0.12) {
            ctx.fillStyle = d < 0.48 ? 'rgba(26, 30, 38, 0.46)' : 'rgba(34, 38, 46, 0.25)';
            ctx.fillRect(px + dx, py + dy, 1, 1);
          }
        }
      }
      ctx.fillStyle = 'rgba(22, 24, 30, 0.54)';
      ctx.fillRect(px - 32, py + 12, 8, 5);
      ctx.fillRect(px - 29, py + 17, 4, 3);
      ctx.fillRect(px + 20, py - 18, 6, 4);

      this._plotPixelRing(ctx, px, py, 59, 3, '#cf9438');
      this._plotPixelRing(ctx, px, py, 46, 2, 'rgba(232, 224, 200, 0.72)', true);

      ctx.fillStyle = '#262f3b';
      ctx.fillRect(px - 37, py - 11, 12, 22);
      ctx.fillRect(px + 25, py - 11, 12, 22);
      ctx.fillStyle = '#536070';
      for (let gy = -9; gy <= 9; gy += 3) {
        ctx.fillRect(px - 35, py + gy, 8, 1);
        ctx.fillRect(px + 27, py + gy, 8, 1);
      }

      // Chipped weathered ivory "H"
      ctx.fillStyle = '#e5dcc6';
      ctx.fillRect(px - 15, py - 19, 6, 38);
      ctx.fillRect(px + 9, py - 19, 6, 38);
      ctx.fillRect(px - 15, py - 3, 30, 6);
      ctx.fillStyle = '#5e6672';
      ctx.fillRect(px - 14, py - 12, 2, 2);
      ctx.fillRect(px + 10, py + 7, 3, 2);
      ctx.fillRect(px - 3, py - 2, 4, 1);
      ctx.fillRect(px - 13, py + 12, 3, 2);

      // Organic concrete cracks + encroaching grass & moss clumps breaking up the circle edge!
      ctx.fillStyle = '#38414e';
      for (let i = 0; i < 22; i++) {
        ctx.fillRect(px - 46 + i, py - 34 + Math.floor(i * 0.52) + ((i >> 2) % 2), 1, 1);
        ctx.fillRect(px + 20 + i, py + 18 + Math.floor(i * 0.58) - ((i >> 2) % 2), 1, 1);
      }
      for (let a = 0; a < 58; a++) {
        const ang = a * 0.11 + 0.04;
        const r = 68 + (a % 4) * 2.2;
        const gx = Math.round(px + Math.cos(ang) * r);
        const gy = Math.round(py + Math.sin(ang) * r);
        ctx.fillStyle = a % 3 === 0 ? '#2f6d34' : a % 2 === 0 ? '#468f3c' : '#6cb448';
        ctx.fillRect(gx, gy, 2 + (a % 2), 2);
        if (a % 4 === 0) {
          ctx.fillStyle = '#92c452';
          ctx.fillRect(gx, gy - 1, 1, 1);
        }
      }

      // 2) Deep cast shadows onto water under the wooden footbridge & viaduct bridges!
      ctx.fillStyle = 'rgba(10, 28, 48, 0.44)';
      for (let x = 820; x <= 980; x++) {
        const pNorthY = Math.round(922 + Math.sin(x * 0.012) * 18);
        if (this.getTerrainAt(x, pNorthY) === T_FOOTBRIDGE) {
          for (let sy = 10; sy < 19; sy++) {
            if (this.getTerrainAt(x + 3, pNorthY + sy) === T_WATER) {
              ctx.fillRect(x + 3, pNorthY + sy, 1, 1);
            }
          }
        }
      }
      for (const by of [953, 1285]) {
        for (let bx = 985; bx <= 1480; bx++) {
          for (let sy = 0; sy < 14; sy++) {
            if (this.getTerrainAt(bx + sy, by + sy) === T_WATER) {
              ctx.fillRect(bx + sy, by + sy, 1, 1);
            }
          }
        }
      }

      // 3) Bio-Dome & Eastern Sanctuary pixel conduit rings
      this._plotPixelRing(ctx, this.bioDistrict.x, this.bioDistrict.y, 84, 3, '#53b2bf');
      this._plotPixelRing(ctx, this.bioDistrict.x, this.bioDistrict.y, 54, 2, '#cf983c');
      this._plotPixelRing(ctx, this.sanctuary.x, this.sanctuary.y, 102, 4, '#d49a3c');
      this._plotPixelRing(ctx, this.sanctuary.x, this.sanctuary.y, 66, 3, '#53b8c4');
      this._plotPixelRing(ctx, this.sanctuary.x, this.sanctuary.y, 18, 18, '#56c8d4');
    }

    // TREAD-LUGGED RECESSED SNOW TANK TRENCHES WITH CHURNED SNOW BERMS (NOT ruler-flat ribbons!)
    stampTreadTrack(x, y, angle) {
      const t = this.getTerrainAt(x, y);
      if (t !== T_SNOW && t !== T_TUNDRA && t !== T_MEADOW && t !== T_AUTUMN) return;
      const fwdX = Math.cos(angle);
      const fwdY = Math.sin(angle);
      const perpX = -fwdY;
      const perpY = fwdX;
      const c = this.terrainCtx;
      // Alternating tread-lug bar phase along travel direction!
      const lugPhase = Math.floor(x * fwdX + y * fwdY) % 4;
      const isLug = lugPhase === 0 || lugPhase === -1;

      for (const side of [-12, 12]) {
        const tx = Math.round(x + perpX * side);
        const ty = Math.round(y + perpY * side);
        if (t === T_SNOW) {
          // Churned sunlit pure-white snow berms pushed up irregularly along outer & inner edges!
          const jitter = (hashInt(tx, ty) & 1) ? 1 : 0;
          const ox1 = Math.round(tx + perpX * (4 + jitter));
          const oy1 = Math.round(ty + perpY * (4 + jitter));
          const ox2 = Math.round(tx - perpX * 4);
          const oy2 = Math.round(ty - perpY * 4);
          c.fillStyle = 'rgba(255, 255, 255, 0.85)';
          c.fillRect(ox1 - 1, oy1 - 1, 2, 2);
          c.fillRect(ox2 - 1, oy2 - 1, 2, 2);

          // Recessed icy trench wall
          c.fillStyle = 'rgba(154, 186, 218, 0.42)';
          c.fillRect(tx - 3, ty - 3, 6, 6);

          // Crisp alternating pixel tread-lug indentations inside the snow rut!
          c.fillStyle = isLug ? 'rgba(92, 126, 164, 0.68)' : 'rgba(176, 206, 232, 0.55)';
          c.fillRect(Math.round(tx - perpX * 2), Math.round(ty - perpY * 2), 2, 2);
          c.fillRect(tx - 1, ty - 1, 2, 2);
          c.fillRect(Math.round(tx + perpX * 1.5), Math.round(ty + perpY * 1.5), 2, 2);
        } else {
          c.fillStyle = isLug ? 'rgba(30, 42, 28, 0.52)' : 'rgba(48, 62, 42, 0.36)';
          c.fillRect(tx - 2, ty - 2, 4, 4);
        }
      }
    }


    // 100% Pixel-Art Jagged Charred Radial Blast Crater (ZERO smooth circular ctx.ellipse!)
    stampScorchCrater(x, y, radius = 22) {
      const t = this.getTerrainAt(x, y);
      if (t === T_ABYSS || t === T_CLIFF || t === T_WATER) return;
      const c = this.terrainCtx;
      const ix = Math.round(x);
      const iy = Math.round(y);
      const rad = Math.round(radius);
      const seed = (ix * 13 + iy * 7) & 255;
      const isSnow = t === T_SNOW || t === T_TUNDRA;

      for (let dy = -rad - 8; dy <= rad + 8; dy++) {
        for (let dx = -rad - 8; dx <= rad + 8; dx++) {
          const ang = Math.atan2(dy * 1.22, dx);
          const ray =
            Math.sin(ang * 7 + seed) * 0.24 +
            Math.cos(ang * 13 - seed * 0.7) * 0.18 +
            Math.sin(ang * 3 + seed * 1.3) * 0.14;
          const effR = rad * (0.94 + ray);
          const dist = Math.hypot(dx, dy * 1.22);
          if (dist > effR + 4) continue;

          const n = hash2(ix + dx, iy + dy);
          const frac = dist / Math.max(1, effR);
          if (frac < 0.36) {
            c.fillStyle = '#1b1417';
            c.fillRect(ix + dx, iy + dy, 1, 1);
          } else if (frac < 0.68 + n * 0.14) {
            c.fillStyle = frac < 0.52 ? '#362624' : '#594036';
            c.fillRect(ix + dx, iy + dy, 1, 1);
          } else if (frac < 1.0 + n * 0.22) {
            if (n > 0.34) {
              c.fillStyle = isSnow ? 'rgba(116, 138, 158, 0.58)' : 'rgba(54, 44, 34, 0.5)';
              c.fillRect(ix + dx, iy + dy, 1, 1);
            }
          }
        }
      }
      for (let k = 0; k < 14; k++) {
        const a = k * 2.399 + seed;
        const d = rad * (0.65 + (k % 5) * 0.16);
        const rx = ix + Math.round(Math.cos(a) * d);
        const ry = iy + Math.round(Math.sin(a) * d * 0.8);
        c.fillStyle = k % 3 === 0 ? '#181214' : '#4a352c';
        c.fillRect(rx, ry, 2, 2);
      }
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

      // Aerodrome & Grounded Supply Depots
      addProp('controlTower', this.helipad.x - 108, this.helipad.y - 76, { radius: 18 });
      addProp('hangar', this.helipad.x - 128, this.helipad.y + 42, { radius: 26 });
      addProp('hangar', this.helipad.x - 128, this.helipad.y - 14, { radius: 26 });
      addProp('supplyDepot', this.helipad.x - 56, this.helipad.y + 96, { destructible: true, hp: 45, radius: 16 });
      addProp('fuelSilo', this.helipad.x - 12, this.helipad.y + 106, { destructible: true, hp: 35, radius: 12 });

      // Airfield windsocks grounded cleanly on concrete plinths
      this.windsocks = [
        { x: 644, y: 974, dir: 0.18, whip: 0.5 },
        { x: this.helipad.x + 76, y: this.helipad.y + 62, dir: 0.2, whip: 0.45 },
      ];

      // Viaduct Bridge Pylons
      for (const bx of [1025, 1110, 1210, 1310, 1410]) {
        addProp('bridgePylon', bx, 892, { radius: 6 });
        addProp('bridgePylon', bx, 948, { radius: 6 });
      }
      for (const bx of [1065, 1225, 1385]) {
        addProp('bridgePylon', bx, 1232, { radius: 6 });
        addProp('bridgePylon', bx, 1280, { radius: 6 });
      }

      // Weathered Timber Mooring Pier along the Wind-Meadow Turquoise River!
      addProp('riverPier', this._meadowRiverX(1088) - 28, 1088, { angle: 0.06, radius: 14 });

      // Bio-Dome District
      addProp('bioDome', this.bioDistrict.x, this.bioDistrict.y, { scale: 1.05, radius: 26 });
      addProp('bioDome', this.bioDistrict.x - 86, this.bioDistrict.y - 52, { scale: 0.82, radius: 20 });
      addProp('bioDome', this.bioDistrict.x + 84, this.bioDistrict.y + 48, { scale: 0.82, radius: 20 });
      addProp('solarArray', this.bioDistrict.x - 135, this.bioDistrict.y + 24, { radius: 14 });
      addProp('solarArray', this.bioDistrict.x - 102, this.bioDistrict.y + 76, { radius: 14 });
      addProp('solarArray', this.bioDistrict.x + 128, this.bioDistrict.y - 18, { radius: 14 });
      addProp('etherFern', this.bioDistrict.x + 22, this.bioDistrict.y - 96, { scale: 1.05, radius: 12 });
      addProp('etherFern', this.bioDistrict.x - 44, this.bioDistrict.y + 104, { scale: 0.95, radius: 12 });

      // Eastern Citadel
      addProp('brassRingGate', 1495, 920, { angle: Math.PI / 2, scale: 1.05, radius: 10 });
      addProp('brassRingGate', 1630, 920, { angle: Math.PI / 2, scale: 1.05, radius: 10 });
      addProp('brassRingGate', 1750, 840, { angle: 0, scale: 1.1, radius: 10 });
      addProp('weatherSpire', 1885, 860, { scale: 1.08, radius: 18 });
      addProp('weatherSpire', 1885, 1110, { scale: 1.08, radius: 18 });
      addProp('bioDome', 1650, 1190, { scale: 0.88, radius: 22 });
      addProp('solarArray', 1530, 1185, { radius: 14 });
      addProp('solarArray', 1580, 1245, { radius: 14 });

      const monoliths = [
        [1865, 985], [1750, 1120], [1645, 1085],
        [1245, 310], [1425, 445],
        [1085, 920], [1095, 1256], [1435, 1256],
      ];
      for (const [mx, my] of monoliths) {
        if (this.isSolidLand(mx, my)) addProp('monolithPillar', mx, my, { radius: 14 });
      }

      const crystals = [
        [1700, 920], [1805, 920], [1750, 1060], [640, 1265],
        [490, 1230], [1165, 520], [1455, 760],
      ];
      for (const [cx, cy] of crystals) {
        if (this.isSolidLand(cx, cy)) addProp('crystalCluster', cx, cy, { radius: 10 });
      }

      const turbineCoords = [
        [390, 860], [470, 725], [745, 1385],
        [1945, 785], [1965, 1140], [1640, 1345],
        [760, 340], [1465, 355],
      ];
      for (const [tx, ty] of turbineCoords) {
        if (this.isSolidLand(tx, ty)) addProp('windTurbine', tx, ty, { radius: 12 });
      }

      // Grounded military supply depots (sandbags + snowdrifts + crates + drums!)
      const snowDepots = [[968, 565], [1370, 560], [835, 468]];
      for (const [dx, dy] of snowDepots) {
        if (this.isSolidLand(dx, dy)) {
          addProp('supplyDepotSnow', dx, dy, { destructible: true, hp: 42, radius: 16 });
        }
      }
      const fieldDepots = [[1525, 1052], [1835, 1192], [728, 1205]];
      for (const [dx, dy] of fieldDepots) {
        if (this.isSolidLand(dx, dy)) {
          addProp('supplyDepot', dx, dy, { destructible: true, hp: 42, radius: 16 });
        }
      }

      // Organic irregular clusters of 6 distinct biome-matched river & glacier boulders (hugging both banks!)
      for (let ry = 525; ry <= 1455; ry += 22) {
        const cx = this._meadowRiverX(ry);
        for (const side of [-1, 1]) {
          const roll = hash2(ry * 3, side * 17 + 5);
          if (roll < 0.42) continue;
          if (Math.abs(ry - 1088) < 30 && side === -1) continue;
          if (Math.abs(ry - 922) < 28) continue; // Keep footbridge abutments clear!
          const bx = cx + side * (35 + (hash2(ry, side + 9) - 0.5) * 14);
          const by = ry + (hash2(ry + 3, side + 2) - 0.5) * 14;
          const t = this.getTerrainAt(bx, by);
          if (t === T_BRIDGE || t === T_FOOTBRIDGE || t === T_ABYSS || t === T_CLIFF) continue;
          const isSnowZone = by < 710 || t === T_SNOW || t === T_TUNDRA;
          const pick = Math.floor(hash2(ry + 11, side * 5) * 3);
          const rType = isSnowZone
            ? ['snowRockA', 'snowRockB', 'snowRockC'][pick]
            : ['riverRockA', 'riverRockB', 'riverRockC'][pick];
          addProp(rType, bx, by, {
            scale: 0.72 + hash2(ry, side + 19) * 0.44,
            angle: (hash2(ry + 7, side) - 0.5) * 1.1,
            radius: 8,
          });
        }
      }

      // Hero Multi-Variant Sakura & Conifer Groves framing the Open Wind-Meadow Clearing (ZERO bridge overlap!)
      const heroFlora = [
        ['sakuraTree', 612, 904, 1.08],
        ['sakuraYoung', 666, 886, 0.96],
        ['pineGreenTall', 704, 892, 1.05],
        ['pineGreenWide', 756, 882, 0.94],
        ['sakuraTall', 828, 882, 1.02],
        ['pineGreenTall', 862, 862, 0.94],
        ['sakuraTall', 632, 1142, 1.05],
        ['pineGreenWide', 682, 1152, 0.95],
        ['sakuraYoung', 794, 1144, 1.0],
        ['sakuraTree', 986, 985, 1.04],
        ['pineGreenTall', 1002, 1046, 1.02],
        ['sakuraTall', 978, 1114, 1.0],
        ['etherFern', 610, 1195, 1.0],
      ];
      for (const [type, sx, sy, sc] of heroFlora) {
        if (this.isSolidLand(sx, sy)) addProp(type, sx, sy, { scale: sc, radius: 12 });
      }

      // Snow Valley Multi-Height Conifer Groves framing the Tank Proving Ground
      const snowGroves = [
        ['pineSnowTall', 536, 428, 1.12],
        ['pineSnowWide', 578, 412, 0.96],
        ['pineSnowTall', 782, 418, 1.1],
        ['pineSnow', 822, 444, 0.94],
        ['pineSnowTall', 524, 558, 1.08],
        ['pineSnowWide', 562, 594, 0.94],
        ['pineSnowTall', 810, 588, 1.06],
        ['pineSnow', 844, 552, 0.92],
        ['snowRockA', 626, 434, 1.08],
        ['snowRockB', 746, 582, 0.96],
        ['snowRockC', 592, 578, 0.9],
      ];
      for (const [type, sx, sy, sc] of snowGroves) {
        if (this.isSolidLand(sx, sy)) addProp(type, sx, sy, { scale: sc, radius: 11 });
      }

      // Procedural diverse multi-biome forests
      let seed = 2026;
      const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967295;
      };

      for (let i = 0; i < 470; i++) {
        const tx = 160 + rand() * (WORLD_W - 320);
        const ty = 140 + rand() * (WORLD_H - 290);
        const t = this.getTerrainAt(tx, ty);
        if (t !== T_MEADOW && t !== T_SNOW && t !== T_AUTUMN && t !== T_TUNDRA) continue;

        if (Math.hypot(tx - 740, ty - 1025) < 120) continue;
        if (Math.hypot(tx - this.helipad.x, ty - this.helipad.y) < 122) continue;
        if (Math.hypot(tx - 680, ty - 515) < 128) continue;
        if (Math.hypot(tx - this.sanctuary.x, ty - this.sanctuary.y) < 155) continue;
        if (Math.hypot(tx - this.bioDistrict.x, ty - this.bioDistrict.y) < 135) continue;
        if (Math.abs(ty - 922) < 34 && tx > 800 && tx < 1010) continue; // Keep footbridge & river crossing clear!
        if (Math.abs(ty - 920) < 62 && tx > 1350 && tx < 1760) continue;

        const cluster = fbm(tx * 0.009 + 7, ty * 0.009 + 3);
        if (cluster < 0.44) continue;

        let tooClose = false;
        for (let j = 0; j < this.props.length; j++) {
          if (Math.hypot(this.props[j].x - tx, this.props[j].y - ty) < 28) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        let treeType;
        const r = rand();
        if (t === T_SNOW) {
          treeType =
            r < 0.1
              ? 'snowRockA'
              : r < 0.16
              ? 'snowRockB'
              : r < 0.46
              ? 'pineSnowTall'
              : r < 0.76
              ? 'pineSnow'
              : 'pineSnowWide';
        } else if (t === T_TUNDRA) {
          treeType = r < 0.35 ? 'pineSnow' : r < 0.7 ? 'pineGreenTall' : 'pineAutumn';
        } else if (t === T_AUTUMN) {
          treeType = r < 0.32 ? 'etherFern' : r < 0.55 ? 'sakuraTall' : 'pineAutumn';
        } else {
          treeType =
            r < 0.15
              ? 'sakuraTree'
              : r < 0.27
              ? 'sakuraTall'
              : r < 0.37
              ? 'sakuraYoung'
              : r < 0.46
              ? 'etherFern'
              : r < 0.68
              ? 'pineGreenTall'
              : r < 0.85
              ? 'pineGreen'
              : 'pineGreenWide';
        }
        addProp(treeType, tx, ty, { scale: 0.84 + rand() * 0.36, radius: 11 });
      }

      this.waterfalls = [
        { x: 1220, y: 722, width: 42, height: 160, speed: 98 },
        { x: this._meadowRiverX(1485), y: 1475, width: 48, height: 140, speed: 92 },
        { x: 1895, y: 1385, width: 24, height: 122, speed: 82 },
        { x: 1365, y: 745, width: 22, height: 118, speed: 88 },
      ];
    }

    // Fallen sakura petals under cherry trees & trodden footprints around snow outposts!
    _paintSurfaceAccents() {
      const ctx = this.baseTerrainCanvas.getContext('2d');
      for (let i = 0; i < this.props.length; i++) {
        const p = this.props[i];
        if (p.type === 'sakuraTree' || p.type === 'sakuraTall' || p.type === 'sakuraYoung') {
          for (let k = 0; k < 28; k++) {
            const a = hash2(p.x + k, p.y - k) * Math.PI * 2;
            const d = 6 + hash2(p.y + k * 3, p.x) * 24;
            const px = Math.round(p.x + Math.cos(a) * d);
            const py = Math.round(p.y + Math.sin(a) * d * 0.75);
            if (this.getTerrainAt(px, py) !== T_MEADOW && this.getTerrainAt(px, py) !== T_PATH) continue;
            ctx.fillStyle = k % 3 === 0 ? '#fce6ee' : '#f2a8c2';
            ctx.fillRect(px, py, k % 4 === 0 ? 2 : 1, 1);
          }
        } else if (p.type === 'supplyDepotSnow') {
          // Subtle trodden snow boot-print trail leading away from snow outpost!
          ctx.fillStyle = 'rgba(130, 162, 194, 0.55)';
          for (let s = 0; s < 14; s++) {
            const fx = Math.round(p.x - 16 - s * 5 + (s & 1) * 2);
            const fy = Math.round(p.y + 12 + s * 2.4);
            ctx.fillRect(fx, fy, 2, 2);
          }
        }
      }
      this.terrainCtx.drawImage(this.baseTerrainCanvas, 0, 0);
    }

    _buildSkyAtmosphere() {
      for (let i = 0; i < 34; i++) {
        this.cloudsDeep.push({
          x: Math.random() * 1450,
          y: Math.random() * 1000,
          spriteIdx: i & 3,
          speed: 3 + Math.random() * 5,
        });
      }
      for (let i = 0; i < 20; i++) {
        this.cloudsMid.push({
          x: Math.random() * 1850,
          y: Math.random() * 1300,
          spriteIdx: (i + 1) & 3,
          speed: 7 + Math.random() * 8,
        });
      }
      // Broad drifting translucent cloud shadows gliding lazily across the sunlit islands!
      for (let i = 0; i < 14; i++) {
        this.cloudShadows.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          rx: 75 + Math.random() * 95,
          ry: 42 + Math.random() * 48,
          speed: 9 + Math.random() * 7,
        });
      }
      for (let i = 0; i < 10; i++) {
        this.distantIslets.push({
          x: 80 + i * 165 + (hash2(i, 9) - 0.5) * 70,
          y: 65 + (i % 4) * 115 + hash2(i, 3) * 35,
          w: 28 + Math.floor(hash2(i, 12) * 34),
          h: 18 + Math.floor(hash2(i, 19) * 26),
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
          kind: Math.random() < 0.48 ? 'petal' : 'mote',
        });
      }
    }

    _bakeMinimap() {
      const mctx = this.minimapCanvas.getContext('2d');
      mctx.imageSmoothingEnabled = false;
      mctx.fillStyle = '#13243b';
      mctx.fillRect(0, 0, 148, 128);
      mctx.drawImage(this.baseTerrainCanvas, 0, 0, WORLD_W, WORLD_H, 0, 0, 148, 128);
    }

    getTerrainAt(x, y) {
      const ix = x | 0;
      const iy = y | 0;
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
      if (t === T_WATER) return y < 560 ? '镜面霜湖' : '晶樱碧溪';
      if (t === T_PAD) return '岚隼停机坪';
      if (Math.hypot(x - this.bioDistrict.x, y - this.bioDistrict.y) < 185) return '生态穹顶区';
      if (t === T_SNOW || t === T_TUNDRA || y < 650) return '冰脊霜谷';
      if (x > 1360) return '天穹气象圣殿';
      return '晶樱风原';
    }

    addShockwave(x, y, radius, strength) {
      this.shockwaves.push({ x, y, radius: 10, maxRadius: radius, strength, life: 1 });
    }

    update(dt, time, vortices, spawnPetalCb) {
      for (let i = 0; i < this.cloudsDeep.length; i++) {
        const c = this.cloudsDeep[i];
        c.x += c.speed * dt;
        if (c.x > 1500) c.x = -180;
      }
      for (let i = 0; i < this.cloudsMid.length; i++) {
        const c = this.cloudsMid[i];
        c.x += c.speed * dt;
        if (c.x > 1900) c.x = -180;
      }
      for (let i = 0; i < this.cloudShadows.length; i++) {
        const cs = this.cloudShadows[i];
        cs.x += cs.speed * dt;
        if (cs.x > WORLD_W + 180) cs.x = -180;
      }
      for (let i = 0; i < this.turbines.length; i++) {
        this.turbines[i].spin += dt * (1.2 + (i % 3) * 0.22);
      }

      for (let i = 0; i < this.windsocks.length; i++) {
        const ws = this.windsocks[i];
        let vx = 14 + Math.sin(time * 2.5 + i) * 5;
        let vy = Math.cos(time * 1.9 + i) * 3;
        for (let v = 0; v < vortices.length; v++) {
          const vor = vortices[v];
          const dx = ws.x - vor.x;
          const dy = ws.y - vor.y;
          const d = Math.hypot(dx, dy);
          if (d < vor.radius * 2.3 && d > 1) {
            const f = (1 - d / (vor.radius * 2.3)) * vor.strength * 95;
            vx += (dx / d) * f;
            vy += (dy / d) * f;
          }
        }
        const targetDir = Math.atan2(vy, vx);
        const diff = ((targetDir - ws.dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        ws.dir += diff * Math.min(1, dt * 8);
        ws.whip = Math.min(1.4, Math.hypot(vx, vy) / 42);
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 8) + dt * 95;
        sw.life -= dt * 2.2;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }

      for (let i = 0; i < this.props.length; i++) {
        const p = this.props[i];
        const isTree =
          p.type.startsWith('pine') || p.type.startsWith('sakura') || p.type === 'etherFern';
        if (!isTree) continue;

        let tx = Math.sin(time * 2.0 + p.phase + p.x * 0.01) * 1.3;
        let ty = Math.cos(time * 1.4 + p.phase) * 0.6;
        for (let v = 0; v < vortices.length; v++) {
          const vor = vortices[v];
          if (vor.strength <= 0.02) continue;
          const dx = p.x - vor.x;
          const dy = p.y - vor.y;
          const d2 = dx * dx + dy * dy;
          const rMax = vor.radius * 1.4;
          if (d2 < rMax * rMax && d2 > 4) {
            const d = Math.sqrt(d2);
            const falloff = (1 - d / rMax) * vor.strength;
            const nx = dx / d;
            const ny = dy / d;
            tx += (nx * 4.5 - ny * vor.dir * 3.2) * falloff;
            ty += (ny * 4.5 + nx * vor.dir * 3.2) * falloff;
            if (p.type.startsWith('sakura') && spawnPetalCb && Math.random() < falloff * 0.42) {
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

    renderAbyssBackdrop(ctx, camX, camY, viewW, viewH, time) {
      const bands = 20;
      const bh = Math.ceil(viewH / bands);
      for (let i = 0; i < bands; i++) {
        const t = i / (bands - 1);
        const r = Math.round(44 + t * 144);
        const g = Math.round(80 + t * 130);
        const b = Math.round(124 + t * 102);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(0, i * bh, viewW, bh);
      }

      for (let i = 0; i < this.distantIslets.length; i++) {
        const is = this.distantIslets[i];
        const sx = ((is.x - camX * 0.16) % (viewW + 240) + (viewW + 240)) % (viewW + 240) - 120;
        const sy = ((is.y - camY * 0.16) % (viewH + 180) + (viewH + 180)) % (viewH + 180) - 90;
        const ix = Math.round(sx);
        const iy = Math.round(sy);
        ctx.fillStyle = 'rgba(72, 108, 144, 0.42)';
        ctx.fillRect(ix - is.w * 0.5, iy, is.w, Math.round(is.h * 0.45));
        ctx.fillRect(ix - is.w * 0.34, iy + Math.round(is.h * 0.45), Math.round(is.w * 0.68), Math.round(is.h * 0.35));
        ctx.fillRect(ix - is.w * 0.16, iy + Math.round(is.h * 0.8), Math.round(is.w * 0.32), Math.round(is.h * 0.25));
        ctx.fillStyle = 'rgba(110, 152, 154, 0.48)';
        ctx.fillRect(ix - is.w * 0.46, iy - 2, Math.round(is.w * 0.92), 3);
      }

      const cloudSprites = this.sprites.skyClouds;
      ctx.save();
      ctx.globalAlpha = 0.58;
      for (let i = 0; i < this.cloudsDeep.length; i++) {
        const c = this.cloudsDeep[i];
        const img = cloudSprites[c.spriteIdx];
        const sx = ((c.x - camX * 0.28) % (viewW + 340) + (viewW + 340)) % (viewW + 340) - 170;
        const sy = ((c.y - camY * 0.28) % (viewH + 200) + (viewH + 200)) % (viewH + 200) - 100;
        ctx.drawImage(img, Math.round(sx - img.width * 0.5), Math.round(sy - img.height * 0.5));
      }
      // Cool aerial-perspective mist veil between deep and mid cloud layers for vast altitude depth!
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(132, 174, 212, 0.24)';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.globalAlpha = 0.9;
      for (let i = 0; i < this.cloudsMid.length; i++) {
        const c = this.cloudsMid[i];
        const img = cloudSprites[c.spriteIdx];
        const sx = ((c.x - camX * 0.48) % (viewW + 360) + (viewW + 360)) % (viewW + 360) - 180;
        const sy = ((c.y - camY * 0.48) % (viewH + 220) + (viewH + 220)) % (viewH + 220) - 110;
        ctx.drawImage(img, Math.round(sx - img.width * 0.5), Math.round(sy - img.height * 0.5));
      }
      // Subtle atmospheric wash separating the abyss below from the sunlit island surface
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(148, 188, 224, 0.14)';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    renderTerrain(ctx, camX, camY, viewW, viewH, time, reflectEntities) {
      const sx = Math.max(0, Math.floor(camX));
      const sy = Math.max(0, Math.floor(camY));
      const sw = Math.min(WORLD_W - sx, Math.ceil(viewW + 2));
      const sh = Math.min(WORLD_H - sy, Math.ceil(viewH + 2));
      if (sw > 0 && sh > 0) {
        ctx.drawImage(this.terrainCanvas, sx, sy, sw, sh, sx - camX, sy - camY, sw, sh);
      }

      // Sanctuary hovering crystal
      const sancX = this.sanctuary.x - camX;
      const sancY = this.sanctuary.y - camY;
      if (sancX > -120 && sancX < viewW + 120 && sancY > -120 && sancY < viewH + 120) {
        const bob = Math.sin(time * 2.4) * 5;
        ctx.save();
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

      // Live Mirror Lake reflections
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

      // Helipad warm glowing amber corner beacons (with subtle soft warm halo!)
      const pulse = (Math.sin(time * 5.2) + 1) * 0.5;
      const hx = this.helipad.x - camX;
      const hy = this.helipad.y - camY;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const bx = Math.round(hx + Math.cos(a) * 59);
        const by = Math.round(hy + Math.sin(a) * 59);
        if (pulse > 0.35) {
          ctx.fillStyle = 'rgba(255, 200, 82, 0.26)';
          ctx.fillRect(bx - 4, by - 4, 8, 8);
        }
        ctx.fillStyle = '#242d3b';
        ctx.fillRect(bx - 2, by - 2, 5, 5);
        ctx.fillStyle = pulse > 0.35 ? '#ffd45e' : '#8a5924';
        ctx.fillRect(bx - 1, by - 1, 3, 3);
      }
    }

    /* ------------------------------------------------------------------------
       FLAGSHIP TACTILE SURFACE ENGINE (v8 — Moodboard-Calibrated Craft!):
       1) Bayer-dithered organic pixel fire bounce light (ZERO smooth peach discs!)
       2) Swirling wind-carved snow spindrift arcs under rotors (ZERO smooth circles!)
       3) Delicate 1px shimmering broken water ripple arcs (ZERO thick Wi-Fi rings!)
       4) Velvety vertical meadow & frosted alpine tundra blades bent into
          hypnotic counter-rotating spiraling grass streams!
       5) ZERO rectangular cloud-shadow quad overlays!
       ------------------------------------------------------------------------ */
    updateAndRenderGrass(ctx, camX, camY, viewW, viewH, dt, time, vortices, fireLights) {
      if (this._fxCanvas.width !== viewW || this._fxCanvas.height !== viewH) {
        this._fxCanvas.width = viewW;
        this._fxCanvas.height = viewH;
        this._fxImg = this._fxCtx.createImageData(viewW, viewH);
        this._fxU32 = new Uint32Array(this._fxImg.data.buffer);
      }

      const buf = this._fxU32;
      buf.fill(0);

      const mask = this.terrainMask;
      const tone = this.toneMap;
      const tundraSnow = this.tundraSnowMask;
      const camXi = camX | 0;
      const camYi = camY | 0;
      const vCount = vortices ? vortices.length : 0;
      const swCount = this.shockwaves.length;
      const flCount = fireLights ? fireLights.length : 0;

      // ---------- PASS A: PIXEL FIRELIGHT, SWIRLING SNOW WASH & DELICATE 1PX WATER RIPPLES ----------
      let anyVortex = false;
      for (let v = 0; v < vCount; v++) {
        if (vortices[v].strength > 0.2) anyVortex = true;
      }

      const tWave = time * 7.8;
      const tFlow = time * 2.2;
      for (let sy = 0; sy < viewH; sy++) {
        const wy = camYi + sy;
        if (wy < 0 || wy >= WORLD_H) continue;
        const mRow = wy * WORLD_W;
        const bRow = sy * viewW;
        const byRow = (wy & 3) << 2;

        for (let sx = 0; sx < viewW; sx++) {
          const wx = camXi + sx;
          if (wx < 0 || wx >= WORLD_W) continue;
          const m = mask[mRow + wx];
          const bayer = BAYER4[byRow + (wx & 3)] / 16;

          // 1) Crisp Bayer-dithered FBM-warped warm firelight ONLY tight around explosion base (ZERO smooth peach disc!)
          if (flCount > 0 && m !== T_ABYSS && m !== T_CLIFF) {
            let light = 0;
            for (let f = 0; f < flCount; f++) {
              const fl = fireLights[f];
              const dx = wx - fl.x;
              const dy = (wy - fl.y) * 1.18;
              const rEff = fl.r * 0.72;
              const d2 = dx * dx + dy * dy;
              if (d2 < rEff * rEff) {
                const l = (1 - Math.sqrt(d2) / rEff) * fl.intensity;
                if (l > light) light = l;
              }
            }
            if (light > 0.26) {
              const warp = (tone[mRow + wx] - 128) * 0.0022;
              const lv = light + warp;
              if (lv > 0.68 && bayer < (lv - 0.55) * 1.6) {
                buf[bRow + sx] = packABGR(255, 198, 96, 138);
              } else if (lv > 0.34 && bayer < (lv - 0.3) * 1.15) {
                buf[bRow + sx] = packABGR(235, 118, 42, 88);
              }
            }
          }

          // 2) Sculpted spiraling wind-scoured snow arcs under hovering rotors (ZERO smooth pale circle!)
          if (anyVortex && m === T_SNOW) {
            let swirlVal = 0;
            let troughVal = 0;
            for (let v = 0; v < vCount; v++) {
              const vor = vortices[v];
              if (vor.strength < 0.25) continue;
              const dx = wx - vor.x;
              const dy = (wy - vor.y) * 1.14;
              const r = vor.radius * 0.72;
              const d2 = dx * dx + dy * dy;
              if (d2 >= r * r || d2 < 6) continue;
              const d = Math.sqrt(d2);
              const nd = d / r;
              const ang = Math.atan2(dy, dx);
              const arm = fastSin(ang * 3.0 - d * 0.14 * vor.dir - time * 6.5 + v * 1.9);
              const band = Math.sin(nd * Math.PI);
              const s = arm * band * vor.strength;
              if (s > swirlVal) swirlVal = s;
              const tr = (1 - nd) * (0.55 - arm * 0.45) * vor.strength;
              if (tr > troughVal) troughVal = tr;
            }
            if (swirlVal > 0.56 && bayer < 0.72) {
              buf[bRow + sx] = packABGR(255, 255, 255, 215);
            } else if (troughVal > 0.54 && bayer < (troughVal - 0.38) * 1.4) {
              buf[bRow + sx] = packABGR(142, 178, 214, 155);
            }
            continue;
          }

          if (m !== T_WATER) continue;

          // 3) Subtle sunlit river current glints
          const caust = (wx + ((wy * 2) >> 1) + ((tFlow * 10) | 0)) & 31;
          if (caust < 2 && (hashInt(wx >> 2, wy >> 2) & 11) === 0) {
            buf[bRow + sx] = WATER_SPARKLE;
          }
          if (!anyVortex) continue;

          // 4) DELICATE 1PX SHIMMERING BROKEN WATER RIPPLE ARCS (Moodboard image_2.png craft — ZERO solid Wi-Fi rings!)
          let wavePeak = -2;
          let waveDip = 2;
          let maxAtten = 0;
          const warp = (tone[mRow + wx] - 128) * 0.05;
          for (let v = 0; v < vCount; v++) {
            const vor = vortices[v];
            if (vor.strength < 0.2) continue;
            const dx = wx - vor.x;
            const dy = (wy - vor.y) * 1.15;
            const rMax = vor.radius * 0.92;
            const d2 = dx * dx + dy * dy;
            if (d2 >= rMax * rMax || d2 < 9) continue;
            const d = Math.sqrt(d2);
            const atten = (1 - d / rMax) * vor.strength;
            if (atten > maxAtten) maxAtten = atten;
            const ang = Math.atan2(dy, dx);
            // Break concentric circles into shimmering organic arc dashes!
            const dashMask =
              fastSin(ang * 5.0 + v * 2.3 + d * 0.09 * vor.dir) * 0.55 +
              fastSin(ang * 9.0 - time * 2.8 + d * 0.05) * 0.45;
            if (dashMask < -0.18) continue;
            // Tight crisp 1px ripple frequency (wavelength ~6.5px)
            const wave = fastSin((d + warp) * 0.95 - tWave + v * 1.5);
            const w = wave * atten;
            if (w > wavePeak) wavePeak = w;
            if (w < waveDip) waveDip = w;
          }

          if (maxAtten > 0.14) {
            const sparkle = hashInt(wx, wy) & 7;
            if (wavePeak > 0.78) {
              buf[bRow + sx] = sparkle < 5 ? WATER_CREST_FOAM : WATER_CREST_MID;
            } else if (wavePeak > 0.62 && sparkle < 4) {
              buf[bRow + sx] = WATER_CREST_MID;
            } else if (waveDip < -0.74 && sparkle < 3) {
              buf[bRow + sx] = WATER_TROUGH;
            }
          }
        }
      }

      // ---------- PASS B: VELVETY VERTICAL GRASS + ALPINE TUNDRA + HYPNOTIC SPIRAL WIND EYES ----------
      const startWX = (camXi - 8) & ~1;
      const endWX = camXi + viewW + 8;
      const startWY = (camYi - 8) & ~1;
      const endWY = camYi + viewH + 12;

      for (let gy0 = startWY; gy0 <= endWY; gy0 += 2) {
        if (gy0 < 2 || gy0 >= WORLD_H - 2) continue;
        const mRow = gy0 * WORLD_W;

        for (let gx0 = startWX; gx0 <= endWX; gx0 += 2) {
          if (gx0 < 2 || gx0 >= WORLD_W - 2) continue;
          const idx = mRow + gx0;
          const t = mask[idx];
          if (t !== T_MEADOW && t !== T_AUTUMN && !(t === T_TUNDRA && tundraSnow[idx] === 0)) continue;

          const h = hashInt(gx0, gy0);
          const gx = gx0 + (h & 1);
          const gy = gy0 + ((h >> 1) & 1);
          const patchVal = tone[idx];
          const baseTone = patchVal >> 6; // 0..3 smooth macro sunlight hills

          // Gentle natural breeze swaying the sunlit meadow carpet
          const gust = fastSin(gx * 0.018 + gy * 0.014 - time * 2.1);
          let bx = gust * 1.15 + ((h >> 3) & 1) * 0.5 - 0.25;
          let by = 0;

          let eyeDepth = 0;
          let crestStrength = 0;
          let swirlArmVal = 0;
          let swirlDir = 0;

          // Continuous 2D counter-rotating vortex fluid velocity field with curving spiral arms!
          for (let v = 0; v < vCount; v++) {
            const vor = vortices[v];
            if (vor.strength < 0.15) continue;
            const dx = gx - vor.x;
            const dy = (gy - vor.y) * 1.08;
            // Tighten outer vortex radius slightly so hero VTOL cleanly dominates focal hierarchy!
            const rEff = vor.radius * 0.84 * (0.94 + (patchVal - 128) * 0.0014);
            const d2 = dx * dx + dy * dy;
            if (d2 >= rEff * rEff || d2 < 2) continue;

            const d = Math.sqrt(d2);
            const nd = d / rEff; // 0..1
            const nx = dx / d;
            const ny = dy / d;
            const tx = -ny * vor.dir;
            const ty = nx * vor.dir;
            const ang = Math.atan2(dy, dx);

            // Pronounced swirling spiral-arm grass filaments curling smoothly around each wind eye!
            const spiralA = fastSin(ang * 3.0 - d * 0.11 * vor.dir - time * 5.2 + v * 1.7);
            const spiralB = fastSin(ang * 5.0 - d * 0.16 * vor.dir - time * 6.8 + v * 0.9);
            const arm = spiralA * 0.65 + spiralB * 0.35;

            if (nd < 0.64) {
              // Deep lush jade-teal wind eye: blades combed flat into long curving tangential streamlines!
              const f = (1 - nd / 0.66) * vor.strength;
              const bend = (6.4 + arm * 2.2) * Math.min(1.25, f + 0.52);
              bx += (tx * 0.94 + nx * 0.34) * bend;
              by += (ty * 0.94 + ny * 0.34) * bend * 0.86;
              const ed = Math.min(1, (1 - nd / 0.65) * 1.45) * vor.strength;
              if (ed > eyeDepth) {
                eyeDepth = ed;
                swirlDir = vor.dir;
              }
              if (arm > swirlArmVal) swirlArmVal = arm;
            } else if (nd < 0.92) {
              // Controlled, natural sunlit olive-gold rim lip (~8px thick, NOT a giant neon donut!)
              const rimFrac = (nd - 0.64) / 0.28;
              const crestBell = Math.sin(rimFrac * Math.PI);
              const f = Math.max(0, crestBell) * vor.strength;
              const bend = (4.8 + arm * 1.3) * f;
              bx += (nx * 0.72 + tx * 0.69) * bend;
              by += (ny * 0.72 + ty * 0.69) * bend * 0.86;
              const cs = f * (0.76 + arm * 0.3);
              if (cs > crestStrength) crestStrength = cs;
            }
          }

          // Shockwave blast gusts flattening meadow grass
          let shockHit = false;
          for (let s = 0; s < swCount; s++) {
            const sw = this.shockwaves[s];
            const dx = gx - sw.x;
            const dy = gy - sw.y;
            const d = Math.hypot(dx, dy);
            if (Math.abs(d - sw.radius) < 12 && d > 1) {
              bx += (dx / d) * 6 * sw.life;
              by += (dy / d) * 4.5 * sw.life;
              shockHit = true;
            }
          }

          const bladeH = t === T_TUNDRA ? 3 + ((h >> 4) & 1) : 4 + ((h >> 4) & 3);
          const isFlower = t === T_MEADOW && eyeDepth < 0.1 && crestStrength < 0.2 && (h & 63) === 0 && patchVal > 116;
          const bayerCell = BAYER4[((gy & 3) << 2) + (gx & 3)] / 16;

          let rootCol, midCol, tipCol;
          if (t === T_TUNDRA) {
            const ti = baseTone > 1 ? 1 : 0;
            rootCol = TUNDRA_ROOT[ti];
            midCol = TUNDRA_MID[ti];
            tipCol = (h & 7) === 0 ? TUNDRA_TIP[1] : TUNDRA_TIP[0];
          } else if (t === T_MEADOW) {
            if (eyeDepth > 0.2) {
              // Deep cool jade-teal inner vortex with Bayer-dithered shading & luminous curving grass streams!
              const inBrightArm = swirlArmVal > 0.34;
              const inMidArm = swirlArmVal > 0.05;
              rootCol = eyeDepth > 0.52 && bayerCell > 0.35 ? EYE_DEEP : EYE_ROOT;
              midCol = inBrightArm ? EYE_STREAM : inMidArm ? EYE_MID : EYE_ROOT;
              tipCol = inBrightArm && swirlArmVal > 0.58 ? EYE_STREAM_LIT : inBrightArm ? EYE_STREAM : inMidArm ? EYE_MID : EYE_ROOT;
            } else if (crestStrength > 0.28 || shockHit) {
              // Subtle natural sunlit golden-olive vortex rim feathering organically into meadow!
              const rimDither = crestStrength + (bayerCell - 0.5) * 0.22;
              rootCol = MEADOW_ROOT[Math.min(3, baseTone + 1)];
              midCol = rimDither > 0.55 ? CREST_LIT : CREST_MID;
              tipCol = rimDither > 0.72 || shockHit ? CREST_SUN : CREST_LIT;
            } else {
              // Restful velvety sunlit vertical meadow grass blades with charming tiny wildflowers!
              const sunShift = gust > 0.52 ? 1 : 0;
              const ti = Math.min(3, baseTone + sunShift);
              rootCol = MEADOW_ROOT[baseTone];
              midCol = MEADOW_MID[ti];
              tipCol = isFlower ? FLOWER_COLORS[(h >> 6) & 3] : MEADOW_TIP[ti];
            }
          } else {
            if (eyeDepth > 0.24) {
              rootCol = AUTUMN_EYE;
              midCol = AUTUMN_EYE;
              tipCol = AUTUMN_ROOT[1];
            } else if (crestStrength > 0.28 || shockHit) {
              rootCol = AUTUMN_ROOT[2];
              midCol = AUTUMN_TIP[2];
              tipCol = AUTUMN_CREST;
            } else {
              rootCol = AUTUMN_ROOT[baseTone];
              midCol = AUTUMN_MID[baseTone];
              tipCol = AUTUMN_TIP[baseTone];
            }
          }

          const sx0 = gx - camXi;
          const sy0 = gy - camYi;
          const bendMag = Math.abs(bx) + Math.abs(by);
          const upH = bladeH * Math.max(0.12, 1 - bendMag / (bladeH * 2.1));

          // Plot curved multi-segment grass blade (extra curving streamline steps inside wind eyes!)
          if (sx0 >= 0 && sx0 < viewW && sy0 >= 0 && sy0 < viewH) buf[sy0 * viewW + sx0] = rootCol;
          if (eyeDepth > 0.22 && swirlArmVal > 0.12) {
            // Sweeping 5-step curved tangential grass-stream arc inside the vortex!
            const curveX = -by * 0.18 * swirlDir;
            const curveY = bx * 0.18 * swirlDir;
            for (let s = 1; s <= 5; s++) {
              const f = s * 0.2;
              const arc = f * (1 - f) * 2.2;
              const px = (sx0 + bx * f + curveX * arc) | 0;
              const py = (sy0 - upH * f + by * f * 0.92 + curveY * arc) | 0;
              if (px >= 0 && px < viewW && py >= 0 && py < viewH) {
                buf[py * viewW + px] = s <= 1 ? rootCol : s <= 3 ? midCol : tipCol;
              }
            }
          } else {
            const x1 = (sx0 + bx * 0.34) | 0;
            const y1 = (sy0 - upH * 0.34 + by * 0.28) | 0;
            if (x1 >= 0 && x1 < viewW && y1 >= 0 && y1 < viewH) buf[y1 * viewW + x1] = rootCol;
            const x2 = (sx0 + bx * 0.7) | 0;
            const y2 = (sy0 - upH * 0.7 + by * 0.62) | 0;
            if (x2 >= 0 && x2 < viewW && y2 >= 0 && y2 < viewH) buf[y2 * viewW + x2] = midCol;
            const x3 = (sx0 + bx) | 0;
            const y3 = (sy0 - upH + by * 0.92) | 0;
            if (x3 >= 0 && x3 < viewW && y3 >= 0 && y3 < viewH) {
              buf[y3 * viewW + x3] = tipCol;
              if (isFlower && x3 + 1 < viewW) buf[y3 * viewW + x3 + 1] = tipCol;
            }
          }
        }
      }

      this._fxCtx.putImageData(this._fxImg, 0, 0);
      ctx.drawImage(this._fxCanvas, 0, 0);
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

      // Animated white lap-foam & downstream wake wrapping around river boulders & timber pier!
      if (
        p.type.startsWith('riverRock') ||
        p.type.startsWith('snowRock') ||
        p.type === 'riverPier'
      ) {
        if (this.getTerrainAt(p.x - 5, p.y) === T_WATER || this.getTerrainAt(p.x + 8, p.y) === T_WATER) {
          ctx.fillStyle = 'rgba(228, 250, 255, 0.56)';
          const w = p.type === 'riverPier' ? 32 : Math.round(16 * p.scale);
          ctx.fillRect(Math.round(sx - w * 0.5), Math.round(sy + 2), w, 2);
          ctx.fillStyle = 'rgba(130, 224, 240, 0.36)';
          ctx.fillRect(Math.round(sx - w * 0.35), Math.round(sy + 4), Math.round(w * 0.7), 2);
        }
      }

      const isTree = p.type.startsWith('sakura') || p.type.startsWith('pine') || p.type === 'etherFern';

      S.drawStackShadow(ctx, stack, sx, sy, {
        angle: p.angle,
        alt: p.type === 'brassRingGate' || p.type === 'weatherSpire' ? 14 : p.type === 'windTurbine' ? 12 : isTree ? 9 : 6,
        scale: p.scale,
        alpha: isTree ? 0.36 : 0.32,
        extraX: isTree ? 8 : 4,
        extraY: isTree ? 5 : 3,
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
          : p.type === 'monolithPillar' || p.type === 'bridgePylon'
          ? 1.3
          : 1.15;

      S.drawStack(ctx, stack, sx, sy, {
        angle: p.angle,
        alt: 0,
        scale: p.scale,
        sliceStep: step,
        roll: p.swayX || 0,
        pitch: p.swayY || 0,
      });

      if (p.type === 'controlTower') {
        const topY = sy - 21 * 1.15;
        ctx.save();
        ctx.translate(Math.round(sx), Math.round(topY - 2));
        ctx.rotate(time * 2.4);
        ctx.fillStyle = '#f2e8d0';
        ctx.fillRect(-9, -1, 18, 2);
        ctx.fillStyle = '#ef542b';
        ctx.fillRect(7, -2, 3, 4);
        ctx.restore();
      }

      if (p.type === 'windTurbine') {
        const hubX = sx + 5;
        const hubY = sy - 24 * 1.15 - 1;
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
          ctx.fillStyle = '#f2ead8';
          ctx.fillRect(1, -1, 28, 3);
          ctx.fillStyle = '#e84a24';
          ctx.fillRect(23, -1, 6, 3);
        }
        ctx.fillStyle = '#dfa540';
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    }

    renderWindsocks(ctx, camX, camY, viewW, viewH, time) {
      for (let i = 0; i < this.windsocks.length; i++) {
        const ws = this.windsocks[i];
        const sx = Math.round(ws.x - camX);
        const sy = Math.round(ws.y - camY);
        if (sx < -30 || sx > viewW + 30 || sy < -30 || sy > viewH + 30) continue;

        ctx.fillStyle = 'rgba(14, 22, 36, 0.38)';
        ctx.fillRect(sx + 2, sy - 1, 20, 4);
        ctx.fillStyle = '#737f8e';
        ctx.fillRect(sx - 4, sy - 2, 8, 4);
        ctx.fillStyle = '#d49a3a';
        ctx.fillRect(sx - 3, sy - 2, 6, 1);

        // Pole (soft shaded steel, no heavy black outline)
        ctx.fillStyle = '#485466';
        ctx.fillRect(sx - 1, sy - 24, 2, 23);
        ctx.fillStyle = '#dce4ee';
        ctx.fillRect(sx - 1, sy - 24, 1, 22);

        const cos = Math.cos(ws.dir);
        const sin = Math.sin(ws.dir) * 0.45;
        for (let seg = 0; seg < 5; seg++) {
          const flutter = Math.sin(time * (10 + ws.whip * 8) - seg * 0.9) * (1.2 + ws.whip * 1.4) * (seg / 4);
          const bx = sx + Math.round(cos * (3 + seg * 3.2));
          const by = sy - 23 + Math.round(sin * (3 + seg * 3.2) + flutter + (1 - Math.min(1, ws.whip)) * seg * 1.4);
          const h = Math.max(3, 7 - seg);
          ctx.fillStyle = seg % 2 === 0 ? '#e64924' : '#f5efe2';
          ctx.fillRect(bx, by - Math.floor(h / 2), 3, h);
          ctx.fillStyle = seg % 2 === 0 ? '#a82c16' : '#c8c0b2';
          ctx.fillRect(bx, by + Math.floor(h / 2), 3, 1);
        }
      }
    }

    _stackForProp(type) {
      const S = this.sprites;
      switch (type) {
        case 'sakuraTree': return S.sakuraTree;
        case 'sakuraTall': return S.sakuraTall;
        case 'sakuraYoung': return S.sakuraYoung;
        case 'pineGreen': return S.pineGreen;
        case 'pineGreenTall': return S.pineGreenTall;
        case 'pineGreenWide': return S.pineGreenWide;
        case 'pineSnow': return S.pineSnow;
        case 'pineSnowTall': return S.pineSnowTall;
        case 'pineSnowWide': return S.pineSnowWide;
        case 'pineAutumn': return S.pineAutumn;
        case 'etherFern': return S.etherFern;
        case 'riverRockA': return S.riverRockA;
        case 'riverRockB': return S.riverRockB;
        case 'riverRockC': return S.riverRockC;
        case 'snowRockA': return S.snowRockA;
        case 'snowRockB': return S.snowRockB;
        case 'snowRockC': return S.snowRockC;
        case 'snowRock': return S.snowRockA;
        case 'crystalCluster': return S.crystalCluster;
        case 'supplyDepot': return S.supplyDepot;
        case 'supplyDepotSnow': return S.supplyDepotSnow;
        case 'bridgePylon': return S.bridgePylon;
        case 'riverPier': return S.riverPier;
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
        if (m.y < 660) ctx.fillStyle = 'rgba(242, 250, 255, 0.85)';
        else if (m.x < 1150 && m.kind === 'petal') ctx.fillStyle = 'rgba(252, 188, 214, 0.9)';
        else if (m.x > 1340) ctx.fillStyle = 'rgba(122, 232, 245, 0.72)';
        else ctx.fillStyle = 'rgba(255, 244, 198, 0.68)';
        ctx.fillRect(sx | 0, sy | 0, m.size, m.size);
      }
    }
  }

  global.SkyWorld = SkyWorld;
  global.WORLD_CONST = { WORLD_W, WORLD_H, T_ABYSS, T_WATER, T_BRIDGE, T_PAD, T_SNOW, T_TUNDRA };
})(window);
