/* ==========================================================================
   GALEFALCON: SKY-CHASM — v2 High-Craft 2D Pixel-Slice Stacking Engine
   Zero 3D engine — crisp 1px dark silhouette outlines, 26-slice futuristic
   ducted-fan tiltrotor gunship, armored ground tanks, crystal sakura trees,
   glacier conifers, bioluminescent flora, bio-domes, and orbital structures.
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

  function ellipsePx(ctx, cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    const minX = Math.floor(cx - rx);
    const maxX = Math.ceil(cx + rx);
    const minY = Math.floor(cy - ry);
    const maxY = Math.ceil(cy + ry);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  // Pre-allocated tiny offscreen buffers for crisp zero-zebra-stripe outer 1px silhouette outlines!
  const _comp = makeCanvas(160, 180);
  const _sil = makeCanvas(160, 180);

  function buildStack(w, h, numSlices, drawSliceFn, opts = {}) {
    const useOutline = opts.outline !== false;
    const outlineHex = opts.outlineHex || '#141d2e';
    const slices = [];
    const flashSlices = [];
    const shadow = makeCanvas(w, h);

    for (let z = 0; z < numSlices; z++) {
      const { c, ctx } = makeCanvas(w, h);
      const t = numSlices > 1 ? z / (numSlices - 1) : 1;
      // Rich sunlit ambient gradient from deep underside to bright top rim
      const light = 0.62 + Math.pow(t, 0.85) * 0.50;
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
    shadow.ctx.fillStyle = '#0c1626';
    shadow.ctx.fillRect(0, 0, w, h);

    return { w, h, slices, flashSlices, shadow: shadow.c, outline: useOutline, outlineHex };
  }

  /* ------------------------------------------------------------------------
     1. PLAYER: "岚隼-X" (GALEFALCON-X) Futuristic Twin-Ducted Tiltrotor Gunship
        64x64 high-craft canvas, 24 stacked pixel slices + 1px dark silhouette!
        Nose points RIGHT (+X).
     ------------------------------------------------------------------------ */
  function createGalefalconBody() {
    return buildStack(64, 64, 24, (ctx, z, total, light, cx, cy) => {
      const dark = shadeColor('#2b3340', light);        // Stealth carbon-slate
      const armor = shadeColor('#555f6e', light);       // Tactical gunmetal
      const olive = shadeColor('#6b7265', light);       // Military titanium-sage
      const ceramic = shadeColor('#d9d4c4', light);     // Future white-ceramic plating
      const vermilion = shadeColor('#f05629', light);   // Bold safety-vermilion accent
      const glowCyan = z >= 16 ? '#a8fbff' : '#42d9eb'; // Cyber cockpit glass
      const brass = shadeColor('#dfa53f', light);

      // Slices 0..5: Underslung electro-optical turret + twin rotary autocannon + belly keel
      if (z >= 0 && z <= 5) {
        px(ctx, cx - 12, cy - 5, 26, 10, dark);
        px(ctx, cx + 14, cy - 3, 7, 6, armor);
        // Twin protruding chin rotary rail-barrels
        if (z >= 2 && z <= 4) {
          px(ctx, cx + 20, cy - 2, 7, 1, '#9fb0c4');
          px(ctx, cx + 20, cy + 1, 7, 1, '#9fb0c4');
          px(ctx, cx + 25, cy - 2, 2, 1, '#ff7d3d');
          px(ctx, cx + 25, cy + 1, 2, 1, '#ff7d3d');
        }
        // Glowing emerald electro-optical targeting pod under nose
        if (z === 4 || z === 5) {
          px(ctx, cx + 17, cy - 2, 3, 4, '#24303e');
          px(ctx, cx + 19, cy - 1, 2, 2, '#5effb8');
        }
      }

      // Slices 4..8: Underslung multi-tube micro-missile pods (orange warhead tips!)
      if (z >= 4 && z <= 8) {
        for (const side of [-1, 1]) {
          const py = cy + side * 12 - 2;
          px(ctx, cx - 2, py, 10, 5, dark);
          px(ctx, cx + 1, py + 1, 6, 3, armor);
          // Glowing orange warhead nose dots
          if (z === 5 || z === 7) {
            px(ctx, cx + 8, py + 1, 1, 1, '#ff9838');
            px(ctx, cx + 8, py + 3, 1, 1, '#ff9838');
          }
        }
      }

      // Slices 5..15: Main angular stealth-composite fuselage
      if (z >= 5 && z <= 15) {
        const taper = z >= 12 ? (z - 11) : 0;
        const bodyH = Math.max(6, 14 - taper);
        px(ctx, cx - 18 + taper, cy - bodyH / 2, 36 - taper * 2, bodyH, z >= 10 ? olive : armor);
        // Ceramic upper shoulder plating
        if (z >= 9 && z <= 14) {
          px(ctx, cx - 13, cy - bodyH / 2 + 1, 26 - taper, bodyH - 2, ceramic);
          px(ctx, cx - 9, cy - bodyH / 2 + 2, 18 - taper, bodyH - 4, olive);
        }
        // Sculpted angular stealth nose prow
        px(ctx, cx + 15, cy - 4 + Math.floor(taper * 0.5), 7 - Math.floor(taper * 0.6), Math.max(2, 8 - taper), dark);
        if (z >= 7 && z <= 11) {
          px(ctx, cx + 19, cy - 2, 4, 4, ceramic);
          px(ctx, cx + 22, cy - 1, 2, 2, vermilion);
        }
        // Flank vermilion squadron stripes & heat-sink louvers
        if (z >= 9 && z <= 13) {
          px(ctx, cx - 14, cy - Math.floor(bodyH / 2), 18, 2, vermilion);
          px(ctx, cx - 14, cy + Math.floor(bodyH / 2) - 2, 18, 2, vermilion);
          // Dark louvered intake vents
          for (let lx = -10; lx <= 2; lx += 3) {
            px(ctx, cx + lx, cy - 3, 1, 6, dark);
          }
        }
        // Rear vector exhaust bay
        if (z >= 7 && z <= 12) {
          px(ctx, cx - 20, cy - 4, 3, 8, '#1b2330');
          px(ctx, cx - 19, cy - 2, 2, 4, '#5ae8ff');
        }
      }

      // Slices 8..13: Swept heavy gull wings with ceramic bands & titanium wingtip yokes
      if (z >= 8 && z <= 13) {
        const span = z >= 9 && z <= 11 ? 21 : 18;
        const chord = z === 10 || z === 11 ? 11 : 9;
        // Main swept wing box
        px(ctx, cx - 5, cy - span, chord, span * 2, armor);
        px(ctx, cx - 4, cy - span + 1, chord - 2, span * 2 - 2, olive);
        // Forward ceramic & vermilion leading edge strips
        px(ctx, cx + chord - 6, cy - span + 1, 2, span * 2 - 2, ceramic);
        px(ctx, cx + chord - 8, cy - span + 2, 2, span * 2 - 4, vermilion);
        // Tactical white star / chevron marking on mid-wing
        if (z === 12) {
          px(ctx, cx - 1, cy - 13, 3, 3, '#f6f1e3');
          px(ctx, cx - 1, cy + 10, 3, 3, '#f6f1e3');
        }
        // Heavy brass/titanium tilt-axle yokes at wingtips
        px(ctx, cx - 2, cy - span - 2, 6, 4, brass);
        px(ctx, cx - 2, cy + span - 2, 6, 4, brass);
      }

      // Slices 12..19: Futuristic armored bubble cyber-cockpit canopy!
      if (z >= 12 && z <= 19) {
        const t = (z - 12) / 7;
        const rx = Math.max(2.5, 8.5 - t * 4.5);
        const ry = Math.max(2, 5.2 - t * 2.8);
        ellipsePx(ctx, cx + 8, cy, rx, ry, glowCyan);
        // Dark stealth canopy bow frame
        if (z <= 16) {
          px(ctx, cx + 10, cy - ry, 1, ry * 2, dark);
          px(ctx, cx + 5, cy - ry, 1, ry * 2, dark);
        }
        // Crisp bright sunlit specular highlight arc on dome
        if (z >= 16) {
          px(ctx, cx + 7, cy - 1, Math.max(2, rx * 0.7), 2, '#e6ffff');
        }
        if (z === 19) {
          px(ctx, cx + 8, cy - 1, 3, 1, '#ffffff');
        }
      }

      // Slices 15..20: Dorsal turbine spine & cooling louvers
      if (z >= 15 && z <= 20) {
        const w = 16 - (z - 15) * 1.5;
        const h = Math.max(3, 8 - (z - 15));
        px(ctx, cx - 13, cy - h / 2, w, h, z >= 18 ? ceramic : armor);
        if (z === 17 || z === 18) {
          for (let lx = -11; lx <= -3; lx += 3) {
            px(ctx, cx + lx, cy - 2, 1, 4, dark);
          }
        }
        if (z === 20) {
          px(ctx, cx - 10, cy - 1, 8, 2, vermilion);
        }
      }

      // Slices 11..23: Dramatic high-canted stealth Twin V-Tail fins with bold orange spine!
      if (z >= 11 && z <= 23) {
        const lift = z - 11;
        const spread = 4 + Math.floor(lift * 0.72);
        const tailX = cx - 22 - Math.floor(lift * 0.28);
        const finLen = Math.max(4, 9 - Math.floor(lift * 0.25));
        px(ctx, tailX, cy - spread - 1, finLen, 3, dark);
        px(ctx, tailX, cy + spread - 2, finLen, 3, dark);
        // Bold safety-vermilion leading edge & bright ceramic tip
        px(ctx, tailX + finLen - 3, cy - spread - 1, 3, 3, vermilion);
        px(ctx, tailX + finLen - 3, cy + spread - 2, 3, 3, vermilion);
        if (z >= 21) {
          px(ctx, tailX + finLen - 2, cy - spread - 1, 2, 2, '#ffb670');
          px(ctx, tailX + finLen - 2, cy + spread - 2, 2, 2, '#ffb670');
        }
      }
    });
  }

  // Futuristic Armored Ducted-Fan Tiltrotor Nacelle Pod (24x24, 12 slices)
  function createDuctedNacelle() {
    return buildStack(24, 24, 12, (ctx, z, total, light, cx, cy) => {
      const dark = shadeColor('#252d3a', light);
      const ceramic = shadeColor('#dad4c3', light);
      const vermilion = shadeColor('#f05629', light);
      const cyan = '#63f3ff';

      // Lower glowing cyan ion-thruster nozzle ring (slices 0..3)
      if (z <= 3) {
        circlePx(ctx, cx, cy, 7.5, dark);
        circlePx(ctx, cx, cy, 4.5, z <= 1 ? cyan : '#1b3d54');
      }
      // Armored circular duct shroud (slices 3..10)
      if (z >= 3 && z <= 10) {
        const outerR = z >= 5 && z <= 8 ? 8.8 : 8.0;
        const col = z === 6 || z === 7 ? vermilion : z >= 8 ? ceramic : shadeColor('#546072', light);
        circlePx(ctx, cx, cy, outerR, col);
        // Recessed fan duct cavity
        circlePx(ctx, cx, cy, 5.8, '#182230');
        // Crossbar / stator mesh inside duct
        if (z === 8 || z === 9) {
          px(ctx, cx - 5, cy - 1, 10, 1, '#39485e');
          px(ctx, cx - 1, cy - 5, 1, 10, '#39485e');
        }
      }
      // Top intake chamfer rim + central spinner cone (slice 11)
      if (z === 11) {
        circlePx(ctx, cx, cy, 8.0, ceramic);
        circlePx(ctx, cx, cy, 6.0, '#182230');
        circlePx(ctx, cx, cy, 2.2, '#dfa53f');
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. ARMORED GROUND RAIL-TANK & CHARRED WRECK (Inspired by Reference #3!)
     ------------------------------------------------------------------------ */
  function createRailTankHull() {
    // 44x34, 12 slices — desert-gold & slate sci-fi MBT leaving snow tracks!
    return buildStack(44, 34, 12, (ctx, z, total, light, cx, cy) => {
      const tread = shadeColor('#262d38', light);
      const sand = shadeColor('#cfa978', light);
      const sandLit = shadeColor('#ebd0a4', light);
      const trim = shadeColor('#e3582c', light);
      const dark = shadeColor('#424a59', light);

      // Heavy armored tracks (slices 0..5)
      if (z <= 5) {
        px(ctx, cx - 16, cy - 11, 32, 5, tread);
        px(ctx, cx - 16, cy + 6, 32, 5, tread);
        // Track tread notches
        if (z === 2) {
          for (let tx = -14; tx <= 14; tx += 4) {
            px(ctx, cx + tx, cy - 11, 2, 5, '#465063');
            px(ctx, cx + tx, cy + 6, 2, 5, '#465063');
          }
        }
      }
      // Sloped composite main hull (slices 3..11)
      if (z >= 3 && z <= 11) {
        const shrink = z >= 9 ? z - 8 : 0;
        px(ctx, cx - 15 + shrink, cy - 8, 31 - shrink * 2, 16, z >= 8 ? sandLit : sand);
        // Rear radiator deck & glowing taillights
        px(ctx, cx - 15 + shrink, cy - 6, 6, 12, dark);
        if (z >= 6 && z <= 8) {
          px(ctx, cx - 16, cy - 7, 2, 3, '#ff4c29');
          px(ctx, cx - 16, cy + 4, 2, 3, '#ff4c29');
          // Front cyber-headlights
          px(ctx, cx + 15, cy - 6, 2, 2, '#9efbff');
          px(ctx, cx + 15, cy + 4, 2, 2, '#9efbff');
        }
        if (z === 10 || z === 11) {
          px(ctx, cx + 4, cy - 6, 4, 12, trim);
        }
      }
    });
  }

  function createRailTankTurret() {
    // 48x30, 9 slices — rotating sci-fi railgun tank turret
    return buildStack(48, 30, 9, (ctx, z, total, light, cx, cy) => {
      const sand = shadeColor('#d6b280', light);
      const sandLit = shadeColor('#f0d8ae', light);
      const gun = shadeColor('#495466', light);
      const dark = shadeColor('#27303e', light);

      if (z >= 0 && z <= 7) {
        const s = z >= 6 ? 2 : 0;
        px(ctx, cx - 10 + s, cy - 7 + s, 19 - s * 2, 14 - s * 2, z >= 5 ? sandLit : sand);
        // Long futuristic railgun barrel
        if (z >= 2 && z <= 5) {
          px(ctx, cx + 8, cy - 2, 15, 4, gun);
          px(ctx, cx + 10, cy - 1, 13, 2, '#78f0ff'); // Cyan rail charge slot!
          px(ctx, cx + 21, cy - 2, 3, 4, dark);
        }
      }
      if (z === 7 || z === 8) {
        circlePx(ctx, cx - 3, cy - 2, 3, dark);
        px(ctx, cx - 7, cy + 2, 4, 3, '#e3582c');
      }
    });
  }

  function createTankWreck() {
    // 44x34, 8 slices — blackened smoking destroyed tank hull
    return buildStack(44, 34, 8, (ctx, z, total, light, cx, cy) => {
      const char = shadeColor('#3d2c26', light);
      const soot = shadeColor('#241e21', light);
      px(ctx, cx - 15, cy - 10, 30, 20, z % 2 === 0 ? char : soot);
      if (z >= 4) {
        circlePx(ctx, cx + 2, cy, 4.5, '#191416');
        if (z >= 6) circlePx(ctx, cx + 2, cy, 2.5, '#ff7329');
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. AERIAL ENEMY FLEET & SKY LEVIATHAN BOSS (All Outlined!)
     ------------------------------------------------------------------------ */
  function createDartDrone() {
    return buildStack(32, 32, 12, (ctx, z, total, light, cx, cy) => {
      const dark = shadeColor('#293245', light);
      const red = shadeColor('#e04129', light);
      const ceramic = shadeColor('#dbd2c0', light);
      if (z >= 2 && z <= 8) {
        px(ctx, cx - 9, cy - 3, 19, 6, dark);
        px(ctx, cx + 8, cy - 1, 6, 2, red);
      }
      if (z >= 4 && z <= 7) {
        px(ctx, cx - 6, cy - 12, 6, 24, dark);
        px(ctx, cx - 2, cy - 10, 6, 20, red);
        px(ctx, cx + 2, cy - 6, 4, 12, ceramic);
      }
      if (z >= 7 && z <= 11) {
        ellipsePx(ctx, cx + 2, cy, 5 - (z - 7) * 0.7, 3 - (z - 7) * 0.4, '#ffc84d');
        if (z === 11) px(ctx, cx + 2, cy - 1, 3, 2, '#fff9db');
      }
    });
  }

  function createShieldCorvette() {
    return buildStack(44, 44, 17, (ctx, z, total, light, cx, cy) => {
      const armor = shadeColor('#374154', light);
      const plate = shadeColor('#758194', light);
      const brass = shadeColor('#d99f3c', light);
      const ember = shadeColor('#e64b2b', light);

      if (z >= 1 && z <= 11) {
        px(ctx, cx - 14, cy - 14, 26, 7, armor);
        px(ctx, cx - 14, cy + 7, 26, 7, armor);
        px(ctx, cx - 12, cy - 8, 22, 16, plate);
        if (z >= 6 && z <= 10) {
          px(ctx, cx + 10, cy - 13, 6, 5, brass);
          px(ctx, cx + 10, cy + 8, 6, 5, brass);
          px(ctx, cx - 16, cy - 11, 2, 4, '#5ef0ff');
          px(ctx, cx - 16, cy + 7, 2, 4, '#5ef0ff');
        }
      }
      if (z >= 10 && z <= 16) {
        px(ctx, cx - 7, cy - 6, 13, 12, armor);
        px(ctx, cx - 5, cy - 4, 9, 8, z >= 13 ? ember : brass);
        if (z >= 15) px(ctx, cx - 2, cy - 2, 5, 4, '#ffe48a');
      }
    });
  }

  function createValkyrieAce() {
    return buildStack(48, 48, 18, (ctx, z, total, light, cx, cy) => {
      const dark = shadeColor('#232936', light);
      const crimson = shadeColor('#d4342a', light);
      const gold = shadeColor('#e5b045', light);
      if (z >= 2 && z <= 12) {
        px(ctx, cx - 15, cy - 5, 30, 10, dark);
        px(ctx, cx + 13, cy - 3, 7, 6, crimson);
      }
      if (z >= 5 && z <= 10) {
        px(ctx, cx - 4, cy - 18, 9, 36, dark);
        px(ctx, cx + 1, cy - 16, 4, 32, crimson);
        px(ctx, cx - 2, cy - 19, 6, 4, gold);
        px(ctx, cx - 2, cy + 15, 6, 4, gold);
      }
      if (z >= 11 && z <= 17) {
        ellipsePx(ctx, cx + 5, cy, 6 - (z - 11) * 0.6, 4 - (z - 11) * 0.4, '#ff6536');
        if (z >= 15) px(ctx, cx + 4, cy - 1, 4, 2, '#fff4c4');
      }
      if (z >= 9 && z <= 17) {
        const s = 4 + Math.floor((z - 9) * 0.72);
        px(ctx, cx - 20, cy - s - 1, 6, 2, crimson);
        px(ctx, cx - 20, cy + s - 1, 6, 2, crimson);
      }
    });
  }

  function createWingmanDrone() {
    return buildStack(22, 22, 9, (ctx, z, total, light, cx, cy) => {
      const ceramic = shadeColor('#ece3cf', light);
      const cyan = '#69f4ff';
      if (z >= 1 && z <= 6) {
        px(ctx, cx - 6, cy - 7, 8, 14, ceramic);
        px(ctx, cx + 1, cy - 4, 6, 8, ceramic);
      }
      if (z >= 5 && z <= 8) {
        circlePx(ctx, cx, cy, 3.2 - (z - 5) * 0.4, cyan);
      }
    });
  }

  function createLeviathanBoss() {
    return buildStack(124, 100, 28, (ctx, z, total, light, cx, cy) => {
      const hullDark = shadeColor('#252f40', light);
      const hullMid = shadeColor('#4c5b73', light);
      const hullLight = shadeColor('#929ead', light);
      const ceramic = shadeColor('#d9d2c0', light);
      const brass = shadeColor('#dba33f', light);
      const crimson = shadeColor('#e0462c', light);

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
            circlePx(ctx, cx + ox, cy + oy, 13, brass);
            circlePx(ctx, cx + ox, cy + oy, 8.5, '#152236');
            if (z >= 11 && z <= 16) circlePx(ctx, cx + ox, cy + oy, 3.8, '#66f3ff');
          }
        }
        if (z >= 13) {
          px(ctx, cx - 42, cy - 17, 84, 34, hullLight);
          px(ctx, cx - 40, cy - 15, 80, 3, crimson);
          px(ctx, cx - 40, cy + 12, 80, 3, crimson);
          px(ctx, cx - 10, cy - 8, 22, 16, '#26141a');
          px(ctx, cx - 6, cy - 5, 14, 10, '#ff7738');
          if (z >= 16) px(ctx, cx - 4, cy - 3, 10, 6, '#fff4bf');
        }
      }
      if (z >= 19 && z <= 27) {
        const shrink = z - 19;
        px(ctx, cx - 36 + shrink, cy - 12 + Math.floor(shrink * 0.5), 36 - shrink * 1.5, 24 - shrink, ceramic);
        if (z >= 21 && z <= 25) {
          px(ctx, cx - 5, cy - 7, 5, 14, '#7af7ff');
        }
        if (z >= 24) {
          px(ctx, cx - 25, cy - 3, 14, 6, brass);
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. RICH FUTURE & ALPINE VEGETATION (6 Distinct Outlined Species!)
     ------------------------------------------------------------------------ */
  function createSakuraTree() {
    // 46x46, 18 slices — Lush dappled cherry-blossom crown (zero flat white cap!)
    const petals = ['#7d3b5e', '#b5567e', '#e27ea6', '#ffa9ca', '#ffd9e8'];
    return buildStack(46, 46, 18, (ctx, z, total, light, cx, cy) => {
      if (z <= 5) {
        circlePx(ctx, cx, cy, 3.0 - z * 0.15, '#4b3332');
        circlePx(ctx, cx - 1, cy - 1, 1.6, '#734f49');
      }
      if (z >= 4) {
        const t = (z - 4) / 13;
        const env = Math.sin(Math.min(1, t * 0.95 + 0.08) * Math.PI);
        const clusters = [
          [0, 0, 9.5 * env + 2.2],
          [-7.5, -3.5, 7.6 * env + 1.4],
          [7.5, -2.5, 7.2 * env + 1.4],
          [2.5, 6.2, 6.8 * env + 1.2],
          [-5.5, 5.2, 6.4 * env + 1.2],
          [0, -6.5, 6.2 * env + 1.0],
        ];
        const colIdx = Math.min(petals.length - 1, Math.floor(t * 4.2));
        for (let k = 0; k < clusters.length; k++) {
          const [ox, oy, rad] = clusters[k];
          if (rad < 1.8) continue;
          const jitterX = Math.sin(z * 1.9 + k * 2.3) * 1.3;
          const jitterY = Math.cos(z * 1.7 + k * 1.9) * 1.3;
          const ci = Math.max(0, Math.min(4, colIdx + (oy < 0 ? 0 : -1)));
          circlePx(ctx, cx + ox + jitterX, cy + oy + jitterY, rad, petals[ci]);
          if (z >= 9 && k % 2 === 0) {
            circlePx(ctx, cx + ox - rad * 0.3, cy + oy - rad * 0.3, Math.max(1.4, rad * 0.48), petals[Math.min(4, ci + 1)]);
          }
        }
        // Dappled pearl & pale-pink blossom sparkles across top crown
        if (z >= 13) {
          px(ctx, cx - 5 + (z % 3), cy - 4, 2, 2, '#fff5f9');
          px(ctx, cx + 3 - (z % 2), cy - 2, 2, 2, '#ffe3ee');
          px(ctx, cx - 1, cy + 2, 2, 2, '#ffb5d2');
        }
      }
    }, { outlineHex: '#2b1626' });
  }

  function createPineTree(variant) {
    // 36x36, 20 slices — Crisp tiered conifers (Reference #3 snow pine style!)
    const pal =
      variant === 'snow'
        ? ['#1d3945', '#2a525e', '#3e707a', '#b8dce8', '#e9f6fc']
        : variant === 'autumn'
        ? ['#59261d', '#963b22', '#d1612b', '#eb9338', '#fad066']
        : ['#15332d', '#1f4c3d', '#2f6b4c', '#488d59', '#75b568'];

    return buildStack(36, 36, 20, (ctx, z, total, light, cx, cy) => {
      if (z <= 3) {
        circlePx(ctx, cx, cy, 2.6, '#463228');
      }
      if (z >= 2) {
        const tier = (z - 2) / 17;
        const tierWave = (3 - (z % 4)) * 1.15;
        const r = Math.max(1.4, (1 - tier) * 11.8 + tierWave);
        const colIdx = Math.min(pal.length - 1, Math.floor(tier * 3.6));
        const baseCol = pal[colIdx];
        for (let b = 0; b < 6; b++) {
          const ang = (b * Math.PI * 2) / 6 + z * 0.42;
          const bx = cx + Math.cos(ang) * (r * 0.44);
          const by = cy + Math.sin(ang) * (r * 0.44);
          circlePx(ctx, bx, by, Math.max(1.2, r * 0.56), baseCol);
        }
        circlePx(ctx, cx, cy, Math.max(1.2, r * 0.62), shadeColor(baseCol, 1.1));
        if (variant === 'snow' && (z % 4 >= 2 || z >= 13)) {
          circlePx(ctx, cx - r * 0.16, cy - r * 0.18, Math.max(1.2, r * 0.56), '#dff2fa');
          circlePx(ctx, cx - r * 0.25, cy - r * 0.25, Math.max(1, r * 0.35), '#ffffff');
        }
      }
    }, { outlineHex: '#101d28' });
  }

  function createEtherFern() {
    // 38x38, 18 slices — Imaginative future bioluminescent parasol spore-tree!
    return buildStack(38, 38, 18, (ctx, z, total, light, cx, cy) => {
      const stem = shadeColor('#495c70', light);
      const teal = shadeColor('#26969e', light);
      const glow = '#6bf6ff';
      const gold = '#ffd56b';

      if (z <= 10) {
        const r = Math.max(2, 4.2 - z * 0.2);
        circlePx(ctx, cx, cy, r, stem);
        if (z % 3 === 0) circlePx(ctx, cx, cy, r + 0.8, '#53d6de');
      }
      if (z >= 9 && z <= 13) {
        const r = 13.5 - Math.abs(z - 11) * 2.2;
        circlePx(ctx, cx, cy, r, teal);
        circlePx(ctx, cx, cy, r - 2.5, z === 11 ? '#44d6db' : '#1b5868');
        if (z === 11) {
          for (let a = 0; a < 6; a++) {
            const ang = (a * Math.PI) / 3;
            circlePx(ctx, cx + Math.cos(ang) * 9, cy + Math.sin(ang) * 9, 1.6, glow);
          }
        }
      }
      if (z >= 14) {
        const r = Math.max(2.5, 9 - (z - 14) * 2.1);
        circlePx(ctx, cx, cy, r, z >= 16 ? gold : glow);
        if (z === 17) circlePx(ctx, cx, cy, 2, '#ffffff');
      }
    }, { outlineHex: '#0f1d2c' });
  }

  function createMossBoulder() {
    // 22x22, 6 slices — Low rounded moss-topped river stone (Reference #1 & #2!)
    return buildStack(22, 22, 6, (ctx, z, total, light, cx, cy) => {
      const rock = shadeColor('#737e8d', light);
      const rockLit = shadeColor('#b7c2cd', light);
      const moss = shadeColor('#68b056', light);
      const t = z / 5;
      const r = Math.max(2.6, Math.cos(t * Math.PI * 0.44) * 7.6);
      ellipsePx(ctx, cx, cy, r, r * 0.82, z >= 3 ? rockLit : rock);
      if (z >= 3) {
        circlePx(ctx, cx - 1.5, cy - 1, r * 0.58, moss);
        if (z >= 4) px(ctx, cx - 2, cy - 2, 3, 2, '#c8ea72');
      }
    });
  }

  function createCrystalCluster() {
    // 24x24, 14 slices — Glowing future energy crystal formation
    return buildStack(24, 24, 14, (ctx, z, total, light, cx, cy) => {
      const base = '#1c6d87';
      const mid = '#47dce8';
      const tip = '#d4ffff';
      if (z <= 9) {
        circlePx(ctx, cx - 4, cy + 2, Math.max(1.2, 4 - z * 0.35), z > 6 ? tip : mid);
        circlePx(ctx, cx + 4, cy + 1, Math.max(1.2, 3.6 - z * 0.32), z > 6 ? tip : base);
      }
      const mainR = Math.max(1.2, 5.2 - z * 0.32);
      circlePx(ctx, cx, cy - 1, mainR, z > 10 ? tip : z > 4 ? mid : base);
    });
  }

  /* ------------------------------------------------------------------------
     5. FUTURISTIC SCI-FI ARCHITECTURE (Diverse Textured Megastructures!)
     ------------------------------------------------------------------------ */
  function createBioDome() {
    // 64x64, 20 slices — Translucent cyan geodesic hydroponic conservatory with lush greenery inside!
    return buildStack(64, 64, 20, (ctx, z, total, light, cx, cy) => {
      const ceramic = shadeColor('#d9d5c8', light);
      const slate = shadeColor('#394659', light);
      const brass = shadeColor('#d9a341', light);

      if (z <= 4) {
        // Armored octagonal concrete/titanium foundation ring
        circlePx(ctx, cx, cy, 26, slate);
        circlePx(ctx, cx, cy, 23, ceramic);
        // Side airlock entry portals
        px(ctx, cx - 28, cy - 5, 6, 10, ceramic);
        px(ctx, cx + 22, cy - 5, 6, 10, ceramic);
        if (z === 3) {
          px(ctx, cx - 27, cy - 3, 4, 6, '#5cf2ff');
          px(ctx, cx + 23, cy - 3, 4, 6, '#5cf2ff');
        }
      } else {
        // Geodesic dome curvature!
        const t = (z - 4) / 15;
        const r = Math.max(2, Math.cos(t * Math.PI * 0.48) * 22.5);
        // Visible lush emerald forest inside lower dome
        if (z <= 11) {
          circlePx(ctx, cx, cy, r - 2, '#2d7d52');
          circlePx(ctx, cx - 4, cy - 3, r * 0.45, '#59bf68');
          circlePx(ctx, cx + 5, cy + 3, r * 0.4, '#ff9ec2'); // miniature sakura inside dome!
        }
        // Glass shell with geodesic titanium ribs
        const glassCol = z >= 15 ? '#c2fbff' : z >= 10 ? '#68dce8' : '#3ea4bd';
        // Hollow glass rim + ribs
        ctx.fillStyle = glassCol;
        for (let a = 0; a < 48; a++) {
          const ang = (a * Math.PI * 2) / 48;
          ctx.fillRect(Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r), 2, 2);
        }
        if (z >= 12) {
          circlePx(ctx, cx, cy, r, glassCol);
          // Specular sunlit glass highlight
          circlePx(ctx, cx - r * 0.3, cy - r * 0.3, r * 0.42, '#e8ffff');
        }
        // Geodesic cross-ribs
        if (z % 4 === 0) {
          for (let a = 0; a < 8; a++) {
            const ang = (a * Math.PI) / 4;
            px(ctx, cx + Math.cos(ang) * (r - 1), cy + Math.sin(ang) * (r - 1), 2, 2, ceramic);
          }
        }
        if (z === 19) circlePx(ctx, cx, cy, 4, brass);
      }
    });
  }

  function createWeatherSpire() {
    // 48x48, 28 slices — Futuristic white-ceramic & vermilion Atmospheric Harvester Spire!
    return buildStack(48, 48, 28, (ctx, z, total, light, cx, cy) => {
      const ceramic = shadeColor('#e2ddd0', light);
      const slate = shadeColor('#364154', light);
      const vermilion = shadeColor('#f05529', light);
      const cyan = '#69f5ff';
      const brass = shadeColor('#dfa540', light);

      if (z <= 5) {
        // Heavy tripod buttress base
        circlePx(ctx, cx, cy, 17 - z * 0.5, slate);
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          px(ctx, cx + Math.cos(a) * 12 - 3, cy + Math.sin(a) * 12 - 3, 6, 6, ceramic);
        }
      } else if (z <= 17) {
        const r = Math.max(5, 13 - (z - 5) * 0.45);
        circlePx(ctx, cx, cy, r, z % 4 === 0 ? slate : ceramic);
        if (z === 10 || z === 11) circlePx(ctx, cx, cy, r + 1.5, vermilion);
        // Glowing ion core slats
        if (z >= 12 && z <= 16) {
          px(ctx, cx - r, cy - 2, r * 2, 4, cyan);
          px(ctx, cx - 2, cy - r, 4, r * 2, cyan);
        }
      } else if (z <= 23) {
        // Flared collector halo dish
        const r = 14 - Math.abs(z - 20) * 2.5;
        circlePx(ctx, cx, cy, r, z === 20 ? brass : ceramic);
        circlePx(ctx, cx, cy, Math.max(3, r - 4), '#1a2a40');
        circlePx(ctx, cx, cy, 3.5, cyan);
      } else {
        // Crown antenna spire
        const r = Math.max(1.5, 4.5 - (z - 23) * 0.7);
        circlePx(ctx, cx, cy, r, z >= 26 ? '#fff6cc' : vermilion);
      }
    });
  }

  function createSolarArray() {
    // 36x36, 15 slices — Tilted golden-blue solar sail collector tower
    return buildStack(36, 36, 15, (ctx, z, total, light, cx, cy) => {
      const slate = shadeColor('#354154', light);
      const ceramic = shadeColor('#ded8c8', light);
      const panel = shadeColor('#1f5e8a', light);
      const gold = shadeColor('#ebba4e', light);

      if (z <= 7) {
        circlePx(ctx, cx, cy, Math.max(3, 6.5 - z * 0.4), z < 3 ? slate : ceramic);
      }
      if (z >= 7) {
        const shift = (z - 7) * 1.1;
        px(ctx, cx - 12, cy - 9 + shift * 0.3, 24, 14, ceramic);
        px(ctx, cx - 10, cy - 7 + shift * 0.3, 20, 10, z >= 12 ? '#3ea2d4' : panel);
        // Gold photovoltaic cell grid
        if (z === 13 || z === 14) {
          px(ctx, cx - 10, cy - 2 + shift * 0.3, 20, 1, gold);
          px(ctx, cx - 3, cy - 7 + shift * 0.3, 1, 10, gold);
          px(ctx, cx + 4, cy - 7 + shift * 0.3, 1, 10, gold);
        }
      }
    });
  }

  function createControlTower() {
    return buildStack(42, 42, 20, (ctx, z, total, light, cx, cy) => {
      const ceramic = shadeColor('#ded9ca', light);
      const dark = shadeColor('#313c4e', light);
      const brass = shadeColor('#dfa541', light);
      const trim = shadeColor('#f05529', light);

      if (z <= 10) {
        const r = 12 - z * 0.35;
        px(ctx, cx - r, cy - r, r * 2, r * 2, ceramic);
        px(ctx, cx - r + 2, cy - r + 2, r * 2 - 4, r * 2 - 4, dark);
        if (z === 5 || z === 6) px(ctx, cx - r, cy - 2, r * 2, 4, trim);
      } else if (z <= 16) {
        px(ctx, cx - 13, cy - 13, 26, 26, dark);
        if (z >= 12 && z <= 15) {
          px(ctx, cx - 12, cy - 12, 24, 24, '#6cf4ff');
          px(ctx, cx - 9, cy - 9, 18, 18, dark);
        }
      } else {
        const s = 13 - (z - 16) * 2;
        px(ctx, cx - s, cy - s, s * 2, s * 2, ceramic);
        if (z === 19) circlePx(ctx, cx, cy, 4, brass);
      }
    });
  }

  function createHangar() {
    return buildStack(60, 44, 14, (ctx, z, total, light, cx, cy) => {
      const wall = shadeColor('#556173', light);
      const roof = shadeColor('#dcd6c6', light);
      const stripe = shadeColor('#ef542b', light);
      const archH = Math.max(5, Math.round(17 * Math.cos((z / 14) * Math.PI * 0.45)));
      px(ctx, cx - 26, cy - archH, 52, archH * 2, z >= 5 ? roof : wall);
      for (let x = -22; x <= 22; x += 11) {
        px(ctx, cx + x, cy - archH, 2, archH * 2, shadeColor('#364152', light));
      }
      if (z === 11 || z === 12) px(ctx, cx - 18, cy - 3, 36, 6, stripe);
      if (z === 13) px(ctx, cx - 8, cy - 2, 16, 4, '#69f2ff');
    });
  }

  function createMonolithPillar() {
    return buildStack(34, 34, 26, (ctx, z, total, light, cx, cy) => {
      const basalt = shadeColor('#434c5e', light);
      const ceramic = shadeColor('#c8c4b8', light);
      const brass = shadeColor('#dfa540', light);
      const t = z / 25;
      const rad = Math.max(4, Math.round(12 - t * 5));
      px(ctx, cx - rad, cy - rad, rad * 2, rad * 2, basalt);
      px(ctx, cx - rad, cy - rad, rad * 2, 2, ceramic);
      if (z === 7 || z === 15 || z === 21) {
        px(ctx, cx - rad - 1, cy - rad - 1, rad * 2 + 2, rad * 2 + 2, brass);
      }
      if (z >= 17 && z <= 20) {
        px(ctx, cx - 2, cy - rad, 4, rad * 2, '#69f4ff');
        px(ctx, cx - rad, cy - 2, rad * 2, 4, '#69f4ff');
      }
      if (z >= 24) px(ctx, cx - 3, cy - 3, 6, 6, '#fff0a8');
    });
  }

  function createBrassRingGate() {
    return buildStack(124, 38, 28, (ctx, z, total, light, cx, cy) => {
      const stone = shadeColor('#475163', light);
      const ceramic = shadeColor('#d9d5c7', light);
      const brass = shadeColor('#dfa53e', light);
      const copper = shadeColor('#4bb3a8', light);

      px(ctx, cx - 56, cy - 13, 22, 26, stone);
      px(ctx, cx + 34, cy - 13, 22, 26, stone);
      px(ctx, cx - 54, cy - 11, 18, 22, z % 6 === 0 ? brass : ceramic);
      px(ctx, cx + 36, cy - 11, 18, 22, z % 6 === 0 ? brass : ceramic);

      if (z >= 10 && z <= 19) {
        px(ctx, cx - 49, cy - 14, 8, 28, copper);
        px(ctx, cx + 41, cy - 14, 8, 28, copper);
      }
      if (z >= 20) {
        const spanW = 108 - (z - 20) * 3;
        const thick = 16 - (z - 20);
        px(ctx, cx - spanW / 2, cy - thick / 2, spanW, thick, z >= 25 ? brass : ceramic);
        if (z === 23 || z === 24) {
          px(ctx, cx - 40, cy - 3, 80, 6, copper);
          px(ctx, cx - 14, cy - 5, 28, 10, '#72f8ff');
        }
        if (z === 27) px(ctx, cx - 18, cy - 4, 36, 8, '#ffefaa');
      }
    });
  }

  function createWindTurbineMast() {
    return buildStack(28, 28, 24, (ctx, z, total, light, cx, cy) => {
      const white = shadeColor('#e5dfd0', light);
      const band = shadeColor('#ef542b', light);
      const brass = shadeColor('#dfa540', light);
      const r = Math.max(2.5, 7 - (z / 24) * 4);
      circlePx(ctx, cx, cy, r, z >= 14 && z <= 16 ? band : white);
      if (z >= 21) {
        px(ctx, cx - 6, cy - 3, 12, 6, white);
        px(ctx, cx + 4, cy - 2, 4, 4, brass);
      }
    });
  }

  function createFuelSilo() {
    return buildStack(26, 26, 12, (ctx, z, total, light, cx, cy) => {
      const tank = shadeColor('#e3582d', light);
      const ivory = shadeColor('#eee6d4', light);
      const cap = shadeColor('#3b4659', light);
      circlePx(ctx, cx, cy, 8.5, z >= 4 && z <= 6 ? ivory : tank);
      if (z >= 10) {
        circlePx(ctx, cx, cy, 6.5, cap);
        circlePx(ctx, cx, cy, 2.5, '#ffcf4d');
      }
    });
  }

  function createTurretBase() {
    return buildStack(34, 34, 11, (ctx, z, total, light, cx, cy) => {
      const stone = shadeColor('#596373', light);
      const iron = shadeColor('#313a4a', light);
      const brass = shadeColor('#d99d3b', light);
      const r = 13 - z * 0.3;
      px(ctx, cx - r, cy - r, r * 2, r * 2, stone);
      if (z >= 8) {
        circlePx(ctx, cx, cy, 9.5, iron);
        circlePx(ctx, cx, cy, 7.5, brass);
      }
    });
  }

  function createTurretHead() {
    return buildStack(36, 28, 10, (ctx, z, total, light, cx, cy) => {
      const iron = shadeColor('#394457', light);
      const red = shadeColor('#e3482b', light);
      const barrel = shadeColor('#a3b0c2', light);
      if (z >= 1 && z <= 8) {
        px(ctx, cx - 8, cy - 7, 16, 14, iron);
        if (z >= 4 && z <= 6) {
          px(ctx, cx + 6, cy - 4, 12, 2, barrel);
          px(ctx, cx + 6, cy + 2, 12, 2, barrel);
          px(ctx, cx - 6, cy - 5, 8, 10, red);
        }
      }
      if (z === 9) px(ctx, cx - 4, cy - 3, 6, 6, '#e8b348');
    });
  }

  /* ------------------------------------------------------------------------
     STACK RENDERER (Pure 2D Canvas — Zero-Zebra-Stripe Outer 1px Silhouette!)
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

    // Fits comfortably inside 160x180 scratch buffer -> apply clean outer 1px outline!
    const totalH = arr.length * sliceStep;
    const useComp = stack.outline && !flash && stack.w * scale < 138 && (stack.h * scale + totalH) < 164;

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

      // Build crisp 1px outer silhouette tint once
      _sil.ctx.globalCompositeOperation = 'source-over';
      _sil.ctx.clearRect(0, 0, cw, ch);
      _sil.ctx.drawImage(_comp.c, 0, 0);
      _sil.ctx.globalCompositeOperation = 'source-in';
      _sil.ctx.fillStyle = stack.outlineHex || '#141d2e';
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

    // Fallback direct draw (e.g. hit-flash or oversized structures)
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
    const alpha = opts.alpha !== undefined ? opts.alpha : 0.34;
    const sunX = 0.62;
    const sunY = 0.46;
    const ox = alt * sunX + (opts.extraX || 0);
    const oy = alt * sunY + (opts.extraY || 0);
    const shrink = 1 - Math.min(0.28, alt * 0.004);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(sx + ox), Math.round(sy + oy));
    if (angle !== 0) ctx.rotate(angle);
    ctx.scale(scale * shrink, scale * shrink);
    ctx.drawImage(stack.shadow, -stack.w * 0.5, -stack.h * 0.5);
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     SPECIALIZED FUTURISTIC TWIN-DUCTED TILTROTOR RENDERER (GALEFALCON-X)
     Renders 24-slice sculpted fuselage + left/right 12-slice armored ducted
     nacelles + cyan downward/vectored ion thrusters + counter-rotating rotors!
     ------------------------------------------------------------------------ */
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
      wingSpan = 22,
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
      const fwdShift = tilt * 4.2;
      const lx = cos * (1 + fwdShift) + perpX * (side * wingSpan);
      const ly = sin * (1 + fwdShift) + perpY * (side * wingSpan);
      return { x: sx + lx * scale, y: sy + ly * scale };
    };

    const leftTip = tipOffset(-1);
    const rightTip = tipOffset(1);

    // 1. Rear vector plasma exhaust behind fuselage
    if (rpm > 0.35) {
      const flameLen = (6 + tilt * 12 + (dashing ? 14 : 0)) * (0.85 + Math.random() * 0.3);
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(sy - alt - 10 * scale));
      ctx.rotate(angle);
      ctx.fillStyle = dashing ? '#70f8ff' : '#4ee2ff';
      ctx.fillRect(-20 - flameLen, -3, flameLen, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-20 - flameLen * 0.55, -1, flameLen * 0.55, 2);
      ctx.restore();
    }

    // 2. Glowing downward cyan ion-plasma jets under BOTH wingtip ducted fans!
    const drawIonJet = (tip, side) => {
      if (rpm < 0.35) return;
      const bankLift = side * roll * 2.4 * scale;
      const jx = tip.x - cos * (tilt * 7 * scale);
      const jy = tip.y - sin * (tilt * 7 * scale) - alt - 4 * scale - bankLift;
      const jetH = (7 + (1 - tilt) * 7 + (hoverVortex ? 4 : 0)) * (0.85 + Math.random() * 0.3);

      ctx.save();
      ctx.translate(Math.round(jx), Math.round(jy));
      if (tilt > 0.45) {
        ctx.rotate(angle);
        ctx.fillStyle = 'rgba(72, 232, 255, 0.72)';
        ctx.fillRect(-jetH - 4, -3, jetH, 6);
        ctx.fillStyle = '#e8ffff';
        ctx.fillRect(-jetH * 0.6 - 4, -1, jetH * 0.6, 2);
      } else {
        ctx.fillStyle = 'rgba(66, 234, 255, 0.72)';
        ctx.fillRect(-4, 0, 8, Math.round(jetH));
        ctx.fillStyle = '#e8ffff';
        ctx.fillRect(-2, 0, 4, Math.round(jetH * 0.65));
      }
      ctx.restore();
    };
    drawIonJet(leftTip, -1);
    drawIonJet(rightTip, 1);

    // 3. Main 24-slice sculpted fuselage stack
    drawStack(ctx, bodyStack, sx, sy, {
      angle,
      alt,
      roll,
      pitch,
      scale,
      sliceStep: 1.15,
      flash,
    });

    // 4. Left & Right Armored Ducted-Fan Tilt Nacelles + Counter-Rotating Blades!
    const drawRotorSide = (tip, side) => {
      const bankLift = side * roll * 2.4 * scale;
      const nacAlt = alt + 7.5 * scale + bankLift;

      drawStack(ctx, nacelleStack, tip.x, tip.y, {
        angle,
        alt: nacAlt,
        scale,
        sliceStep: 1.05,
        flash,
      });

      const hubX = tip.x + cos * (tilt * 5.8 * scale);
      const hubY = tip.y + sin * (tilt * 5.8 * scale) - nacAlt - 12.2 * scale;
      const spin = rotorAngle * (side < 0 ? -1 : 1);
      const rad = rotorRadius * scale;
      const squashX = 1 - tilt * 0.6;

      ctx.save();
      ctx.translate(Math.round(hubX), Math.round(hubY));
      ctx.rotate(angle);
      ctx.scale(squashX, 1);

      if (rpm > 0.35) {
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = hoverVortex
          ? 'rgba(110, 245, 255, 0.16)'
          : 'rgba(240, 236, 224, 0.11)';
        ctx.fill();

        ctx.lineWidth = 1.5;
        ctx.strokeStyle = hoverVortex
          ? 'rgba(128, 250, 255, 0.72)'
          : 'rgba(255, 244, 212, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, rad - 0.5, spin, spin + 1.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, rad - 0.5, spin + Math.PI, spin + Math.PI + 1.45);
        ctx.stroke();
      }

      // 3 bold high-contrast blades with vermilion & gold tips (like Reference #2!)
      for (let b = 0; b < 3; b++) {
        const ba = spin + (b * Math.PI * 2) / 3;
        ctx.save();
        ctx.rotate(ba);
        ctx.fillStyle = '#18202e';
        ctx.fillRect(0, -2, rad - 1, 4);
        ctx.fillStyle = '#38465e';
        ctx.fillRect(1, -1, rad - 4, 2);
        ctx.fillStyle = '#ff6829';
        ctx.fillRect(rad - 5, -1, 3, 2);
        ctx.fillStyle = '#ffd954';
        ctx.fillRect(rad - 2, -1, 2, 2);
        ctx.restore();
      }

      // Crisp metallic rotor hub cap
      ctx.fillStyle = '#18202e';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.fillStyle = '#f5f0e2';
      ctx.fillRect(-2, -2, 4, 4);
      ctx.fillStyle = '#58f0ff';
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
      sakuraTree: createSakuraTree(),
      pineGreen: createPineTree('green'),
      pineSnow: createPineTree('snow'),
      pineAutumn: createPineTree('autumn'),
      etherFern: createEtherFern(),
      mossBoulder: createMossBoulder(),
      crystalCluster: createCrystalCluster(),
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
      drawStack,
      drawStackShadow,
      drawTiltrotorCraft,
    };
  }

  global.createSpriteLibrary = createSpriteLibrary;
})(window);
