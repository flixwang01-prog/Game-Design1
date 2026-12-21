/* ==========================================================================
   GALEFALCON: SKY-CHASM — Pure 2D Pixel-Slice Stacking Engine (Zero 3D Engine)
   All aircraft, bosses, turrets, pine trees, monoliths, arches & towers are
   procedurally sculpted into stacked 2D pixel slices with sunlit shading.
   ========================================================================== */
(function (global) {
  'use strict';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function shadeColor(hex, factor) {
    const [r, g, b] = hexToRgb(hex);
    const nr = Math.max(0, Math.min(255, Math.round(r * factor)));
    const ng = Math.max(0, Math.min(255, Math.round(g * factor)));
    const nb = Math.max(0, Math.min(255, Math.round(b * factor)));
    return `rgb(${nr},${ng},${nb})`;
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function circlePx(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    const r2 = r * r;
    const minX = Math.floor(cx - r);
    const maxX = Math.ceil(cx + r);
    const minY = Math.floor(cy - r);
    const maxY = Math.ceil(cy + r);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  // Helper to build a pre-baked array of slice canvases + flash-white silhouette slices
  function buildStack(w, h, numSlices, drawSliceFn) {
    const slices = [];
    const flashSlices = [];
    const shadow = makeCanvas(w, h);

    for (let z = 0; z < numSlices; z++) {
      const { c, ctx } = makeCanvas(w, h);
      const t = numSlices > 1 ? z / (numSlices - 1) : 1;
      // Vertical ambient occlusion + sunlit upper highlight
      const light = 0.62 + t * 0.48;
      drawSliceFn(ctx, z, numSlices, light, w / 2, h / 2);
      slices.push(c);

      // Accumulate crisp shadow silhouette
      shadow.ctx.drawImage(c, 0, 0);

      // White hit-flash version
      const fl = makeCanvas(w, h);
      fl.ctx.drawImage(c, 0, 0);
      fl.ctx.globalCompositeOperation = 'source-in';
      fl.ctx.fillStyle = '#fff5dc';
      fl.ctx.fillRect(0, 0, w, h);
      flashSlices.push(fl.c);
    }

    // Tint shadow silhouette into cool deep slate
    shadow.ctx.globalCompositeOperation = 'source-in';
    shadow.ctx.fillStyle = '#0d1626';
    shadow.ctx.fillRect(0, 0, w, h);

    return { w, h, slices, flashSlices, shadow: shadow.c };
  }

  /* ------------------------------------------------------------------------
     1. PLAYER: "岚隼-IX" (GALEFALCON-IX) Twin-Tiltrotor Gunship
        Nose points RIGHT (+X) in local sprite space so angle=0 faces East.
     ------------------------------------------------------------------------ */
  function createGalefalconBody() {
    // 46x46 canvas, 18 vertical pixel slices
    return buildStack(46, 46, 18, (ctx, z, total, light, cx, cy) => {
      const hull = shadeColor('#d9d0bd', light);       // Warm ivory-titanium armor
      const hullDark = shadeColor('#495970', light);   // Deep alpine slate
      const trim = shadeColor('#df5431', light);       // Bold vermilion squadron stripe
      const brass = shadeColor('#d7a247', light);      // Burnished brass accents
      const gun = shadeColor('#2b3648', light);        // Gunmetal
      const glass = z >= 12 ? '#98f1f5' : '#43b3c4';   // Cockpit cyan-teal glass

      // Lower chin turret & belly cargo bay (slices 0..5)
      if (z >= 0 && z <= 4) {
        px(ctx, cx - 10, cy - 4, 21, 8, hullDark);
        px(ctx, cx + 10, cy - 2, 7, 4, gun); // Chin autocannon barrels
        if (z === 2) {
          px(ctx, cx + 16, cy - 2, 4, 1, '#92a4bd');
          px(ctx, cx + 16, cy + 1, 4, 1, '#92a4bd');
        }
      }

      // Main armored fuselage (slices 3..12)
      if (z >= 3 && z <= 12) {
        const taper = z >= 10 ? 1 : 0;
        px(ctx, cx - 14 + taper, cy - 5 + taper, 29 - taper * 2, 10 - taper * 2, hull);
        // Sculpted nose cone
        px(ctx, cx + 12, cy - 4 + taper, 6 - taper, 8 - taper * 2, hull);
        px(ctx, cx + 17, cy - 2, 3 - taper, 4, z >= 7 ? trim : hullDark);
        // Vermilion racing stripe down the flanks
        if (z >= 7 && z <= 10) {
          px(ctx, cx - 10, cy - 5, 18, 1, trim);
          px(ctx, cx - 10, cy + 4, 18, 1, trim);
        }
        // Exhaust port rear glow
        if (z >= 5 && z <= 9) {
          px(ctx, cx - 16, cy - 3, 2, 6, '#232f40');
          px(ctx, cx - 15, cy - 2, 1, 4, '#ff9847');
        }
      }

      // Swept heavy main wings + missile hardpoints (slices 6..10)
      if (z >= 6 && z <= 10) {
        const wingW = z === 8 ? 10 : 8;
        const span = z >= 7 && z <= 9 ? 17 : 15;
        // Wing main spar
        px(ctx, cx - 4, cy - span, wingW, span * 2, hull);
        // Swept leading edge trim
        px(ctx, cx + wingW - 5, cy - span + 1, 2, span * 2 - 2, trim);
        // Inner dark louver vents
        px(ctx, cx - 3, cy - 11, 4, 4, hullDark);
        px(ctx, cx - 3, cy + 7, 4, 4, hullDark);
        // Wingtip brass tilt-ring mounts
        px(ctx, cx - 1, cy - span - 1, 5, 3, brass);
        px(ctx, cx - 1, cy + span - 2, 5, 3, brass);
      }

      // Missile pods slung under wings (slices 4..6)
      if (z >= 4 && z <= 6) {
        px(ctx, cx - 2, cy - 11, 7, 3, gun);
        px(ctx, cx - 2, cy + 8, 7, 3, gun);
        px(ctx, cx + 5, cy - 10, 1, 1, '#ff6e42');
        px(ctx, cx + 5, cy + 9, 1, 1, '#ff6e42');
      }

      // Armored cockpit canopy (slices 9..14)
      if (z >= 9 && z <= 14) {
        const w = 13 - (z - 9) * 1.4;
        const h = Math.max(2, 7 - (z - 9));
        px(ctx, cx + 2, cy - h / 2, w, h, glass);
        // Canopy dark frame ribs
        px(ctx, cx + 6, cy - h / 2, 1, h, hullDark);
        // Specular sunlit glint on top
        if (z >= 13) {
          px(ctx, cx + 4, cy - 1, 4, 1, '#ffffff');
        }
      }

      // Dorsal spine turbine ridge (slices 12..16)
      if (z >= 12 && z <= 16) {
        px(ctx, cx - 11, cy - 3, 12, 6, hullDark);
        px(ctx, cx - 9, cy - 2, 9, 4, hull);
        if (z === 15 || z === 16) {
          px(ctx, cx - 7, cy - 1, 6, 2, brass);
        }
      }

      // Twin canted V-Tail stabilizers (slices 8..17)
      if (z >= 8 && z <= 17) {
        const spread = 4 + Math.floor((z - 8) * 0.65);
        px(ctx, cx - 19, cy - spread - 1, 6, 2, hull);
        px(ctx, cx - 19, cy + spread - 1, 6, 2, hull);
        if (z >= 14) {
          px(ctx, cx - 20, cy - spread - 1, 3, 2, trim);
          px(ctx, cx - 20, cy + spread - 1, 3, 2, trim);
        }
      }
    });
  }

  // Wingtip Tiltrotor Nacelle Pod (small 14x14, 7 slices)
  function createNacellePod() {
    return buildStack(14, 14, 7, (ctx, z, total, light, cx, cy) => {
      const pod = shadeColor('#47576e', light);
      const cap = shadeColor('#d9a243', light);
      const stripe = shadeColor('#e65532', light);
      px(ctx, cx - 4, cy - 3, 9, 6, pod);
      if (z >= 3 && z <= 5) {
        px(ctx, cx - 5, cy - 2, 10, 4, shadeColor('#d7ceba', light));
        px(ctx, cx + 2, cy - 2, 2, 4, stripe);
      }
      if (z === 6) {
        px(ctx, cx - 2, cy - 2, 4, 4, cap);
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. ENEMIES & BOSS (All Pure 2D Pixel-Slice Stacked!)
     ------------------------------------------------------------------------ */
  function createDartDrone() {
    // 26x26, 10 slices — sleek crimson-slate interceptor
    return buildStack(26, 26, 10, (ctx, z, total, light, cx, cy) => {
      const dark = shadeColor('#2c3648', light);
      const red = shadeColor('#d6402c', light);
      const pale = shadeColor('#cfc5b4', light);
      if (z >= 2 && z <= 7) {
        px(ctx, cx - 8, cy - 2, 16, 4, dark);
        px(ctx, cx + 6, cy - 1, 5, 2, red);
      }
      if (z >= 3 && z <= 6) {
        // Forward-swept dart wings
        px(ctx, cx - 5, cy - 10, 5, 20, dark);
        px(ctx, cx - 2, cy - 8, 5, 16, red);
        px(ctx, cx + 1, cy - 5, 4, 10, pale);
      }
      if (z >= 6 && z <= 9) {
        px(ctx, cx - 1, cy - 2, 6, 4, '#ffbf47');
        if (z === 9) px(ctx, cx + 1, cy - 1, 3, 2, '#fff5cc');
      }
    });
  }

  function createShieldCorvette() {
    // 38x38, 15 slices — heavy armored gunboat
    return buildStack(38, 38, 15, (ctx, z, total, light, cx, cy) => {
      const armor = shadeColor('#3e4959', light);
      const plate = shadeColor('#6f7b8a', light);
      const brass = shadeColor('#cf963c', light);
      const ember = shadeColor('#e04c2c', light);

      if (z >= 1 && z <= 10) {
        // Twin catamaran prow
        px(ctx, cx - 12, cy - 12, 22, 6, armor);
        px(ctx, cx - 12, cy + 6, 22, 6, armor);
        // Central armored bridge deck
        px(ctx, cx - 10, cy - 7, 18, 14, plate);
        if (z >= 6 && z <= 9) {
          px(ctx, cx + 8, cy - 11, 5, 4, brass);
          px(ctx, cx + 8, cy + 7, 5, 4, brass);
          px(ctx, cx - 13, cy - 10, 2, 3, '#ff7d3b');
          px(ctx, cx - 13, cy + 7, 2, 3, '#ff7d3b');
        }
      }
      if (z >= 9 && z <= 14) {
        px(ctx, cx - 6, cy - 5, 11, 10, armor);
        px(ctx, cx - 4, cy - 3, 7, 6, z >= 12 ? ember : brass);
        if (z === 14) {
          px(ctx, cx - 2, cy - 2, 4, 4, '#ffd770');
        }
      }
    });
  }

  function createValkyrieAce() {
    // 40x40, 16 slices — rival obsidian-vermilion twin-tiltrotor ace
    return buildStack(40, 40, 16, (ctx, z, total, light, cx, cy) => {
      const dark = shadeColor('#252b38', light);
      const crimson = shadeColor('#c9322a', light);
      const gold = shadeColor('#e0ab43', light);
      if (z >= 2 && z <= 11) {
        px(ctx, cx - 13, cy - 4, 26, 8, dark);
        px(ctx, cx + 11, cy - 2, 6, 4, crimson);
      }
      if (z >= 5 && z <= 9) {
        px(ctx, cx - 3, cy - 15, 8, 30, dark);
        px(ctx, cx + 1, cy - 14, 3, 28, crimson);
        px(ctx, cx - 1, cy - 16, 5, 3, gold);
        px(ctx, cx - 1, cy + 13, 5, 3, gold);
      }
      if (z >= 10 && z <= 15) {
        px(ctx, cx + 1, cy - 3, 9, 6, '#ff6136');
        if (z >= 13) px(ctx, cx + 3, cy - 1, 4, 2, '#fff0b3');
      }
      if (z >= 8 && z <= 15) {
        const s = 3 + Math.floor((z - 8) * 0.7);
        px(ctx, cx - 17, cy - s - 1, 5, 2, crimson);
        px(ctx, cx - 17, cy + s - 1, 5, 2, crimson);
      }
    });
  }

  function createWingmanDrone() {
    // 18x18, 8 slices — allied ivory-cyan escort drone
    return buildStack(18, 18, 8, (ctx, z, total, light, cx, cy) => {
      const ivory = shadeColor('#e8dec8', light);
      const cyan = '#63e3ee';
      if (z >= 1 && z <= 5) {
        px(ctx, cx - 5, cy - 6, 7, 12, ivory);
        px(ctx, cx + 1, cy - 3, 5, 6, ivory);
      }
      if (z >= 4 && z <= 7) {
        px(ctx, cx - 2, cy - 2, 5, 4, cyan);
      }
    });
  }

  function createLeviathanBoss() {
    // 114x92, 26 slices — colossal floating sky dreadnought!
    return buildStack(114, 92, 26, (ctx, z, total, light, cx, cy) => {
      const hullDark = shadeColor('#273142', light);
      const hullMid = shadeColor('#49576d', light);
      const hullLight = shadeColor('#8894a3', light);
      const brass = shadeColor('#d49c3d', light);
      const crimson = shadeColor('#d9442b', light);

      // Lower keel & lift-fan cowlings (slices 0..8)
      if (z >= 0 && z <= 8) {
        px(ctx, cx - 42, cy - 18, 84, 36, hullDark);
        // Four corner lift-fan bays
        for (const ox of [-28, 22]) {
          for (const oy of [-32, 32]) {
            circlePx(ctx, cx + ox, cy + oy, 11, hullDark);
            circlePx(ctx, cx + ox, cy + oy, 7, '#141c28');
          }
        }
      }

      // Main armored dreadnought deck & heavy wings (slices 6..17)
      if (z >= 6 && z <= 17) {
        px(ctx, cx - 46, cy - 20, 92, 40, hullMid);
        // Tapered armored prow
        px(ctx, cx + 42, cy - 13, 10, 26, hullMid);
        px(ctx, cx + 49, cy - 7, 6, 14, brass);
        // Broad side nacelles & quad rotor rings
        px(ctx, cx - 34, cy - 34, 64, 68, hullMid);
        for (const ox of [-26, 22]) {
          for (const oy of [-31, 31]) {
            circlePx(ctx, cx + ox, cy + oy, 12, brass);
            circlePx(ctx, cx + ox, cy + oy, 8, '#172336');
            // Glowing cyan turbine core inside fan
            if (z >= 10 && z <= 14) {
              circlePx(ctx, cx + ox, cy + oy, 3, '#5ae2eb');
            }
          }
        }
        // Deck armor plates & crimson battle stripes
        if (z >= 12) {
          px(ctx, cx - 38, cy - 16, 76, 32, hullLight);
          px(ctx, cx - 36, cy - 14, 72, 3, crimson);
          px(ctx, cx - 36, cy + 11, 72, 3, crimson);
          // Central exposed reactor core glow
          px(ctx, cx - 8, cy - 7, 18, 14, '#26141a');
          px(ctx, cx - 5, cy - 4, 12, 8, '#ff7738');
          if (z >= 15) {
            px(ctx, cx - 3, cy - 2, 8, 4, '#fff2b8');
          }
        }
      }

      // Command citadel superstructure (slices 17..25)
      if (z >= 17 && z <= 25) {
        const shrink = z - 17;
        px(ctx, cx - 34 + shrink, cy - 11 + Math.floor(shrink * 0.5), 34 - shrink * 1.5, 22 - shrink, hullMid);
        if (z >= 20 && z <= 23) {
          // Glowing command bridge visor
          px(ctx, cx - 6, cy - 6, 4, 12, '#78f2ff');
        }
        if (z >= 22) {
          px(ctx, cx - 24, cy - 3, 14, 6, brass);
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. STACKED ARCHITECTURE & NATURE PROPS (Grand Scenery!)
     ------------------------------------------------------------------------ */
  function createPineTree(variant) {
    // 28x28, 15 slices — lush stacked alpine conifer
    const palette =
      variant === 'snow'
        ? ['#234447', '#356666', '#568d87', '#d8eef2', '#ffffff']
        : variant === 'autumn'
        ? ['#5c2a1e', '#943c24', '#c95c2b', '#e68c35', '#f5c058']
        : ['#1d3b32', '#2b5743', '#3e7752', '#5b995e', '#84bd6c'];

    return buildStack(28, 28, 15, (ctx, z, total, light, cx, cy) => {
      if (z <= 3) {
        // Bark trunk
        circlePx(ctx, cx, cy, 2.2, '#4c3628');
      }
      if (z >= 2) {
        const tier = (z - 2) / 12;
        const r = Math.max(1.2, (1 - tier) * 11.2 + ((z % 3 === 0) ? 1.8 : 0));
        const colIdx = Math.min(palette.length - 1, Math.floor(tier * palette.length));
        const baseCol = palette[colIdx];
        // Irregular pine boughs (5-lobed star)
        for (let b = 0; b < 5; b++) {
          const ang = (b * Math.PI * 2) / 5 + z * 0.55;
          const bx = cx + Math.cos(ang) * (r * 0.42);
          const by = cy + Math.sin(ang) * (r * 0.42);
          circlePx(ctx, bx, by, Math.max(1.2, r * 0.62), baseCol);
        }
        circlePx(ctx, cx, cy, Math.max(1.2, r * 0.65), shadeColor(baseCol, 1.08));
        // Snow-cap or sun-kissed rim on top-left
        if (variant === 'snow' && z >= 8) {
          circlePx(ctx, cx - r * 0.18, cy - r * 0.18, Math.max(1, r * 0.45), '#f2fbff');
        }
      }
    });
  }

  function createControlTower() {
    // 38x38, 18 slices — aerodrome control tower
    return buildStack(38, 38, 18, (ctx, z, total, light, cx, cy) => {
      const stone = shadeColor('#8c887d', light);
      const dark = shadeColor('#3c4759', light);
      const brass = shadeColor('#d9a441', light);
      const trim = shadeColor('#de5633', light);

      if (z <= 9) {
        const r = 11 - z * 0.35;
        px(ctx, cx - r, cy - r, r * 2, r * 2, stone);
        px(ctx, cx - r + 2, cy - r + 2, r * 2 - 4, r * 2 - 4, dark);
        if (z === 4 || z === 5) {
          px(ctx, cx - r, cy - 2, r * 2, 4, trim);
        }
      } else if (z <= 14) {
        // Flared observation deck
        px(ctx, cx - 12, cy - 12, 24, 24, dark);
        if (z >= 11 && z <= 13) {
          px(ctx, cx - 11, cy - 11, 22, 22, '#69e5eb');
          px(ctx, cx - 9, cy - 9, 18, 18, dark);
        }
      } else {
        // Roof & brass radar collar
        const s = 12 - (z - 14) * 2;
        px(ctx, cx - s, cy - s, s * 2, s * 2, stone);
        if (z === 17) {
          circlePx(ctx, cx, cy, 4, brass);
        }
      }
    });
  }

  function createHangar() {
    // 56x40, 12 slices — ribbed vaulted aircraft hangar
    return buildStack(56, 40, 12, (ctx, z, total, light, cx, cy) => {
      const wall = shadeColor('#6f7885', light);
      const roof = shadeColor('#c7beaa', light);
      const stripe = shadeColor('#d9502e', light);
      const archH = Math.max(4, Math.round(16 * Math.cos((z / 12) * Math.PI * 0.45)));
      px(ctx, cx - 24, cy - archH, 48, archH * 2, z >= 5 ? roof : wall);
      // Ribbed steel bands
      for (let x = -20; x <= 20; x += 10) {
        px(ctx, cx + x, cy - archH, 2, archH * 2, shadeColor('#414c5c', light));
      }
      if (z === 10 || z === 11) {
        px(ctx, cx - 16, cy - 3, 32, 6, stripe);
      }
    });
  }

  function createMonolithPillar() {
    // 32x32, 24 slices — monumental ancient basalt & brass obelisk
    return buildStack(32, 32, 24, (ctx, z, total, light, cx, cy) => {
      const basalt = shadeColor('#49505e', light);
      const highlight = shadeColor('#7e8491', light);
      const brass = shadeColor('#d9a343', light);
      const t = z / 23;
      const rad = Math.max(4, Math.round(12 - t * 5));
      px(ctx, cx - rad, cy - rad, rad * 2, rad * 2, basalt);
      px(ctx, cx - rad, cy - rad, rad * 2, 2, highlight);
      // Horizontal brass rings
      if (z === 6 || z === 14 || z === 20) {
        px(ctx, cx - rad - 1, cy - rad - 1, rad * 2 + 2, rad * 2 + 2, brass);
      }
      // Glowing cyan rune core near crown
      if (z >= 16 && z <= 19) {
        px(ctx, cx - 2, cy - rad, 4, rad * 2, '#69e7ee');
        px(ctx, cx - rad, cy - 2, rad * 2, 4, '#69e7ee');
      }
      if (z >= 22) {
        px(ctx, cx - 3, cy - 3, 6, 6, '#ffe594');
      }
    });
  }

  function createBrassRingGate() {
    // 120x36, 26 slices — Colossal Ancient Brass & Basalt Sky-Gate spanning overhead!
    return buildStack(120, 36, 26, (ctx, z, total, light, cx, cy) => {
      const stone = shadeColor('#555b69', light);
      const stoneTop = shadeColor('#94979e', light);
      const brass = shadeColor('#d9a140', light);
      const copper = shadeColor('#4fa394', light); // Verdigris weathered patina!

      // Twin colossal side piers (slices 0..25)
      px(ctx, cx - 54, cy - 12, 22, 24, stone);
      px(ctx, cx + 32, cy - 12, 22, 24, stone);
      px(ctx, cx - 52, cy - 10, 18, 20, z % 6 === 0 ? brass : stoneTop);
      px(ctx, cx + 34, cy - 10, 18, 20, z % 6 === 0 ? brass : stoneTop);

      // Verdigris copper ornaments
      if (z >= 10 && z <= 18) {
        px(ctx, cx - 47, cy - 13, 8, 26, copper);
        px(ctx, cx + 39, cy - 13, 8, 26, copper);
      }

      // Massive overhead arch lintel & celestial ring (slices 18..25)
      if (z >= 18) {
        const spanW = 104 - (z - 18) * 3;
        const thick = 16 - (z - 18);
        px(ctx, cx - spanW / 2, cy - thick / 2, spanW, thick, z >= 23 ? brass : stoneTop);
        if (z === 21 || z === 22) {
          px(ctx, cx - 38, cy - 3, 76, 6, copper);
          px(ctx, cx - 10, cy - 5, 20, 10, '#72f0f5');
        }
        if (z === 25) {
          px(ctx, cx - 16, cy - 4, 32, 8, '#ffe699');
        }
      }
    });
  }

  function createWindTurbineMast() {
    // 26x26, 22 slices — tall alpine wind-turbine pylon
    return buildStack(26, 26, 22, (ctx, z, total, light, cx, cy) => {
      const white = shadeColor('#e3dac5', light);
      const band = shadeColor('#df5431', light);
      const brass = shadeColor('#cfa048', light);
      const r = Math.max(2.5, 7 - (z / 22) * 4);
      circlePx(ctx, cx, cy, r, (z >= 13 && z <= 15) ? band : white);
      if (z >= 19) {
        px(ctx, cx - 5, cy - 3, 11, 6, white);
        px(ctx, cx + 4, cy - 2, 3, 4, brass);
      }
    });
  }

  function createFuelSilo() {
    // 24x24, 11 slices — shootable volatile fuel tank
    return buildStack(24, 24, 11, (ctx, z, total, light, cx, cy) => {
      const tank = shadeColor('#d95a32', light);
      const ivory = shadeColor('#ebe1cb', light);
      const cap = shadeColor('#465263', light);
      circlePx(ctx, cx, cy, 8, (z >= 4 && z <= 6) ? ivory : tank);
      if (z === 9 || z === 10) {
        circlePx(ctx, cx, cy, 6, cap);
        circlePx(ctx, cx, cy, 2.5, '#ffcb47');
      }
    });
  }

  function createTurretBase() {
    // 32x32, 10 slices — armored cliff bastion
    return buildStack(32, 32, 10, (ctx, z, total, light, cx, cy) => {
      const stone = shadeColor('#616975', light);
      const iron = shadeColor('#363f4f', light);
      const brass = shadeColor('#cc943b', light);
      const r = 13 - z * 0.3;
      px(ctx, cx - r, cy - r, r * 2, r * 2, stone);
      if (z >= 7) {
        circlePx(ctx, cx, cy, 9, iron);
        circlePx(ctx, cx, cy, 7, brass);
      }
    });
  }

  function createTurretHead() {
    // 34x26, 9 slices — rotating twin-barrel flak gun
    return buildStack(34, 26, 9, (ctx, z, total, light, cx, cy) => {
      const iron = shadeColor('#3a4557', light);
      const red = shadeColor('#d6452d', light);
      const barrel = shadeColor('#96a3b3', light);
      if (z >= 1 && z <= 7) {
        px(ctx, cx - 8, cy - 7, 15, 14, iron);
        if (z >= 4 && z <= 6) {
          px(ctx, cx + 6, cy - 4, 11, 2, barrel);
          px(ctx, cx + 6, cy + 2, 11, 2, barrel);
          px(ctx, cx - 6, cy - 5, 8, 10, red);
        }
      }
      if (z === 8) {
        px(ctx, cx - 4, cy - 3, 6, 6, '#e0ac48');
      }
    });
  }

  /* ------------------------------------------------------------------------
     STACK RENDERER (Pure 2D Canvas — Zero 3D Engine!)
     ------------------------------------------------------------------------ */
  function drawStack(ctx, stack, sx, sy, opts = {}) {
    const angle = opts.angle || 0;
    const alt = opts.alt || 0;
    const scale = opts.scale || 1;
    const sliceStep = (opts.sliceStep || 1.15) * scale;
    const roll = opts.roll || 0;   // subtle lateral slice shift for banking!
    const pitch = opts.pitch || 0; // subtle forward/back slice shift
    const flash = !!opts.flash;
    const arr = flash ? stack.flashSlices : stack.slices;
    const hw = stack.w * 0.5;
    const hh = stack.h * 0.5;

    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    const fwdX = Math.cos(angle);
    const fwdY = Math.sin(angle);

    for (let i = 0; i < arr.length; i++) {
      const bank = (i - arr.length * 0.4) * 0.22;
      const ox = (perpX * roll + fwdX * pitch) * bank * scale;
      const oy = (perpY * roll + fwdY * pitch) * bank * scale - alt - i * sliceStep;
      ctx.save();
      ctx.translate(Math.round(sx + ox), Math.round(sy + oy));
      if (angle !== 0) ctx.rotate(angle);
      if (scale !== 1) ctx.scale(scale, scale);
      ctx.drawImage(arr[i], -hw, -hh);
      ctx.restore();
    }
  }

  function drawStackShadow(ctx, stack, sx, sy, opts = {}) {
    const angle = opts.angle || 0;
    const alt = opts.alt || 0;
    const scale = opts.scale || 1;
    const alpha = opts.alpha !== undefined ? opts.alpha : 0.34;
    const sunX = 0.62;
    const sunY = 0.48;
    const ox = alt * sunX + (opts.extraX || 0);
    const oy = alt * sunY + (opts.extraY || 0);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(sx + ox), Math.round(sy + oy));
    if (angle !== 0) ctx.rotate(angle);
    ctx.scale(scale * (1 - Math.min(0.28, alt * 0.004)), scale * (1 - Math.min(0.28, alt * 0.004)));
    ctx.drawImage(stack.shadow, -stack.w * 0.5, -stack.h * 0.5);
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     SPECIALIZED TWIN-TILTROTOR RENDERER FOR GALEFALCON-IX & VALKYRIE ACE
     Renders fuselage stack + left/right articulated nacelles + counter-rotating
     rotor discs + tip vortex trails + afterburner plumes!
     ------------------------------------------------------------------------ */
  function drawTiltrotorCraft(ctx, sprites, sx, sy, state) {
    const {
      bodyStack,
      nacelleStack,
      angle,
      alt,
      roll,
      pitch,
      tilt,         // 0 = helicopter hover (horizontal discs), 1 = airplane cruise (tilted forward)
      rotorAngle,
      rpm,
      flash,
      wingSpan = 17.5,
      rotorRadius = 15,
      dashing = false,
      hoverVortex = false,
      scale = 1,
    } = state;

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const perpX = -sin;
    const perpY = cos;

    // Helper for wingtip world screen positions
    const tipOffset = (side) => {
      const fwdShift = tilt * 3.5;
      const lx = cos * (1 + fwdShift) + perpX * (side * wingSpan);
      const ly = sin * (1 + fwdShift) + perpY * (side * wingSpan);
      return { x: sx + lx * scale, y: sy + ly * scale };
    };

    const leftTip = tipOffset(-1);
    const rightTip = tipOffset(1);

    // 1. Afterburner / exhaust jets behind fuselage & nacelles
    if (rpm > 0.4) {
      const flameLen = (5 + tilt * 9 + (dashing ? 12 : 0)) * (0.85 + Math.random() * 0.3);
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(sy - alt - 7 * scale));
      ctx.rotate(angle);
      ctx.fillStyle = dashing ? '#70f5ff' : '#ff9840';
      ctx.fillRect(-16 - flameLen, -2, flameLen, 4);
      ctx.fillStyle = '#fff9df';
      ctx.fillRect(-16 - flameLen * 0.5, -1, flameLen * 0.5, 2);
      ctx.restore();
    }

    // 2. Main fuselage pixel-slice stack
    drawStack(ctx, bodyStack, sx, sy, {
      angle,
      alt,
      roll,
      pitch,
      scale,
      sliceStep: 1.12,
      flash,
    });

    // 3. Left & Right Tiltrotor Nacelles + Counter-Rotating Blades!
    const drawRotorSide = (tip, side) => {
      const bankLift = side * roll * 2.2 * scale;
      const nacAlt = alt + 6.5 * scale + bankLift;

      // Stacked nacelle engine pod
      drawStack(ctx, nacelleStack, tip.x, tip.y, {
        angle,
        alt: nacAlt,
        scale,
        sliceStep: 1.0,
        flash,
      });

      // Rotor hub position (shifts forward as nacelle tilts into cruise!)
      const hubX = tip.x + cos * (tilt * 5.2 * scale);
      const hubY = tip.y + sin * (tilt * 5.2 * scale) - nacAlt - 6.2 * scale;

      // Counter-rotating direction: Left (-1) spins CCW, Right (+1) spins CW!
      const spin = rotorAngle * (side < 0 ? -1 : 1);
      const rad = rotorRadius * scale;
      // Foreshortening when nacelle tilts forward into airplane mode
      const squashX = 1 - tilt * 0.62;

      ctx.save();
      ctx.translate(Math.round(hubX), Math.round(hubY));
      ctx.rotate(angle);
      ctx.scale(squashX, 1);

      // Soft translucent rotor blur disc
      if (rpm > 0.35) {
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = hoverVortex
          ? 'rgba(130, 238, 245, 0.14)'
          : 'rgba(240, 232, 212, 0.11)';
        ctx.fill();

        // Crisp pixel tip-vortex ring arcs
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = hoverVortex
          ? 'rgba(130, 245, 255, 0.65)'
          : 'rgba(255, 244, 214, 0.42)';
        ctx.beginPath();
        ctx.arc(0, 0, rad - 0.5, spin, spin + 1.3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, rad - 0.5, spin + Math.PI, spin + Math.PI + 1.3);
        ctx.stroke();
      }

      // 3 crisp spinning pixel-art rotor blades with brass tips
      for (let b = 0; b < 3; b++) {
        const ba = spin + (b * Math.PI * 2) / 3;
        ctx.save();
        ctx.rotate(ba);
        ctx.fillStyle = rpm > 0.6 ? 'rgba(34, 44, 60, 0.72)' : '#222c3c';
        ctx.fillRect(0, -1, rad - 2, 2);
        ctx.fillStyle = '#f2b749'; // High-vis brass blade tip
        ctx.fillRect(rad - 3, -1, 3, 2);
        ctx.restore();
      }

      // Rotor spinner hub cap
      ctx.fillStyle = '#f5ebd6';
      ctx.fillRect(-2, -2, 4, 4);
      ctx.fillStyle = '#d95432';
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    };

    drawRotorSide(leftTip, -1);
    drawRotorSide(rightTip, 1);
  }

  function createSpriteLibrary() {
    return {
      galefalcon: createGalefalconBody(),
      nacelle: createNacellePod(),
      dartDrone: createDartDrone(),
      shieldCorvette: createShieldCorvette(),
      valkyrieAce: createValkyrieAce(),
      wingmanDrone: createWingmanDrone(),
      leviathanBoss: createLeviathanBoss(),
      pineGreen: createPineTree('green'),
      pineSnow: createPineTree('snow'),
      pineAutumn: createPineTree('autumn'),
      controlTower: createControlTower(),
      hangar: createHangar(),
      monolithPillar: createMonolithPillar(),
      brassRingGate: createBrassRingGate(),
      windTurbineMast: createWindTurbineMast(),
      fuelSilo: createFuelSilo(),
      turretBase: createTurretBase(),
      turretHead: createTurretHead(),
      drawStack,
      drawStackShadow,
      drawTiltrotorCraft,
    };
  }

  global.createSpriteLibrary = createSpriteLibrary;
})(window);
