/* ==========================================================================
   GALEFALCON: SKY-CHASM — v7 Studio Tactile 2.5D Pixel-Slice Sprite Library
   - TRUE figure-ground hierarchy: ZERO black outlines on environment props
     (trees, rocks, buildings, docks); crisp selective outlines on combat units
   - Cohesive Military-Ceramic Galefalcon-X + High-RPM Motion-Blur Rotor Discs
   - Unified single-pass aircraft+rotor shadow (ZERO double-alpha square bug!)
   - Volumetric UNOUTLINED incandescent fireballs + turbulent fusing smoke
   - Fluffy opaque swirling snow-powder mist puffs (ZERO spirograph lines!)
   ========================================================================== */
(function (global) {
  'use strict';

  const BAYER4 = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5,
  ];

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
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const sr = clamp(r * factor + (factor > 1 ? (factor - 1) * 24 : 0));
    const sg = clamp(g * factor + (factor > 1 ? (factor - 1) * 16 : 0));
    const sb = clamp(b * factor + (factor < 1 ? (1 - factor) * 26 : 0));
    return `rgb(${sr},${sg},${sb})`;
  }

  function hash2(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }

  function circlePx(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    const ri = Math.ceil(r);
    const r2 = r * r;
    const ix0 = Math.round(cx);
    const iy0 = Math.round(cy);
    for (let dy = -ri; dy <= ri; dy++) {
      for (let dx = -ri; dx <= ri; dx++) {
        if (dx * dx + dy * dy <= r2) {
          ctx.fillRect(ix0 + dx, iy0 + dy, 1, 1);
        }
      }
    }
  }

  function ellipsePx(ctx, cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    const rxi = Math.ceil(rx);
    const ryi = Math.ceil(ry);
    const ix0 = Math.round(cx);
    const iy0 = Math.round(cy);
    for (let dy = -ryi; dy <= ryi; dy++) {
      for (let dx = -rxi; dx <= rxi; dx++) {
        const nx = dx / Math.max(0.5, rx);
        const ny = dy / Math.max(0.5, ry);
        if (nx * nx + ny * ny <= 1) {
          ctx.fillRect(ix0 + dx, iy0 + dy, 1, 1);
        }
      }
    }
  }

  // Tactile directional NW-lit pixel foliage/stone cluster with organic serrated edges (ZERO black outline!)
  function clusterPx(ctx, cx, cy, r, heightBias, palette, seed, ragged = 0.22) {
    const ri = Math.ceil(r + 2.5);
    const ix0 = Math.round(cx);
    const iy0 = Math.round(cy);
    const last = palette.length - 1;
    for (let dy = -ri; dy <= ri; dy++) {
      for (let dx = -ri; dx <= ri; dx++) {
        const ang = Math.atan2(dy, dx);
        const warp =
          Math.sin(ang * 3 + seed * 1.7) * ragged +
          Math.cos(ang * 5 - seed * 2.3) * (ragged * 0.65) +
          Math.sin(ang * 7 + seed * 0.9) * (ragged * 0.45);
        const effR = r * (0.88 + warp);
        const d2 = dx * dx + dy * dy;
        if (d2 > effR * effR) continue;
        // Occasional leaf/petal pixel notch on very perimeter for painterly organic silhouette!
        const dist = Math.sqrt(d2);
        if (dist > effR - 1.0 && hash2(ix0 + dx + seed * 5, iy0 + dy) > 0.72) continue;

        const dirLight = (-dx * 0.64 - dy * 0.68) / Math.max(2, r * 1.12);
        const micro = (hash2(ix0 + dx + seed * 7, iy0 + dy - seed * 3) - 0.5) * 0.14;
        const lum = Math.max(0, Math.min(0.999, 0.34 + heightBias * 0.44 + dirLight * 0.44 + micro));
        ctx.fillStyle = palette[Math.min(last, Math.floor(lum * palette.length))];
        ctx.fillRect(ix0 + dx, iy0 + dy, 1, 1);
      }
    }
  }

  const _comp = makeCanvas(196, 228);
  const _sil = makeCanvas(196, 228);

  function buildStack(w, h, numSlices, drawSliceFn, opts = {}) {
    // Environment props pass outline: false for soft painterly depth; combat units pass outline: true!
    const useOutline = opts.outline === true;
    const outlineHex = opts.outlineHex || '#161e2e';
    const shadeMin = opts.shadeMin !== undefined ? opts.shadeMin : 0.78;
    const shadeSpan = opts.shadeSpan !== undefined ? opts.shadeSpan : 0.26;
    const slices = [];
    const flashSlices = [];
    const shadow = makeCanvas(w, h);

    for (let z = 0; z < numSlices; z++) {
      const { c, ctx } = makeCanvas(w, h);
      const t = numSlices > 1 ? z / (numSlices - 1) : 1;
      const light = shadeMin + Math.pow(t, 0.9) * shadeSpan;
      drawSliceFn(ctx, z, numSlices, light, w / 2, h / 2);

      slices.push(c);
      shadow.ctx.drawImage(c, 0, 0);

      const fl = makeCanvas(w, h);
      fl.ctx.drawImage(c, 0, 0);
      fl.ctx.globalCompositeOperation = 'source-in';
      fl.ctx.fillStyle = '#fff8e2';
      fl.ctx.fillRect(0, 0, w, h);
      flashSlices.push(fl.c);
    }

    shadow.ctx.globalCompositeOperation = 'source-in';
    shadow.ctx.fillStyle = '#0d1726';
    shadow.ctx.fillRect(0, 0, w, h);

    return { w, h, slices, flashSlices, shadow: shadow.c, outline: useOutline, outlineHex };
  }

  /* ------------------------------------------------------------------------
     0. STRICT 1:1 SCULPTURAL VOLUMETRIC PIXEL VFX (Moodboard Craft!)
        - Tight billowing charcoal-rimmed fireballs (ZERO pixel-confetti fringe!)
        - Smooth-transitioning soot & ash smoke plumes
        - Fluffy swirling snow-powder mist puffs
        - Crisp pixel-clustered cumulus sky clouds (ZERO smooth blurry ovals!)
     ------------------------------------------------------------------------ */
  function createFireballStages() {
    // 5 dramatic 1:1 integer sizes [26, 40, 56, 70, 84] — sculptural dark-charcoal billowing outer shell wrapping blazing cores!
    const sizes = [26, 40, 56, 70, 84];
    const pal = ['#24161a', '#591e16', '#ad3214', '#ea6a18', '#ffb82e', '#fff4ad', '#ffffff'];
    return sizes.map((sz, stageIdx) => {
      const variants = [];
      for (let v = 0; v < 3; v++) {
        const { c, ctx } = makeCanvas(sz, sz);
        const cx = sz * 0.5;
        const cy = sz * 0.54;
        const rBase = sz * 0.27;

        // Chunky billowing mushroom-cloud lobes (solid sculptural silhouette, ZERO confetti!)
        const lobes = [
          [0, 0, rBase * 1.15, 1.08],
          [-rBase * 0.76, rBase * 0.14, rBase * 0.84, 0.82],
          [rBase * 0.78, rBase * 0.12, rBase * 0.80, 0.80],
          [-rBase * 0.46, -rBase * 0.64, rBase * 0.84, 0.76],
          [rBase * 0.48, -rBase * 0.60, rBase * 0.78, 0.74],
          [(v === 1 ? 1 : -1) * rBase * 0.34, -rBase * 1.05, rBase * 0.62, 0.58],
          [(v === 2 ? -1 : 1) * rBase * 0.82, -rBase * 0.38, rBase * 0.58, 0.52],
          [0, rBase * 0.48, rBase * 0.72, 0.92],
        ];

        for (let y = 1; y < sz - 1; y++) {
          const by = (y & 3) * 4;
          for (let x = 1; x < sz - 1; x++) {
            let best = 0;
            let bestHeat = 0;
            for (let i = 0; i < lobes.length; i++) {
              const [ox, oy, lr, heatMul] = lobes[i];
              const jx = (hash2(v * 29 + i, 3) - 0.5) * 2.2;
              const jy = (hash2(v * 29 + i, 7) - 0.5) * 2.2;
              const ang = Math.atan2(y - (cy + oy + jy), x - (cx + ox + jx));
              // Clean billowing cloud bumps (no noisy jagged confetti!)
              const billow = 1 + Math.sin(ang * 4 + i * 1.7 + v) * 0.10;
              const d = Math.hypot(x - (cx + ox + jx), y - (cy + oy + jy)) / (lr * billow);
              const val = Math.max(0, 1 - d);
              if (val > best) {
                best = val;
                bestHeat = val * heatMul;
              }
            }
            // Clean solid sculptural cloud boundary!
            if (best <= 0.12) continue;

            // Incandescent hot core lower-center + glowing inner lobe pockets wrapped by rich charcoal/crimson smoke rim!
            const coreDist = Math.hypot(x - (cx - 1), y - (cy + rBase * 0.12)) / (rBase * 1.42);
            const core = Math.max(0, 1 - coreDist);
            const heat = bestHeat * 0.64 + core * 0.62 - (stageIdx >= 3 ? 0.05 : 0);
            const bayer = (BAYER4[by + (x & 3)] / 16 - 0.5) * 0.08;
            const h = heat + bayer;
            let col;
            if (best < 0.21) col = pal[0]; // Heavy charcoal soot rim framing the billowing fireball!
            else if (h > 0.94) col = pal[6];
            else if (h > 0.80) col = pal[5];
            else if (h > 0.64) col = pal[4];
            else if (h > 0.46) col = pal[3];
            else if (h > 0.28) col = pal[2];
            else if (h > 0.16) col = pal[1];
            else col = pal[0];
            ctx.fillStyle = col;
            ctx.fillRect(x, y, 1, 1);
          }
        }
        variants.push(c);
      }
      return variants;
    });
  }

  function createSmokeStages(style = 'ash') {
    // 'ash' (upper smoke), 'warm' (subtle ember-lit charcoal), 'soot' (heavy dark explosion smoke)
    const sizes = [18, 28, 40, 52];
    const pal =
      style === 'warm'
        ? ['#221c22', '#3c3034', '#5c4646', '#866258', '#ba866c']
        : style === 'soot'
        ? ['#1a171d', '#2b262e', '#443c44', '#635962', '#877d86']
        : ['#2e3645', '#495366', '#6d798e', '#99a5ba', '#c8d2e2'];
    return sizes.map((sz) => {
      const variants = [];
      for (let v = 0; v < 3; v++) {
        const { c, ctx } = makeCanvas(sz, sz);
        const cx = sz * 0.5;
        const cy = sz * 0.5;
        const r = sz * 0.27;
        const lobes = [
          [0, 0, r * 1.08],
          [-r * 0.72, r * 0.22, r * 0.76],
          [r * 0.70, r * 0.12, r * 0.72],
          [-r * 0.40, -r * 0.58, r * 0.78],
          [r * 0.42, -r * 0.50, r * 0.68],
          [(v === 1 ? -1 : 1) * r * 0.80, -r * 0.24, r * 0.54],
        ];
        for (let y = 0; y < sz; y++) {
          const by = (y & 3) * 4;
          for (let x = 0; x < sz; x++) {
            let best = 0;
            for (let i = 0; i < lobes.length; i++) {
              const [ox, oy, lr] = lobes[i];
              const jx = (hash2(v * 31 + i, 5) - 0.5) * 2.6;
              const jy = (hash2(v * 31 + i, 11) - 0.5) * 2.6;
              const ang = Math.atan2(y - (cy + oy + jy), x - (cx + ox + jx));
              const ragged = 1 + Math.sin(ang * 4 + i * 2.1 + v) * 0.14;
              const val = Math.max(0, 1 - Math.hypot(x - (cx + ox + jx), y - (cy + oy + jy)) / (lr * ragged));
              if (val > best) best = val;
            }
            if (best <= 0.16) continue;
            const dir =
              style === 'warm'
                ? ((y - cy) * 0.58 - (x - cx) * 0.26) / (r * 1.4)
                : (-(x - cx) * 0.54 - (y - cy) * 0.62) / (r * 1.4);
            const lum = best * 0.42 + dir * 0.42 + 0.30 + (BAYER4[by + (x & 3)] / 16 - 0.5) * 0.09;
            const ci = Math.max(0, Math.min(4, Math.floor(lum * 5)));
            ctx.fillStyle = pal[ci];
            ctx.fillRect(x, y, 1, 1);
          }
        }
        variants.push(c);
      }
      return variants;
    });
  }

  // Fluffy swirling pixel snow-powder mist puffs (kicked up by twin rotors over snow!)
  function createSnowPuffStages() {
    const sizes = [14, 22, 32];
    const pal = ['#a2c2dc', '#c6ddf0', '#e4f2fc', '#f5faff', '#ffffff'];
    return sizes.map((sz) => {
      const variants = [];
      for (let v = 0; v < 3; v++) {
        const { c, ctx } = makeCanvas(sz, sz);
        const cx = sz * 0.5;
        const cy = sz * 0.5;
        const r = sz * 0.28;
        const puffs = [
          [0, 0, r * 1.05],
          [-r * 0.72, r * 0.15, r * 0.72],
          [r * 0.72, -r * 0.12, r * 0.68],
          [0, -r * 0.55, r * 0.66],
        ];
        for (let y = 0; y < sz; y++) {
          for (let x = 0; x < sz; x++) {
            let best = 0;
            for (let i = 0; i < puffs.length; i++) {
              const [ox, oy, pr] = puffs[i];
              const ang = Math.atan2(y - (cy + oy), x - (cx + ox));
              const jag = 1 + Math.sin(ang * 4 + v * 2.1 + i) * 0.2;
              const val = Math.max(0, 1 - Math.hypot(x - (cx + ox), y - (cy + oy)) / (pr * jag));
              if (val > best) best = val;
            }
            if (best <= 0.18) continue;
            if (best < 0.30 && hash2(x + v * 19, y) > 0.54) continue;
            const dir = (-(x - cx) * 0.45 - (y - cy) * 0.55) / (r * 1.4);
            const lum = Math.max(0, Math.min(0.999, 0.36 + best * 0.42 + dir * 0.36));
            ctx.fillStyle = pal[Math.floor(lum * pal.length)];
            ctx.fillRect(x, y, 1, 1);
          }
        }
        variants.push(c);
      }
      return variants;
    });
  }

  // Crisp 2x2-stepped pixel-clustered sunlit cumulus sky clouds (ZERO smooth blurry vector blobs!)
  function createSkyCloudSprites() {
    const list = [];
    const pal = ['#7e9cb8', '#9db7cf', '#c2d4e4', '#e0eaf0', '#f7f4eb'];
    for (let v = 0; v < 4; v++) {
      const w = 132 + (v % 2) * 32;
      const h = 48;
      const { c, ctx } = makeCanvas(w, h);
      const cx = w * 0.5;
      const cy = h * 0.7;
      const puffs = [
        [-w * 0.34, 4, 15],
        [-w * 0.20, -4, 20],
        [-2, -10, 23],
        [w * 0.16, -5, 19],
        [w * 0.32, 3, 15],
        [w * 0.06, -13, 15],
      ];
      for (let y = 0; y < h; y += 2) {
        const by = ((y >> 1) & 3) * 4;
        for (let x = 0; x < w; x += 2) {
          if (y > cy + 6 + Math.sin(x * 0.12 + v) * 2) continue;
          let best = 0;
          let topGlow = 0;
          for (let i = 0; i < puffs.length; i++) {
            const [ox, oy, r] = puffs[i];
            const ang = Math.atan2(y - (cy + oy), x - (cx + ox));
            const crag = 1 + Math.sin(ang * 5 + i * 2.1 + v) * 0.12;
            const d = Math.hypot((x - (cx + ox)) / (r * 1.24 * crag), (y - (cy + oy)) / (r * 0.78 * crag));
            const val = Math.max(0, 1 - d);
            if (val > best) {
              best = val;
              topGlow = (-(y - (cy + oy)) * 0.72 - (x - (cx + ox)) * 0.35) / Math.max(8, r);
            }
          }
          if (best <= 0.14) continue;
          const bayer = (BAYER4[by + ((x >> 1) & 3)] / 16 - 0.5) * 0.14;
          const upLight = (cy + 5 - y) / 30;
          const lum = upLight * 0.56 + topGlow * 0.28 + best * 0.22 + bayer;
          const ci = Math.max(0, Math.min(4, Math.floor(lum * 5)));
          ctx.fillStyle = pal[ci];
          ctx.fillRect(x, y, 2, 2);
        }
      }
      list.push(c);
    }
    return list;
  }

  /* ------------------------------------------------------------------------
     1. HERO CRAFT: "岚隼-X" (GALEFALCON-X) — Aggressive Futuristic VTOL Gunship!
        - Sleek elongated chined stealth fuselage + heavy twin-barrel chin cannon
        - Twin under-wing armored rocket/missile pods with visible warhead tips
        - Swept high-mounted titanium-slate & ceramic-ivory wings with panel seams
        - Crisp faceted sapphire canopy + aggressive swept twin V-tail fins
        - Compact aerodynamic tilt-nacelles + crisp 3-blade tactical rotors!
     ------------------------------------------------------------------------ */
  function createGalefalconBody() {
    return buildStack(
      84,
      80,
      24,
      (ctx, z, total, light, cx, cy) => {
        const dark = shadeColor('#1d2430', light);
        const gunmetal = shadeColor('#3c485c', light);
        const steel = shadeColor('#617087', light);
        const flank = shadeColor('#9ca7b8', light);
        const armor = shadeColor('#dfd8c8', light);
        const hi = shadeColor('#f5f0e2', light);
        const vermilion = shadeColor('#e64722', light);
        const brass = shadeColor('#dfa53c', light);

        // 1) Armored belly, electro-optical chin pod & protruding heavy twin autocannon (+X nose) (slices 0..6)
        if (z <= 6) {
          px(ctx, cx - 18, cy - 5, 38, 10, dark);
          px(ctx, cx + 18, cy - 3, 12, 6, gunmetal);
          // Heavy twin-barrel rotary chin cannon extending cleanly past the nose!
          if (z >= 2 && z <= 4) {
            px(ctx, cx + 28, cy - 2, 11, 1, '#dce5f0');
            px(ctx, cx + 28, cy, 12, 2, '#99a8bc');
            px(ctx, cx + 28, cy + 2, 11, 1, '#58667a');
            px(ctx, cx + 38, cy - 1, 2, 3, '#222a38'); // Muzzle clamp
          }
          // Twin under-wing armored missile/rocket pods mounted on stub pylons!
          if (z >= 3 && z <= 6) {
            for (const side of [-1, 1]) {
              const py = cy + side * 12 - 3;
              px(ctx, cx - 2, py, 14, 6, gunmetal);
              px(ctx, cx, py + 1, 10, 4, steel);
              // Visible vermilion & cream rocket warheads facing forward!
              px(ctx, cx + 11, py + 1, 2, 1, vermilion);
              px(ctx, cx + 11, py + 3, 2, 1, vermilion);
              px(ctx, cx + 13, py + 1, 1, 1, '#fff2c2');
              px(ctx, cx + 13, py + 3, 1, 1, '#fff2c2');
            }
          }
        }

        // 2) Elongated Chined Stealth Fuselage & Sleek Tapered Nose Cone (slices 4..15)
        if (z >= 4 && z <= 15) {
          const hullCol = z >= 12 ? armor : z >= 8 ? flank : gunmetal;
          // Main angular fuselage core
          px(ctx, cx - 24, cy - 6, 46, 12, hullCol);
          // Machined side cheek armor sponsons
          if (z >= 6 && z <= 12) {
            px(ctx, cx - 14, cy - 8, 28, 16, z >= 10 ? steel : gunmetal);
          }
          // Tapered aggressive falcon beak nose (+X)
          px(ctx, cx + 21, cy - 5, 8, 10, hullCol);
          px(ctx, cx + 28, cy - 3, 7, 6, z >= 10 ? gunmetal : dark);
          px(ctx, cx + 34, cy - 2, 4, 4, z >= 10 ? vermilion : dark);
          // Elongated twin-exhaust tail boom (-X)
          px(ctx, cx - 35, cy - 4, 14, 8, z >= 10 ? steel : gunmetal);
          px(ctx, cx - 38, cy - 3, 4, 2, '#ff882e');
          px(ctx, cx - 38, cy + 1, 4, 2, '#ff882e');
          // Crisp machined panel seam lines & rivet accents on upper fuselage
          if (z >= 11) {
            px(ctx, cx - 22, cy - 4, 41, 8, z >= 13 ? hi : armor);
            px(ctx, cx - 6, cy - 5, 1, 10, '#5a677a');
            px(ctx, cx + 4, cy - 5, 1, 10, '#5a677a');
            px(ctx, cx - 16, cy - 5, 1, 10, '#5a677a');
          }
        }

        // 3) Swept High-Mounted Gunship Wings with Leading-Edge Chines & Wingtip Pylons (slices 7..13)
        if (z >= 7 && z <= 13) {
          const wCol = z >= 11 ? armor : z >= 9 ? flank : gunmetal;
          // Stepped swept-back wing geometry (sweeps backward cleanly as it extends outward!)
          for (let wy = 7; wy <= 28; wy++) {
            const sweepX = Math.round((wy - 7) * 0.28);
            const chord = Math.max(5, Math.round(13 - (wy - 7) * 0.26));
            const wx = cx + 3 - sweepX - chord;
            px(ctx, wx, cy - wy, chord, 1, wCol);
            px(ctx, wx, cy + wy - 1, chord, 1, wCol);
            // Crisp sunlit leading edge & dark trailing flap seam!
            if (z >= 10) {
              px(ctx, wx + chord - 2, cy - wy, 2, 1, hi);
              px(ctx, wx + chord - 2, cy + wy - 1, 2, 1, hi);
              px(ctx, wx, cy - wy, 1, 1, gunmetal);
              px(ctx, wx, cy + wy - 1, 1, 1, gunmetal);
            }
          }
          // Bold unified vermilion tactical stripes & brass hinge actuators on mid-wings
          if (z >= 10) {
            px(ctx, cx - 8, cy - 23, 5, 5, vermilion);
            px(ctx, cx - 8, cy + 18, 5, 5, vermilion);
            px(ctx, cx - 4, cy - 13, 6, 2, dark);
            px(ctx, cx - 4, cy + 11, 6, 2, dark);
            px(ctx, cx - 2, cy - 13, 2, 2, brass);
            px(ctx, cx - 2, cy + 11, 2, 2, brass);
          }
        }

        // 4) Sculpted Dorsal Turbine Spine + Glossy Faceted Armored Canopy (slices 14..22)
        if (z >= 14 && z <= 22) {
          if (z <= 18) {
            px(ctx, cx - 24, cy - 4, 24, 8, z >= 17 ? hi : armor);
            // Sleek dark twin-intake dorsal spine + vermilion squadron stripe
            px(ctx, cx - 22, cy - 1, 13, 2, vermilion);
            px(ctx, cx - 8, cy - 3, 6, 6, dark);
            px(ctx, cx - 7, cy - 2, 4, 1, steel);
            px(ctx, cx - 7, cy + 1, 4, 1, steel);
          }
          // Sharp angular helicopter-gunship armored glass cockpit canopy
          const cw = Math.max(4, 17 - (z - 14) * 1.5);
          const ch = Math.max(2, 9 - (z - 14) * 0.85);
          const gx = Math.round(cx + 6 + (z - 14) * 0.4);
          const gy = Math.round(cy - ch * 0.5);
          px(ctx, gx - 1, gy - 1, cw + 2, ch + 2, '#182232');
          const glassCol = z >= 19 ? '#82e6fa' : z >= 16 ? '#318db8' : '#16446b';
          px(ctx, gx, gy, cw, ch, glassCol);
          if (z >= 17 && z <= 21) {
            px(ctx, gx + 1, gy, Math.max(2, Math.round(cw * 0.52)), 1, '#f4feff');
          }
        }

        // 5) Aggressive Tall Swept Twin V-Tail Stabilizers (-X rear) (slices 12..23)
        if (z >= 12) {
          const spread = 4 + Math.floor((z - 12) * 0.78);
          const backSweep = Math.floor((z - 12) * 0.45);
          const tailCol = z >= 18 ? vermilion : z >= 15 ? armor : gunmetal;
          px(ctx, cx - 34 - backSweep, cy - spread - 1, 10, 2, tailCol);
          px(ctx, cx - 34 - backSweep, cy + spread - 1, 10, 2, tailCol);
          if (z >= 21) {
            px(ctx, cx - 32 - backSweep, cy - spread - 1, 3, 2, '#ffdb5c');
            px(ctx, cx - 32 - backSweep, cy + spread - 1, 3, 2, '#ffdb5c');
          }
        }
      },
      { outline: true, shadeMin: 0.86, shadeSpan: 0.16, outlineHex: '#111722' }
    );
  }

  // Sleek, Compact Armored Engine Nacelle Pod (NOT an oversized flat circular marshmallow disc!)
  function createDuctedNacelle() {
    return buildStack(
      20,
      18,
      11,
      (ctx, z, total, light, cx, cy) => {
        const dark = shadeColor('#1d2430', light);
        const gunmetal = shadeColor('#435066', light);
        const armor = shadeColor('#dfd8c8', light);
        const vermilion = shadeColor('#e64722', light);
        const brass = shadeColor('#dfa53c', light);

        // Streamlined angular engine pod housing
        const w = z <= 2 || z >= 9 ? 10 : 13;
        const h = z <= 2 || z >= 9 ? 7 : 9;
        px(ctx, cx - w * 0.5, cy - h * 0.5, w, h, z >= 7 ? armor : gunmetal);
        if (z >= 4 && z <= 7) {
          px(ctx, cx - 4, cy - 5, 8, 10, dark);
          px(ctx, cx - 3, cy - 4, 6, 8, z === 6 ? vermilion : gunmetal);
        }
        // Exhaust vent aft & rotor mast collar on top
        if (z <= 5) px(ctx, cx - 7, cy - 2, 2, 4, '#ff8e38');
        if (z >= 8) {
          circlePx(ctx, cx + 1, cy, 2.8, dark);
          circlePx(ctx, cx + 1, cy, 1.5, brass);
        }
      },
      { outline: true, shadeMin: 0.86, shadeSpan: 0.16, outlineHex: '#111722' }
    );
  }

  /* ------------------------------------------------------------------------
     2. ARMORED RAIL-TANKS (ERA Bricks, Rivets, Weathering, Snow Dusting!)
     ------------------------------------------------------------------------ */
  function createRailTankHull() {
    return buildStack(
      64,
      48,
      14,
      (ctx, z, total, light, cx, cy) => {
        const trackDark = shadeColor('#1f252e', light);
        const mudSnow = '#b2c6d9';
        const tanDeep = shadeColor('#756448', light);
        const tanShadow = shadeColor('#96825e', light);
        const tanMid = shadeColor('#c6b084', light);
        const tanLit = shadeColor('#e5d5b0', light);
        const frost = '#eef7ff';
        const dark = '#242b36';
        const brass = '#d99e3a';

        // Heavy armored tracks + snow-packed roadwheels + bolted ERA side skirts (slices 0..6)
        if (z <= 6) {
          px(ctx, cx - 24, cy - 17, 48, 7, trackDark);
          px(ctx, cx - 24, cy + 10, 48, 7, trackDark);
          if (z === 1 || z === 2) {
            for (let tx = -21; tx <= 19; tx += 5) {
              px(ctx, cx + tx, cy - 17, 2, 7, z === 1 ? mudSnow : '#46505e');
              px(ctx, cx + tx, cy + 10, 2, 7, z === 1 ? mudSnow : '#46505e');
            }
          }
          // Chunky bolted ERA reactive armor bricks lining both skirts!
          if (z >= 3) {
            px(ctx, cx - 23, cy - 17, 46, 5, tanDeep);
            px(ctx, cx - 23, cy + 12, 46, 5, tanDeep);
            for (let rx = -20; rx <= 16; rx += 7) {
              px(ctx, cx + rx, cy - 16, 5, 4, z >= 5 ? tanMid : tanShadow);
              px(ctx, cx + rx, cy + 12, 5, 4, z >= 5 ? tanMid : tanShadow);
              px(ctx, cx + rx, cy - 16, 5, 1, tanLit); // Crisp sunlit top bevel!
              px(ctx, cx + rx, cy + 12, 5, 1, tanLit);
            }
          }
        }
        // Main weathered composite chassis, glacier plate seams, engine louvers & snow dusting (slices 4..13)
        if (z >= 4) {
          const inset = Math.max(0, (z - 9) * 1.1);
          const col = z >= 11 ? tanLit : tanMid;
          px(ctx, cx - 22 + inset * 0.5, cy - 12, 44 - inset, 24, col);
          // Sloped glacis armor nose
          if (z <= 11) {
            px(ctx, cx + 19, cy - 10, 6 - (z - 4) * 0.35, 20, z >= 9 ? tanLit : tanMid);
          }
          // Recessed armored headlights
          if (z === 8 || z === 9) {
            px(ctx, cx + 22, cy - 9, 2, 3, '#fff0b2');
            px(ctx, cx + 22, cy + 6, 2, 3, '#fff0b2');
          }
          // Recessed rear engine deck louvers & twin cylindrical auxiliary fuel drums
          if (z >= 10) {
            px(ctx, cx - 21, cy - 9, 10, 18, dark);
            for (let gy = -8; gy <= 7; gy += 3) px(ctx, cx - 20, cy + gy, 8, 1, '#586475');
            if (z >= 11) {
              px(ctx, cx - 24, cy - 7, 3, 6, '#8f4328');
              px(ctx, cx - 23, cy - 6, 1, 4, '#d16b40');
              px(ctx, cx - 24, cy + 1, 3, 6, '#8f4328');
              px(ctx, cx - 23, cy + 2, 1, 4, '#d16b40');
            }
          }
          // Rivets, plate seams, driver periscope & subtle winter frost dusting on leading edges!
          if (z >= 12) {
            px(ctx, cx + 8, cy - 11, 1, 22, tanDeep);
            px(ctx, cx - 9, cy - 11, 1, 22, tanDeep);
            // Rivet dots along front glacis seam
            for (let ry = -9; ry <= 9; ry += 4) px(ctx, cx + 6, cy + ry, 1, 1, dark);
            // Driver hatch + cyan optics
            px(ctx, cx + 11, cy - 3, 5, 6, tanShadow);
            px(ctx, cx + 12, cy - 2, 3, 4, dark);
            px(ctx, cx + 14, cy - 1, 1, 2, '#6ed8e8');
            // Tactical squadron chevron + light frost dusting on front-left corner
            px(ctx, cx + 12, cy + 7, 5, 2, '#cc4326');
            px(ctx, cx + 16, cy - 10, 4, 2, frost);
            px(ctx, cx - 19, cy - 10, 5, 2, frost);
            px(ctx, cx - 1, cy - 10, 2, 1, brass);
          }
        }
      },
      { outline: true, shadeMin: 0.88, shadeSpan: 0.14, outlineHex: '#181e28' }
    );
  }

  function createRailTankTurret() {
    return buildStack(
      70,
      38,
      10,
      (ctx, z, total, light, cx, cy) => {
        const tanDeep = shadeColor('#756448', light);
        const tanShadow = shadeColor('#96825e', light);
        const tanMid = shadeColor('#c6b084', light);
        const tanLit = shadeColor('#e8d9b5', light);
        const gunMetal = shadeColor('#475264', light);
        const dark = '#222833';

        if (z >= 1 && z <= 8) {
          const inset = z >= 6 ? (z - 5) * 1.0 : 0;
          const col = z >= 6 ? tanLit : tanMid;
          // Angular sloped turret armor with side ERA cheek blocks
          px(ctx, cx - 14 + inset, cy - 9 + inset * 0.5, 26 - inset * 1.4, 18 - inset, col);
          px(ctx, cx + 8, cy - 6 + inset * 0.4, 7 - inset * 0.6, 12 - inset * 0.8, col);
          if (z >= 3 && z <= 6) {
            px(ctx, cx - 6, cy - 10, 12, 2, tanDeep);
            px(ctx, cx - 6, cy + 8, 12, 2, tanDeep);
            px(ctx, cx - 5, cy - 10, 4, 1, tanLit);
            px(ctx, cx + 1, cy - 10, 4, 1, tanLit);
          }
          // Rear bustle stowage basket with canvas bedroll & ammo cans
          if (z >= 3 && z <= 7) {
            px(ctx, cx - 20, cy - 7, 6, 14, dark);
            px(ctx, cx - 19, cy - 6, 4, 5, '#55684e');
            px(ctx, cx - 19, cy, 4, 6, '#8f6a46');
          }
          // Smoke grenade dischargers flanking the turret cheeks
          if (z >= 3 && z <= 5) {
            px(ctx, cx + 5, cy - 11, 4, 2, dark);
            px(ctx, cx + 5, cy + 9, 4, 2, dark);
          }
          // Heavy rifled main cannon with fume extractor, bore evacuator & chunky muzzle brake!
          if (z >= 2 && z <= 6) {
            px(ctx, cx + 11, cy - 2, 23, 4, gunMetal);
            px(ctx, cx + 12, cy - 1, 21, 2, z === 4 ? '#a7b6c8' : '#5f6d82');
            px(ctx, cx + 18, cy - 3, 5, 6, tanShadow);
            px(ctx, cx + 32, cy - 3, 4, 6, dark);
            px(ctx, cx + 33, cy - 2, 2, 4, '#6a788c');
            if (z === 4) px(ctx, cx + 11, cy + 3, 7, 1, dark); // Coaxial MG barrel
          }
        }
        // Top turret details: commander cupola, loader hatch, optics, frost & twin whip antenna!
        if (z >= 8) {
          circlePx(ctx, cx - 4, cy - 3, 3.6, tanDeep);
          circlePx(ctx, cx - 4, cy - 3, 2.4, dark);
          circlePx(ctx, cx - 4, cy - 3, 1.4, tanLit);
          px(ctx, cx - 5, cy + 2, 5, 5, tanShadow);
          px(ctx, cx - 4, cy + 3, 3, 3, tanMid);
          px(ctx, cx + 4, cy - 6, 4, 3, dark);
          px(ctx, cx + 6, cy - 5, 2, 1, '#75e6f5');
          px(ctx, cx - 12, cy - 6, 2, 2, dark);
          px(ctx, cx - 11, cy - 1, 5, 2, '#eef7ff'); // Light snow dusting on turret roof!
        }
      },
      { outline: true, shadeMin: 0.9, shadeSpan: 0.13, outlineHex: '#181e28' }
    );
  }

  // Blasted-open charred tank wreck with warped tracks, dislodged turret & molten breach!
  function createTankWreck() {
    return buildStack(
      68,
      52,
      12,
      (ctx, z, total, light, cx, cy) => {
        const soot = shadeColor('#1f1a20', light);
        const char = shadeColor('#382c2a', light);
        const scorchedTan = shadeColor('#76624e', light);
        const rust = shadeColor('#8f4424', light);

        if (z <= 5) {
          // Snapped/derailed tank tracks
          px(ctx, cx - 24, cy - 16, 42, 5, soot);
          px(ctx, cx - 20, cy + 10, 44, 5, soot);
          if (z === 2 || z === 3) {
            for (let tx = -21; tx <= 14; tx += 6) {
              px(ctx, cx + tx, cy - 16, 2, 5, '#4c454a');
              px(ctx, cx + tx + 2, cy + 10, 2, 5, '#4c454a');
            }
          }
          if (z <= 2) {
            px(ctx, cx + 19, cy - 18, 8, 3, soot);
            px(ctx, cx - 25, cy + 13, 6, 3, char);
          }
        }
        if (z >= 3 && z <= 9) {
          px(ctx, cx - 20, cy - 10, 40, 20, z >= 7 ? char : scorchedTan);
          px(ctx, cx - 21, cy - 8, 10, 16, soot);
          px(ctx, cx - 14, cy - 12, 16, 3, rust);
          px(ctx, cx - 6, cy + 9, 20, 3, char);
          px(ctx, cx + 14, cy - 8, 6, 16, scorchedTan);
          if (z === 8 || z === 9) {
            px(ctx, cx - 16, cy - 6, 7, 1, '#585058');
            px(ctx, cx - 16, cy + 4, 7, 1, '#585058');
          }
        }
        if (z >= 6) {
          // Cracked open turret ring with glowing molten interior embers
          circlePx(ctx, cx - 4, cy, 8.0 - (z - 6) * 0.35, '#140e12');
          if (z >= 8) {
            circlePx(ctx, cx - 4, cy, 5.2, '#b82a12');
            circlePx(ctx, cx - 3, cy - 1, 3.0, '#ff9d26');
            if (z >= 10) circlePx(ctx, cx - 3, cy - 1, 1.5, '#fff099');
          }
          // Blown-askew scorched turret + broken gun barrel resting crookedly to front-right
          if (z <= 10) {
            px(ctx, cx + 5, cy - 9, 13, 12, z >= 9 ? char : scorchedTan);
            px(ctx, cx + 16, cy - 6, 17, 3, '#2d2930');
            px(ctx, cx + 17, cy - 5, 15, 1, '#58525e');
            px(ctx, cx + 31, cy - 7, 3, 5, '#19161c');
          }
        }
      },
      { outline: true, shadeMin: 0.88, shadeSpan: 0.14, outlineHex: '#151218' }
    );
  }

  /* ------------------------------------------------------------------------
     3. AERIAL ENEMY FLEET & BOSS (Selective Outlines!)
     ------------------------------------------------------------------------ */
  function createDartDrone() {
    return buildStack(
      34,
      34,
      13,
      (ctx, z, total, light, cx, cy) => {
        const dark = shadeColor('#283244', light);
        const red = shadeColor('#df4128', light);
        const ivory = shadeColor('#e2dac8', light);
        if (z >= 2 && z <= 8) {
          px(ctx, cx - 10, cy - 3, 20, 6, dark);
          px(ctx, cx + 8, cy - 1, 7, 2, red);
        }
        if (z >= 4 && z <= 7) {
          px(ctx, cx - 6, cy - 13, 6, 26, dark);
          px(ctx, cx - 2, cy - 11, 6, 22, red);
          px(ctx, cx + 2, cy - 6, 4, 12, ivory);
        }
        if (z >= 7 && z <= 12) {
          ellipsePx(ctx, cx + 2, cy, 5.2 - (z - 7) * 0.7, 3.2 - (z - 7) * 0.4, '#ffc84d');
          if (z >= 11) px(ctx, cx + 2, cy - 1, 3, 2, '#fff9db');
        }
      },
      { outline: true }
    );
  }

  function createShieldCorvette() {
    return buildStack(
      46,
      46,
      18,
      (ctx, z, total, light, cx, cy) => {
        const armor = shadeColor('#364054', light);
        const plate = shadeColor('#7c889c', light);
        const brass = shadeColor('#dea23c', light);
        const ember = shadeColor('#eb4d2b', light);
        if (z >= 1 && z <= 12) {
          px(ctx, cx - 15, cy - 15, 28, 7, armor);
          px(ctx, cx - 15, cy + 8, 28, 7, armor);
          px(ctx, cx - 12, cy - 8, 23, 16, plate);
          if (z >= 6 && z <= 10) {
            px(ctx, cx + 11, cy - 14, 6, 5, brass);
            px(ctx, cx + 11, cy + 9, 6, 5, brass);
            px(ctx, cx - 17, cy - 12, 2, 4, '#5ed6e6');
            px(ctx, cx - 17, cy + 8, 2, 4, '#5ed6e6');
          }
        }
        if (z >= 11 && z <= 17) {
          px(ctx, cx - 7, cy - 6, 13, 12, armor);
          px(ctx, cx - 5, cy - 4, 9, 8, z >= 14 ? ember : brass);
          if (z >= 16) px(ctx, cx - 2, cy - 2, 5, 4, '#ffe48a');
        }
      },
      { outline: true }
    );
  }

  function createValkyrieAce() {
    return buildStack(
      50,
      50,
      19,
      (ctx, z, total, light, cx, cy) => {
        const dark = shadeColor('#242b38', light);
        const crimson = shadeColor('#d93529', light);
        const gold = shadeColor('#e5b045', light);
        if (z >= 2 && z <= 13) {
          px(ctx, cx - 16, cy - 5, 32, 10, dark);
          px(ctx, cx + 14, cy - 3, 7, 6, crimson);
        }
        if (z >= 5 && z <= 10) {
          px(ctx, cx - 4, cy - 19, 9, 38, dark);
          px(ctx, cx + 1, cy - 17, 4, 34, crimson);
          px(ctx, cx - 2, cy - 20, 6, 4, gold);
          px(ctx, cx - 2, cy + 16, 6, 4, gold);
        }
        if (z >= 11 && z <= 18) {
          ellipsePx(ctx, cx + 5, cy, 6.2 - (z - 11) * 0.6, 4.2 - (z - 11) * 0.4, '#ff6536');
          if (z >= 16) px(ctx, cx + 4, cy - 1, 4, 2, '#fff4c4');
        }
        if (z >= 10 && z <= 18) {
          const s = 4 + Math.floor((z - 10) * 0.72);
          px(ctx, cx - 21, cy - s - 1, 6, 2, crimson);
          px(ctx, cx - 21, cy + s - 1, 6, 2, crimson);
        }
      },
      { outline: true }
    );
  }

  function createWingmanDrone() {
    return buildStack(
      22,
      22,
      9,
      (ctx, z, total, light, cx, cy) => {
        const ceramic = shadeColor('#eee5d2', light);
        const cyan = '#69dce8';
        if (z >= 1 && z <= 6) {
          px(ctx, cx - 6, cy - 7, 8, 14, ceramic);
          px(ctx, cx + 1, cy - 4, 6, 8, ceramic);
        }
        if (z >= 5 && z <= 8) circlePx(ctx, cx, cy, 3.2 - (z - 5) * 0.4, cyan);
      },
      { outline: true }
    );
  }

  function createLeviathanBoss() {
    return buildStack(
      126,
      102,
      28,
      (ctx, z, total, light, cx, cy) => {
        const hullDark = shadeColor('#252f40', light);
        const hullMid = shadeColor('#4c5b73', light);
        const hullLight = shadeColor('#929ead', light);
        const ceramic = shadeColor('#dfd8c6', light);
        const brass = shadeColor('#dfa53f', light);
        const crimson = shadeColor('#e3462c', light);
        if (z >= 0 && z <= 9) {
          px(ctx, cx - 46, cy - 20, 92, 40, hullDark);
          for (const ox of [-30, 24]) {
            for (const oy of [-34, 34]) {
              circlePx(ctx, cx + ox, cy + oy, 12.5, hullDark);
              circlePx(ctx, cx + ox, cy + oy, 8, '#141c28');
            }
          }
        }
        if (z >= 7 && z <= 19) {
          px(ctx, cx - 50, cy - 22, 100, 44, hullMid);
          px(ctx, cx + 46, cy - 14, 11, 28, ceramic);
          px(ctx, cx + 54, cy - 8, 6, 16, brass);
          px(ctx, cx - 36, cy - 36, 68, 72, hullMid);
          for (const ox of [-28, 24]) {
            for (const oy of [-33, 33]) {
              circlePx(ctx, cx + ox, cy + oy, 11, brass);
              circlePx(ctx, cx + ox, cy + oy, 8, '#141c28');
            }
          }
          if (z >= 14 && z <= 18) {
            px(ctx, cx - 32, cy - 18, 66, 36, ceramic);
            px(ctx, cx - 22, cy - 14, 42, 4, crimson);
            px(ctx, cx - 22, cy + 10, 42, 4, crimson);
          }
        }
        if (z >= 18) {
          const shrink = (z - 18) * 1.4;
          px(ctx, cx - 18 + shrink, cy - 11 + shrink * 0.5, 36 - shrink * 2, 22 - shrink, hullLight);
          if (z >= 21 && z <= 25) {
            px(ctx, cx + 4, cy - 7 + shrink * 0.4, 11, 14 - shrink * 0.8, '#5cdbe8');
          }
          if (z >= 25) {
            px(ctx, cx - 6, cy - 4, 10, 8, brass);
            circlePx(ctx, cx - 1, cy, 2.5, '#ff4d2e');
          }
        }
      },
      { outline: true }
    );
  }

  /* ------------------------------------------------------------------------
     4. PAINTERLY SOFT-EDGED TREES & BIOME ROCKS (ZERO BLACK OUTLINES!)
        Pure 3D directional lighting — matches studio pixel-art craft!
     ------------------------------------------------------------------------ */
  function createSakuraTree(variant = 0) {
    // Rich sunlit blossom clusters: deep shadowed mauve -> rose -> bright blossom -> sunlit ivory-pink!
    const pal = ['#4d223e', '#803c62', '#bd618b', '#eb93b5', '#fcd0e1', '#fff5f8'];
    const barkDark = '#331f1e';
    const barkMid = '#593932';
    const barkLit = '#7c5346';
    const numSlices = variant === 1 ? 26 : variant === 2 ? 20 : 23;

    const boughs =
      variant === 0
        ? [
            { ox: -10, oy: -4, r: 9.8, z0: 9, z1: 21 },
            { ox: 8, oy: -7, r: 9.2, z0: 10, z1: 22 },
            { ox: -3, oy: 6, r: 8.8, z0: 9, z1: 19 },
            { ox: 10, oy: 4, r: 7.4, z0: 11, z1: 18 },
            { ox: -2, oy: -2, r: 9.4, z0: 12, z1: 22 },
          ]
        : variant === 1
        ? [
            { ox: -9, oy: -6, r: 10.2, z0: 10, z1: 24 },
            { ox: 9, oy: -2, r: 9.4, z0: 11, z1: 25 },
            { ox: 2, oy: -11, r: 7.8, z0: 13, z1: 25 },
            { ox: -8, oy: 6, r: 7.8, z0: 11, z1: 21 },
            { ox: 3, oy: 3, r: 8.6, z0: 14, z1: 24 },
          ]
        : [
            { ox: 6, oy: -4, r: 8.8, z0: 8, z1: 19 },
            { ox: -6, oy: -6, r: 7.8, z0: 9, z1: 18 },
            { ox: 10, oy: 3, r: 6.8, z0: 8, z1: 16 },
            { ox: 0, oy: 2, r: 7.6, z0: 10, z1: 19 },
          ];

    return buildStack(
      54,
      52,
      numSlices,
      (ctx, z, total, light, cx, cy) => {
        if (z <= 12) {
          const leanX = Math.sin(z * 0.24 + variant * 1.4) * 2.2 + (variant === 2 ? z * 0.25 : 0);
          const leanY = Math.cos(z * 0.22 + variant) * 1.0;
          const tr = Math.max(1.8, (z <= 2 ? 4.4 : 3.4) - z * 0.14);
          circlePx(ctx, cx + leanX, cy + leanY + 3, tr, barkDark);
          circlePx(ctx, cx + leanX - 1, cy + leanY + 2, tr * 0.65, z >= 5 ? barkLit : barkMid);
          if (z <= 2) {
            px(ctx, cx - 5, cy + 4, 3, 2, barkDark);
            px(ctx, cx + 3, cy + 4, 3, 2, barkDark);
          }
          if (z >= 7 && z <= 11) {
            px(ctx, cx + leanX - 5, cy + leanY - 1, 4, 2, barkDark);
            px(ctx, cx + leanX + 2, cy + leanY - 3, 4, 2, barkDark);
          }
        }
        for (let i = 0; i < boughs.length; i++) {
          const B = boughs[i];
          if (z < B.z0 || z > B.z1) continue;
          const t = (z - B.z0) / Math.max(1, B.z1 - B.z0);
          const env = Math.sin(t * Math.PI * 0.92 + 0.12);
          const rad = Math.max(2.4, B.r * env);
          clusterPx(ctx, cx + B.ox, cy + B.oy, rad, t * 0.85, pal, variant * 67 + i * 29 + (z >> 1) * 7, 0.26);
        }
      },
      { outline: false }
    );
  }

  // Crisp, sculpted, tiered evergreen conifers with deep shadow crevices (Moodboard craft, ZERO fuzzy blobs!)
  function createPineTree(variant, style = 0) {
    const pal =
      variant === 'snow'
        ? ['#0d1f2b', '#173647', '#245263', '#3d7484']
        : variant === 'autumn'
        ? ['#47211a', '#7d3a23', '#bd5c2a', '#e3903a', '#f5c75c']
        : ['#0b1e1c', '#13352c', '#1e523a', '#357844', '#66a84c'];
    const snowPal = ['#8eb4d2', '#bfdcf0', '#e4f3fc', '#ffffff'];
    const numSlices = style === 1 ? 28 : style === 2 ? 20 : 24;
    const widthMul = style === 1 ? 0.90 : style === 2 ? 1.12 : 1.0;

    return buildStack(
      46,
      46,
      numSlices,
      (ctx, z, total, light, cx, cy) => {
        if (z <= 5) {
          circlePx(ctx, cx, cy + 1, 2.8, '#2d1c18');
          circlePx(ctx, cx - 1, cy, 1.5, '#593b2f');
        }
        if (z >= 3) {
          const tier = (z - 3) / (numSlices - 4);
          const subTier = (z - 3) % 4;
          // Sharp dramatic tiered bough shelves (each 4-slice tier flares out then tucks sharply!)
          const flare = (3 - subTier) * 1.9;
          const baseR = Math.max(1.5, ((1 - tier) * 11.4 + flare) * widthMul);
          const branches = style === 1 ? 6 : 7;

          // Deep dark shadow crevice on underside of each bough tier
          if (subTier === 0) {
            circlePx(ctx, cx + 1, cy + 1, Math.max(1.8, baseR * 0.72), pal[0]);
          }

          for (let b = 0; b < branches; b++) {
            const ang = (b * Math.PI * 2) / branches + Math.floor((z - 3) / 4) * 0.62 + style * 0.7;
            const bLen = baseR * (0.76 + hash2(b * 13 + Math.floor((z - 3) / 4) + style * 11, 7) * 0.34);
            // Tapered conical needle bough fronds with sunlit NW highlights & deep SE crevices
            for (let step = 1; step <= 4; step++) {
              const frac = step / 4;
              const bx = cx + Math.cos(ang) * bLen * frac;
              const by = cy + Math.sin(ang) * bLen * frac;
              const r = Math.max(1.4, (1 - frac * 0.52) * (baseR * 0.36 + 1.1));
              const sunSide = (-Math.cos(ang) * 0.5 - Math.sin(ang) * 0.5) * 0.28;
              const bBias = Math.max(0.05, Math.min(0.95, tier * 0.62 + (subTier / 3) * 0.32 + sunSide));
              clusterPx(ctx, bx, by, r, bBias, pal, b * 17 + z * 5 + style * 23, 0.16);
            }
          }
          clusterPx(ctx, cx, cy, Math.max(1.6, baseR * 0.48), tier * 0.78 + (subTier / 3) * 0.2, pal, z * 11 + style * 7, 0.14);

          // Chunky sculpted sunlit snow-laden bough pillows (ZERO speckled noise!)
          if (variant === 'snow' && (subTier === 3 || z >= numSlices - 5)) {
            for (let b = 0; b < branches; b++) {
              const ang = (b * Math.PI * 2) / branches + Math.floor((z - 3) / 4) * 0.62 + style * 0.7;
              if (Math.cos(ang + 0.65) < -0.4 && z < numSlices - 6) continue;
              const bLen = baseR * 0.56;
              const sx = cx + Math.cos(ang) * bLen - 1.0;
              const sy = cy + Math.sin(ang) * bLen - 1.0;
              clusterPx(ctx, sx, sy, Math.max(1.8, baseR * 0.34), 0.58 + tier * 0.38, snowPal, b * 31 + z * 9, 0.12);
            }
            clusterPx(ctx, cx - 1, cy - 1, Math.max(1.8, baseR * 0.42), 0.78 + tier * 0.22, snowPal, z * 19, 0.1);
          }
        }
      },
      { outline: true, outlineHex: variant === 'snow' ? '#172d3d' : '#102420' }
    );
  }

  function createEtherFern() {
    const canopyPal = ['#164a56', '#227280', '#38a6ad', '#68dce0', '#c4f5f7'];
    return buildStack(
      44,
      44,
      22,
      (ctx, z, total, light, cx, cy) => {
        const stem = shadeColor('#475c70', light);
        if (z <= 12) {
          const r = Math.max(2, 4.4 - z * 0.18);
          circlePx(ctx, cx, cy, r, stem);
          if (z % 3 === 0) circlePx(ctx, cx - 1, cy - 1, r * 0.75, '#59d6e0');
        }
        if (z >= 11 && z <= 16) {
          const t = (z - 11) / 5;
          const r = 14.5 * Math.sin(t * Math.PI * 0.75 + 0.35);
          for (let k = 0; k < 6; k++) {
            const ang = (k * Math.PI) / 3;
            clusterPx(ctx, cx + Math.cos(ang) * r * 0.52, cy + Math.sin(ang) * r * 0.52, r * 0.48, 0.35 + t * 0.55, canopyPal, k * 13 + z);
          }
          clusterPx(ctx, cx, cy, r * 0.52, 0.45 + t * 0.5, canopyPal, z * 19);
        }
        if (z >= 17) {
          const r = Math.max(2.2, 8.2 - (z - 17) * 1.5);
          clusterPx(ctx, cx, cy, r, 0.5 + (z - 17) * 0.12, ['#9e5822', '#e09634', '#ffd866', '#fff8d4'], z * 27);
        }
      },
      { outline: false }
    );
  }

  // 6 organic soft-shaded biome boulders (blend naturally into banks & snow!)
  function createBiomeRock(style) {
    const isSnow = style.startsWith('snow');
    const wetPal = isSnow ? ['#283e54', '#3d5873', '#547390'] : ['#1f3647', '#2f4d61', '#45687c'];
    const rockPal = isSnow
      ? ['#3d5066', '#5e768f', '#88a1ba', '#bdd1e3']
      : ['#45505e', '#657282', '#909ead', '#c2ccd6'];
    const capPal = isSnow
      ? ['#a3c4dc', '#d5ecf8', '#eef9ff', '#ffffff']
      : ['#2d6434', '#4a9442', '#7cc24e', '#b2de64'];

    if (style === 'riverCrag' || style === 'snowCrag') {
      return buildStack(
        30,
        28,
        9,
        (ctx, z, total, light, cx, cy) => {
          const t = z / 8;
          const pal = z <= 1 ? wetPal : rockPal;
          const r = Math.max(2.4, (1 - t * 0.58) * 8.6);
          clusterPx(ctx, cx - 1 + t * 1.8, cy, r, t * 0.88, pal, z * 13 + (isSnow ? 91 : 17), 0.24);
          if (z <= 5) {
            clusterPx(ctx, cx + 4, cy + 2, Math.max(2, (1 - z / 6) * 5.6), t * 0.7, pal, z * 21 + 5, 0.2);
          }
          if (z >= 5) {
            clusterPx(ctx, cx - 2 + t * 1.6, cy - 2, Math.max(2.0, (1 - t * 0.52) * 6.8), 0.48 + t * 0.52, capPal, z * 19 + (isSnow ? 91 : 13), 0.16);
          }
        },
        { outline: false }
      );
    }

    if (style === 'riverSlab' || style === 'snowSlab') {
      return buildStack(
        34,
        24,
        5,
        (ctx, z, total, light, cx, cy) => {
          const t = z / 4;
          const pal = z === 0 ? wetPal : rockPal;
          const rw = 12 - z * 1.1;
          const rh = 7 - z * 0.7;
          ellipsePx(ctx, cx - 2, cy + 1, rw, rh, pal[Math.min(3, z)]);
          ellipsePx(ctx, cx - 4, cy - 1, rw * 0.65, rh * 0.62, pal[Math.min(3, z + 1)]);
          if (z >= 3) {
            clusterPx(ctx, cx - 4, cy - 1, 5.6 - (z - 3), 0.55 + t * 0.4, capPal, z * 23 + (isSnow ? 47 : 7), 0.18);
          }
        },
        { outline: false }
      );
    }

    return buildStack(
      32,
      28,
      7,
      (ctx, z, total, light, cx, cy) => {
        const t = z / 6;
        const pal = z <= 1 ? wetPal : rockPal;
        const r1 = Math.max(2.0, (1 - t * 0.58) * 7.4);
        clusterPx(ctx, cx - 5, cy - 1, r1, t * 0.85, pal, z * 13 + (isSnow ? 61 : 3), 0.22);
        if (z <= 4) {
          const r2 = Math.max(1.8, (1 - (z / 4) * 0.6) * 5.8);
          clusterPx(ctx, cx + 6, cy + 3, r2, (z / 4) * 0.8, pal, z * 17 + (isSnow ? 73 : 19), 0.22);
        }
        if (z >= 4 && isSnow) {
          clusterPx(ctx, cx - 6, cy - 2, Math.max(1.8, r1 * 0.8), 0.65 + t * 0.35, capPal, z * 29, 0.16);
        }
      },
      { outline: false }
    );
  }

  function createCrystalCluster() {
    return buildStack(
      30,
      30,
      18,
      (ctx, z, total, light, cx, cy) => {
        const r1 = Math.max(1.5, 6.2 - z * 0.3);
        clusterPx(ctx, cx, cy, r1, z / 17, ['#2a3748', '#46576b', '#75889c', '#b4c4d4'], z * 11);
        if (z <= 11) {
          clusterPx(ctx, cx - 5, cy + 3, Math.max(1.4, 4.5 - z * 0.32), z / 11, ['#2a3748', '#46576b', '#75889c'], z * 19);
        }
        if (z >= 14) circlePx(ctx, cx - 1, cy - 1, Math.max(1.2, r1 * 0.7), '#e6f4fc');
      },
      { outline: false }
    );
  }

  /* ------------------------------------------------------------------------
     5. GROUNDED STORYTELLING ARCHITECTURE (Beveled Mass & Crisp Contact!)
     ------------------------------------------------------------------------ */
  function createSupplyDepot(snowy = false) {
    return buildStack(
      52,
      40,
      13,
      (ctx, z, total, light, cx, cy) => {
        const bagDark = shadeColor('#6e5e46', light);
        const bagLit = shadeColor('#b8a582', light);
        const crateDark = shadeColor('#364434', light);
        const crate = shadeColor('#53684c', light);
        const crateLit = shadeColor('#809a74', light);
        const redDark = shadeColor('#962414', light);
        const red = shadeColor('#e04422', light);
        const redLit = shadeColor('#ff794d', light);
        const dark = '#1f2632';

        // Grounded timber shipping pallet + sculpted snowdrifts / dirt base
        if (z <= 3) {
          if (snowy) {
            clusterPx(ctx, cx - 14, cy - 10, 10 - z * 1.4, 0.55 + z * 0.14, ['#a8c6df', '#d4e9f7', '#eff8ff', '#ffffff'], z * 7 + 3, 0.15);
            clusterPx(ctx, cx + 10, cy + 8, 9 - z * 1.4, 0.55 + z * 0.14, ['#a8c6df', '#d4e9f7', '#eff8ff', '#ffffff'], z * 11 + 9, 0.15);
          }
          px(ctx, cx - 18, cy - 10, 36, 20, '#362c24');
          px(ctx, cx - 16, cy - 8, 32, 16, '#6e5844');
          for (let lx = -14; lx <= 12; lx += 5) px(ctx, cx + lx, cy - 8, 1, 16, '#46372a');
        }
        // L-shaped stacked sandbag wall with dark crevices & sunlit caps
        if (z >= 1 && z <= 6) {
          const col = z >= 5 && snowy ? '#eef8ff' : z >= 4 ? bagLit : bagDark;
          for (let sx = -18; sx <= 10; sx += 7) {
            ellipsePx(ctx, cx + sx + 2, cy - 11, 4.6, 3.0, dark);
            ellipsePx(ctx, cx + sx + 2, cy - 11, 4.0, 2.4, col);
          }
          for (let sy = -8; sy <= 6; sy += 6) {
            ellipsePx(ctx, cx - 17, cy + sy, 3.3, 4.0, dark);
            ellipsePx(ctx, cx - 17, cy + sy, 2.7, 3.4, col);
          }
        }
        // Beveled bolted military ammo crate with corner brackets
        if (z >= 2 && z <= 8) {
          px(ctx, cx - 12, cy - 5, 16, 13, crateDark);
          px(ctx, cx - 11, cy - 4, 14, 11, z >= 7 ? crateLit : crate);
          if (z === 8) {
            px(ctx, cx - 11, cy - 4, 14, 1, '#a5bd98'); // Sunlit top-left edge highlight!
            px(ctx, cx - 10, cy - 2, 12, 1, dark);
            px(ctx, cx - 10, cy + 4, 12, 1, dark);
            px(ctx, cx - 6, cy, 4, 2, '#d9a43d'); // Brass clasp
            if (snowy) px(ctx, cx - 10, cy - 3, 7, 4, '#f2faff');
          }
        }
        // 3 ribbed crimson industrial fuel barrels with sharp cylindrical rim shading & bungs!
        if (z >= 2 && z <= 12) {
          for (const [ox, oy] of [[9, -3], [12, 5], [5, 5]]) {
            const isRib = z === 5 || z === 9;
            circlePx(ctx, cx + ox, cy + oy, isRib ? 4.5 : 4.2, redDark);
            circlePx(ctx, cx + ox - 0.5, cy + oy - 0.5, 3.6, isRib ? '#dfd6c2' : red);
            px(ctx, cx + ox - 2, cy + oy - 2, 2, 2, isRib ? '#ffffff' : redLit);
            if (z === 12) {
              circlePx(ctx, cx + ox, cy + oy, 3.4, snowy ? '#eaf6ff' : '#2c3442');
              px(ctx, cx + ox - 1, cy + oy - 1, 2, 2, '#f2be44');
            }
          }
        }
      },
      { outline: true, shadeMin: 0.88, shadeSpan: 0.14, outlineHex: '#252c38' }
    );
  }

  function createBridgePylon() {
    return buildStack(
      18,
      18,
      18,
      (ctx, z, total, light, cx, cy) => {
        const dark = shadeColor('#2b3647', light);
        const steel = shadeColor('#65758a', light);
        const ivory = shadeColor('#dfd9ca', light);
        if (z <= 4) {
          px(ctx, cx - 6, cy - 6, 12, 12, dark);
          px(ctx, cx - 5, cy - 5, 10, 10, steel);
        } else if (z <= 14) {
          px(ctx, cx - 4, cy - 4, 8, 8, z % 4 === 0 ? dark : ivory);
        } else {
          px(ctx, cx - 3, cy - 3, 6, 6, dark);
          px(ctx, cx - 2, cy - 2, 4, 4, z === 17 ? '#fff3b8' : '#f29e38');
        }
      },
      { outline: false, shadeMin: 0.86, shadeSpan: 0.16 }
    );
  }

  // Weathered timber lakeside mooring pier with submerged dark pilings, bollards & coiled rope!
  function createRiverPier() {
    return buildStack(
      40,
      24,
      8,
      (ctx, z, total, light, cx, cy) => {
        const wetPost = '#2a221e';
        const woodDark = '#4e392a';
        const woodMid = '#7c5d44';
        const woodLit = '#a68262';
        // Submerged & water-line pilings (slices 0..4)
        if (z <= 4) {
          for (const px0 of [-16, -4, 8, 16]) {
            px(ctx, cx + px0 - 1, cy - 8, 3, 4, z <= 2 ? wetPost : woodDark);
            px(ctx, cx + px0 - 1, cy + 5, 3, 4, z <= 2 ? wetPost : woodDark);
          }
        }
        // Weathered crossbeams & plank deck (slices 4..6)
        if (z === 4 || z === 5 || z === 6) {
          px(ctx, cx - 18, cy - 7, 36, 14, woodDark);
          for (let lx = -16; lx <= 15; lx += 4) {
            const tone = lx % 8 === 0 ? woodLit : woodMid;
            px(ctx, cx + lx, cy - 6, 3, 12, tone);
          }
          // Subtle mossy patches near land end
          if (z === 6) {
            px(ctx, cx - 16, cy - 5, 4, 2, '#4c8f42');
            px(ctx, cx - 14, cy + 3, 3, 2, '#4c8f42');
            // Coiled hemp mooring rope
            circlePx(ctx, cx + 10, cy + 1, 2.4, '#c7ab7c');
            circlePx(ctx, cx + 10, cy + 1, 1.0, woodDark);
          }
        }
        // Raised timber mooring bollards (slice 7)
        if (z === 7) {
          for (const px0 of [-15, 15]) {
            px(ctx, cx + px0 - 1, cy - 7, 3, 3, '#c8ae82');
            px(ctx, cx + px0 - 1, cy + 5, 3, 3, '#c8ae82');
          }
        }
      },
      { outline: false }
    );
  }

  function createBioDome() {
    const insidePal = ['#1d5e3e', '#369154', '#66c468', '#f0b6c6'];
    return buildStack(
      66,
      66,
      22,
      (ctx, z, total, light, cx, cy) => {
        const ceramic = shadeColor('#dfdacf', light);
        const slate = shadeColor('#344052', light);
        const brass = shadeColor('#d99e3d', light);
        if (z <= 4) {
          circlePx(ctx, cx, cy, 27, slate);
          circlePx(ctx, cx, cy, 24, ceramic);
          px(ctx, cx - 29, cy - 5, 6, 10, ceramic);
          px(ctx, cx + 23, cy - 5, 6, 10, ceramic);
          if (z === 3) {
            px(ctx, cx - 28, cy - 3, 4, 6, '#62d4e0');
            px(ctx, cx + 24, cy - 3, 4, 6, '#62d4e0');
          }
        } else {
          const t = (z - 4) / 17;
          const r = Math.max(2, Math.cos(t * Math.PI * 0.48) * 23.5);
          if (z <= 12) clusterPx(ctx, cx, cy, r - 3, t * 0.9, insidePal, z * 13);
          const glassCol = z >= 16 ? '#c8f2f7' : z >= 11 ? '#68ccd9' : '#3a91a8';
          ctx.fillStyle = glassCol;
          for (let a = 0; a < 52; a++) {
            const ang = (a * Math.PI * 2) / 52;
            ctx.fillRect(Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r), 2, 2);
          }
          if (z >= 13) {
            circlePx(ctx, cx, cy, r, glassCol);
            circlePx(ctx, cx - r * 0.3, cy - r * 0.3, r * 0.42, '#ecffff');
          }
          if (z % 4 === 0) {
            for (let a = 0; a < 8; a++) {
              const ang = (a * Math.PI) / 4;
              px(ctx, cx + Math.cos(ang) * (r - 1), cy + Math.sin(ang) * (r - 1), 2, 2, ceramic);
            }
          }
          if (z === 21) circlePx(ctx, cx, cy, 4, brass);
        }
      },
      { outline: false }
    );
  }

  function createWeatherSpire() {
    return buildStack(
      50,
      50,
      28,
      (ctx, z, total, light, cx, cy) => {
        const ceramic = shadeColor('#e5e0d4', light);
        const slate = shadeColor('#323d4f', light);
        const vermilion = shadeColor('#e64922', light);
        const cyan = '#69dce8';
        const brass = shadeColor('#d99e3d', light);
        if (z <= 5) {
          circlePx(ctx, cx, cy, 18 - z * 0.5, slate);
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2 + Math.PI / 4;
            px(ctx, cx + Math.cos(a) * 13 - 3, cy + Math.sin(a) * 13 - 3, 6, 6, ceramic);
          }
        } else if (z <= 17) {
          const r = Math.max(5, 13.5 - (z - 5) * 0.45);
          circlePx(ctx, cx, cy, r, z % 4 === 0 ? slate : ceramic);
          if (z === 10 || z === 11) circlePx(ctx, cx, cy, r + 1.5, vermilion);
          if (z >= 12 && z <= 16) {
            px(ctx, cx - r, cy - 2, r * 2, 4, cyan);
            px(ctx, cx - 2, cy - r, 4, r * 2, cyan);
          }
        } else if (z <= 23) {
          circlePx(ctx, cx, cy, 6.2 - (z - 18) * 0.6, brass);
          circlePx(ctx, cx, cy, 3.2, '#b8f7ff');
        } else {
          circlePx(ctx, cx, cy, 2.2, '#ffffff');
        }
      },
      { outline: false }
    );
  }

  function createSolarArray() {
    return buildStack(
      38,
      30,
      8,
      (ctx, z, total, light, cx, cy) => {
        const frame = shadeColor('#68788c', light);
        const glass = shadeColor('#235d8a', light);
        if (z <= 2) {
          px(ctx, cx - 3, cy - 3, 6, 6, '#394657');
        } else {
          const oy = (z - 3) * 1.4 - 3;
          px(ctx, cx - 15, cy - 6 + oy, 30, 12, frame);
          px(ctx, cx - 13, cy - 4 + oy, 26, 8, glass);
          for (let gx = -9; gx <= 9; gx += 6) px(ctx, cx + gx, cy - 4 + oy, 1, 8, '#66d0e3');
          if (z === 7) px(ctx, cx - 12, cy - 3 + oy, 8, 2, '#9ceef7');
        }
      },
      { outline: false }
    );
  }

  function createControlTower() {
    return buildStack(
      44,
      44,
      24,
      (ctx, z, total, light, cx, cy) => {
        const stone = shadeColor('#758091', light);
        const ceramic = shadeColor('#e8e1d1', light);
        const vermilion = shadeColor('#e64a25', light);
        const glass = '#58cde0';
        if (z <= 12) {
          const w = 16 - z * 0.25;
          px(ctx, cx - w * 0.5, cy - w * 0.5, w, w, z % 4 === 0 ? stone : ceramic);
          if (z === 6 || z === 7) px(ctx, cx - w * 0.5, cy - w * 0.5, w, w, vermilion);
        } else if (z <= 19) {
          const w = 22 + (z - 13) * 0.75;
          px(ctx, cx - w * 0.5, cy - w * 0.5, w, w, z >= 15 && z <= 17 ? glass : ceramic);
          if (z >= 15 && z <= 17) px(ctx, cx - w * 0.4, cy - w * 0.4, w * 0.8, w * 0.8, '#1b2b3d');
        } else {
          const w = Math.max(6, 24 - (z - 19) * 3.5);
          px(ctx, cx - w * 0.5, cy - w * 0.5, w, w, z === 21 ? vermilion : ceramic);
        }
      },
      { outline: false }
    );
  }

  function createHangar() {
    return buildStack(
      64,
      44,
      15,
      (ctx, z, total, light, cx, cy) => {
        const metal = shadeColor('#616d80', light);
        const ceramic = shadeColor('#ded7c6', light);
        const vermilion = shadeColor('#e34a26', light);
        const h = Math.max(8, 34 - Math.pow(Math.max(0, z - 4) / 10, 1.5) * 26);
        px(ctx, cx - 28, cy - h * 0.5, 56, h, z % 3 === 0 ? metal : ceramic);
        if (z <= 7) px(ctx, cx + 24, cy - 11, 5, 22, '#141c28');
        if (z >= 11 && z <= 13) px(ctx, cx - 22, cy - h * 0.5, 9, h, vermilion);
      },
      { outline: false }
    );
  }

  function createMonolithPillar() {
    return buildStack(
      32,
      32,
      22,
      (ctx, z, total, light, cx, cy) => {
        const stone = shadeColor('#6a768a', light);
        const stoneLit = shadeColor('#a3b0bf', light);
        const brass = shadeColor('#dfa53d', light);
        const r = z <= 3 ? 11.5 - z * 0.4 : z <= 18 ? 8.2 - (z - 4) * 0.14 : 6.2 - (z - 19) * 1.1;
        px(ctx, cx - r, cy - r, r * 2, r * 2, z % 5 === 0 ? stone : stoneLit);
        if (z >= 5 && z <= 16 && z % 3 === 0) {
          px(ctx, cx - r - 1, cy - 1, r * 2 + 2, 2, '#5ad6e6');
          px(ctx, cx - 1, cy - r - 1, 2, r * 2 + 2, '#5ad6e6');
        }
        if (z === 17 || z === 18) px(ctx, cx - r - 1, cy - r - 1, r * 2 + 2, r * 2 + 2, brass);
      },
      { outline: false }
    );
  }

  function createBrassRingGate() {
    return buildStack(
      54,
      18,
      26,
      (ctx, z, total, light, cx, cy) => {
        const brass = shadeColor('#d99e3d', light);
        const stone = shadeColor('#556375', light);
        const glow = '#68dceb';
        if (z <= 5) {
          px(ctx, cx - 23, cy - 6, 11, 12, stone);
          px(ctx, cx + 12, cy - 6, 11, 12, stone);
        } else if (z <= 17) {
          px(ctx, cx - 21, cy - 4, 7, 8, brass);
          px(ctx, cx + 14, cy - 4, 7, 8, brass);
          if (z % 3 === 0) {
            px(ctx, cx - 15, cy - 1, 2, 2, glow);
            px(ctx, cx + 13, cy - 1, 2, 2, glow);
          }
        } else {
          const t = (z - 18) / 7;
          const span = Math.round(21 * Math.cos(t * Math.PI * 0.45));
          px(ctx, cx - 21, cy - 4, 21 - span + 6, 8, brass);
          px(ctx, cx + span - 6, cy - 4, 21 - span + 6, 8, brass);
          if (z >= 23) px(ctx, cx - 16, cy - 4, 32, 8, brass);
        }
      },
      { outline: false }
    );
  }

  function createWindTurbineMast() {
    return buildStack(
      24,
      24,
      24,
      (ctx, z, total, light, cx, cy) => {
        const ceramic = shadeColor('#e8e2d3', light);
        const vermilion = shadeColor('#e64a25', light);
        const r = z <= 3 ? 6.5 - z * 0.7 : Math.max(2.2, 4.2 - z * 0.09);
        circlePx(ctx, cx, cy, r, z === 14 || z === 15 ? vermilion : ceramic);
        if (z >= 21) {
          px(ctx, cx - 4, cy - 3, 10, 6, ceramic);
          px(ctx, cx + 4, cy - 2, 3, 4, '#d99e3d');
        }
      },
      { outline: false }
    );
  }

  function createFuelSilo() {
    return buildStack(
      26,
      26,
      13,
      (ctx, z, total, light, cx, cy) => {
        const red = shadeColor('#e04826', light);
        const stripe = shadeColor('#ede5d1', light);
        const steel = shadeColor('#475366', light);
        circlePx(ctx, cx, cy, z <= 1 ? 8.6 : 7.6, z === 5 || z === 6 ? stripe : red);
        if (z >= 2 && z <= 9) {
          px(ctx, cx - 8, cy - 1, 2, 2, steel);
          px(ctx, cx + 6, cy - 1, 2, 2, steel);
        }
        if (z >= 10) {
          circlePx(ctx, cx, cy, 5.8, steel);
          circlePx(ctx, cx, cy, 2.2, '#d99e3c');
        }
      },
      { outline: false }
    );
  }

  function createTurretBase() {
    return buildStack(
      34,
      34,
      11,
      (ctx, z, total, light, cx, cy) => {
        const stone = shadeColor('#596373', light);
        const iron = shadeColor('#313a4a', light);
        const brass = shadeColor('#d99d3b', light);
        const r = 13 - z * 0.3;
        px(ctx, cx - r, cy - r, r * 2, r * 2, stone);
        if (z >= 8) {
          circlePx(ctx, cx, cy, 9.5, iron);
          circlePx(ctx, cx, cy, 7.5, brass);
        }
      },
      { outline: true }
    );
  }

  function createTurretHead() {
    return buildStack(
      36,
      28,
      10,
      (ctx, z, total, light, cx, cy) => {
        const iron = shadeColor('#394457', light);
        const red = shadeColor('#df4629', light);
        const barrel = shadeColor('#a3b0c2', light);
        if (z >= 1 && z <= 8) {
          px(ctx, cx - 8, cy - 7, 16, 14, iron);
          if (z >= 4 && z <= 6) {
            px(ctx, cx + 6, cy - 4, 12, 2, barrel);
            px(ctx, cx + 6, cy + 2, 12, 2, barrel);
            px(ctx, cx - 6, cy - 5, 8, 10, red);
          }
        }
        if (z === 9) px(ctx, cx - 4, cy - 3, 6, 6, '#e0ac48');
      },
      { outline: true }
    );
  }

  /* ------------------------------------------------------------------------
     COMPOSITE RENDERERS & UNIFIED SINGLE-PASS SHADOWS
     ------------------------------------------------------------------------ */
  function drawStack(ctx, stack, sx, sy, opts = {}) {
    const angle = opts.angle || 0;
    const alt = opts.alt || 0;
    const scale = opts.scale || 1;
    const sliceStep = (opts.sliceStep || 1.2) * scale;
    const roll = opts.roll || 0;
    const pitch = opts.pitch || 0;
    const flash = !!opts.flash;
    const arr = flash ? stack.flashSlices : stack.slices;
    const hw = stack.w * 0.5;
    const hh = stack.h * 0.5;

    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    const fwdX = Math.cos(angle);
    const fwdY = Math.sin(angle);

    const totalH = arr.length * sliceStep;
    const useComp = stack.outline && !flash && stack.w * scale < 156 && stack.h * scale + totalH < 190;

    if (useComp) {
      const cw = _comp.c.width;
      const ch = _comp.c.height;
      const baseX = cw * 0.5;
      const baseY = ch - hh * scale - 10;

      _comp.ctx.clearRect(0, 0, cw, ch);
      for (let i = 0; i < arr.length; i++) {
        const bank = (i - arr.length * 0.38) * 0.22;
        const ox = (perpX * roll + fwdX * pitch) * bank * scale;
        const oy = (perpY * roll + fwdY * pitch) * bank * scale - i * sliceStep;
        _comp.ctx.save();
        _comp.ctx.translate(Math.round(baseX + ox), Math.round(baseY + oy));
        if (angle !== 0) _comp.ctx.rotate(angle);
        if (scale !== 1) _comp.ctx.scale(scale, scale);
        _comp.ctx.drawImage(arr[i], -hw, -hh);
        _comp.ctx.restore();
      }

      _sil.ctx.globalCompositeOperation = 'source-over';
      _sil.ctx.clearRect(0, 0, cw, ch);
      _sil.ctx.drawImage(_comp.c, 0, 0);
      _sil.ctx.globalCompositeOperation = 'source-in';
      _sil.ctx.fillStyle = stack.outlineHex || '#151d2b';
      _sil.ctx.fillRect(0, 0, cw, ch);
      _sil.ctx.globalCompositeOperation = 'source-over';

      const dx = Math.round(sx - baseX);
      const dy = Math.round(sy - alt - baseY);
      ctx.drawImage(_sil.c, dx - 1, dy);
      ctx.drawImage(_sil.c, dx + 1, dy);
      ctx.drawImage(_sil.c, dx, dy - 1);
      ctx.drawImage(_sil.c, dx, dy + 1);
      ctx.drawImage(_comp.c, dx, dy);
      return;
    }

    for (let i = 0; i < arr.length; i++) {
      const bank = (i - arr.length * 0.38) * 0.22;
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
    const alpha = opts.alpha !== undefined ? opts.alpha : 0.36;
    const ox = alt * 1.12 + (opts.extraX || 0);
    const oy = alt * 0.84 + (opts.extraY || 0);
    const shrink = 1 - Math.min(0.22, alt * 0.003);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(sx + ox), Math.round(sy + oy));
    if (angle !== 0) ctx.rotate(angle);
    ctx.scale(scale * shrink, scale * shrink * 0.88);
    ctx.drawImage(stack.shadow, -stack.w * 0.5, -stack.h * 0.5);
    ctx.restore();
  }

  // UNIFIED SINGLE-PASS TILTROTOR SHADOW (Unmistakably offset for hovering altitude readability!)
  function drawTiltrotorShadow(ctx, stack, sx, sy, opts = {}) {
    const angle = opts.angle || 0;
    const alt = opts.alt || 14;
    const alpha = opts.alpha !== undefined ? opts.alpha : 0.40;
    const wingSpan = opts.wingSpan || 27;
    const rotorR = opts.rotorRadius || 15;
    const ox = alt * 1.15 + 11;
    const oy = alt * 0.92 + 10;
    const shrink = 1 - Math.min(0.22, alt * 0.003);

    const cw = _sil.c.width;
    const ch = _sil.c.height;
    const cx0 = cw * 0.5;
    const cy0 = ch * 0.5;

    _sil.ctx.globalCompositeOperation = 'source-over';
    _sil.ctx.clearRect(0, 0, cw, ch);
    _sil.ctx.save();
    _sil.ctx.translate(cx0, cy0);
    _sil.ctx.rotate(angle);
    _sil.ctx.scale(shrink, shrink * 0.88);
    // Fuselage + swept wings shadow
    _sil.ctx.drawImage(stack.shadow, -stack.w * 0.5, -stack.h * 0.5);
    // Compact nacelle + rotor sweep shadow (composited once at 100% alpha -> zero dark-square seam!)
    circlePx(_sil.ctx, -5, -wingSpan, rotorR * 0.62, '#0b1422');
    circlePx(_sil.ctx, -5, wingSpan, rotorR * 0.62, '#0b1422');
    _sil.ctx.restore();

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(_sil.c, Math.round(sx + ox - cx0), Math.round(sy + oy - cy0));
    ctx.restore();
  }

  function drawPixelArc(ctx, cx, cy, r, a0, a1, color, thick = 1) {
    ctx.fillStyle = color;
    const steps = Math.max(12, Math.round(r * 2.2));
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), thick, thick);
    }
  }

  function drawTiltrotorCraft(ctx, sprites, sx, sy, state) {
    const {
      bodyStack,
      nacelleStack,
      angle,
      alt,
      roll,
      pitch,
      tilt,
      rotorAngle,
      rpm,
      flash,
      wingSpan = 27,
      rotorRadius = 16,
      dashing = false,
      hoverVortex = false,
      scale = 1,
    } = state;

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const perpX = -sin;
    const perpY = cos;

    const tipOffset = (side) => {
      const fwdShift = -5 + tilt * 5.0;
      const lx = cos * fwdShift + perpX * (side * wingSpan);
      const ly = sin * fwdShift + perpY * (side * wingSpan);
      return { x: sx + lx * scale, y: sy + ly * scale };
    };

    const leftTip = tipOffset(-1);
    const rightTip = tipOffset(1);

    if (rpm > 0.5 && (tilt > 0.35 || dashing)) {
      const flameLen = (4 + tilt * 8 + (dashing ? 11 : 0)) * (0.85 + Math.random() * 0.3);
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(sy - alt - 10 * scale));
      ctx.rotate(angle);
      ctx.fillStyle = dashing ? '#70e8f5' : '#ff9838';
      ctx.fillRect(-36 - flameLen, -2, Math.round(flameLen), 4);
      ctx.fillStyle = '#fff9df';
      ctx.fillRect(-36 - flameLen * 0.5, -1, Math.round(flameLen * 0.5), 2);
      ctx.restore();
    }

    drawStack(ctx, bodyStack, sx, sy, {
      angle,
      alt,
      roll,
      pitch,
      scale,
      sliceStep: 1.15,
      flash,
    });

    const drawRotorSide = (tip, side) => {
      const bankLift = side * roll * 2.2 * scale;
      const nacAlt = alt + 7.5 * scale + bankLift;

      drawStack(ctx, nacelleStack, tip.x, tip.y, {
        angle,
        alt: nacAlt,
        scale,
        sliceStep: 1.02,
        flash,
      });

      const hubX = Math.round(tip.x + cos * (1 + tilt * 5.2 * scale));
      const hubY = Math.round(tip.y + sin * (1 + tilt * 5.2 * scale) - nacAlt - 10.6 * scale);
      const spin = rotorAngle * (side < 0 ? -1 : 1);
      const rad = Math.round(rotorRadius * scale);
      const squashX = 1 - tilt * 0.58;

      ctx.save();
      ctx.translate(hubX, hubY);
      ctx.rotate(angle);
      ctx.scale(squashX, 1);

      // CRISP TACTICAL 3-BLADE PROPROTOR + DELICATE 1PX PIXEL MOTION ARCS (ZERO muddy white blobs!)
      if (rpm > 0.35) {
        const arcCol = hoverVortex ? 'rgba(242, 250, 232, 0.52)' : 'rgba(232, 240, 248, 0.42)';
        const trailCol = 'rgba(20, 28, 42, 0.28)';
        drawPixelArc(ctx, 0, 0, rad, spin, spin + 1.1, arcCol, 1);
        drawPixelArc(ctx, 0, 0, rad, spin + Math.PI, spin + Math.PI + 1.1, arcCol, 1);
        drawPixelArc(ctx, 0, 0, rad - 3, spin + 0.5, spin + 1.4, trailCol, 1);
        drawPixelArc(ctx, 0, 0, rad - 3, spin + Math.PI + 0.5, spin + Math.PI + 1.4, trailCol, 1);
      }

      // Sharp dark-outlined 3-blade rotor propellers with bright signal-orange & gold warning tips!
      for (let b = 0; b < 3; b++) {
        const ba = spin + (b * Math.PI * 2) / 3;
        ctx.save();
        ctx.rotate(ba);
        // Subtle 1px dark motion wake immediately behind blade
        ctx.fillStyle = 'rgba(18, 26, 38, 0.32)';
        ctx.fillRect(3, side < 0 ? 1 : -3, rad - 4, 2);
        // Crisp 2px dark-carbon rotor blade
        ctx.fillStyle = '#121924';
        ctx.fillRect(0, -1, rad, 3);
        ctx.fillStyle = '#38465c';
        ctx.fillRect(2, -1, rad - 6, 1);
        // High-visibility signal vermilion + warm gold tip stripe
        ctx.fillStyle = '#eb4e24';
        ctx.fillRect(rad - 5, -1, 3, 2);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(rad - 2, -1, 2, 2);
        ctx.restore();
      }

      // Gleaming central rotor spinner cap
      ctx.fillStyle = '#121924';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.fillStyle = '#eee6d4';
      ctx.fillRect(-2, -2, 4, 4);
      ctx.fillStyle = '#e64722';
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    };

    drawRotorSide(leftTip, -1);
    drawRotorSide(rightTip, 1);
  }

  function createSpriteLibrary() {
    return {
      galefalcon: createGalefalconBody(),
      nacelle: createDuctedNacelle(),
      railTankHull: createRailTankHull(),
      railTankTurret: createRailTankTurret(),
      tankWreck: createTankWreck(),
      dartDrone: createDartDrone(),
      shieldCorvette: createShieldCorvette(),
      valkyrieAce: createValkyrieAce(),
      wingmanDrone: createWingmanDrone(),
      leviathanBoss: createLeviathanBoss(),
      sakuraTree: createSakuraTree(0),
      sakuraTall: createSakuraTree(1),
      sakuraYoung: createSakuraTree(2),
      pineGreen: createPineTree('green', 0),
      pineGreenTall: createPineTree('green', 1),
      pineGreenWide: createPineTree('green', 2),
      pineSnow: createPineTree('snow', 0),
      pineSnowTall: createPineTree('snow', 1),
      pineSnowWide: createPineTree('snow', 2),
      pineAutumn: createPineTree('autumn', 0),
      etherFern: createEtherFern(),
      riverRockA: createBiomeRock('riverCrag'),
      riverRockB: createBiomeRock('riverSlab'),
      riverRockC: createBiomeRock('riverTwin'),
      snowRockA: createBiomeRock('snowCrag'),
      snowRockB: createBiomeRock('snowSlab'),
      snowRockC: createBiomeRock('snowTwin'),
      snowRock: createBiomeRock('snowCrag'),
      crystalCluster: createCrystalCluster(),
      supplyDepot: createSupplyDepot(false),
      supplyDepotSnow: createSupplyDepot(true),
      bridgePylon: createBridgePylon(),
      riverPier: createRiverPier(),
      bioDome: createBioDome(),
      weatherSpire: createWeatherSpire(),
      solarArray: createSolarArray(),
      controlTower: createControlTower(),
      hangar: createHangar(),
      monolithPillar: createMonolithPillar(),
      brassRingGate: createBrassRingGate(),
      windTurbineMast: createWindTurbineMast(),
      fuelSilo: createFuelSilo(),
      turretBase: createTurretBase(),
      turretHead: createTurretHead(),
      fireballStages: createFireballStages(),
      smokeStages: createSmokeStages('ash'),
      smokeWarmStages: createSmokeStages('warm'),
      smokeSootStages: createSmokeStages('soot'),
      snowPuffStages: createSnowPuffStages(),
      skyClouds: createSkyCloudSprites(),
      drawStack,
      drawStackShadow,
      drawTiltrotorShadow,
      drawTiltrotorCraft,
    };
  }

  global.createSpriteLibrary = createSpriteLibrary;
})(window);
