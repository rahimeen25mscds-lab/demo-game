(function (global) {
  "use strict";

  class PaddySluiceEnvironment {
    constructor(width, height) {
      this.width = width;
      this.height = height;

      this.capstan = {
        x: 205,
        y: 350,
        radius: 62,
      };

      this.gates = [
        {
          id: 0,
          label: "Gate 1",
          x: 470,
          y: 256,
          width: 34,
          height: 82,
          terraceIndex: 0,
        },
        {
          id: 1,
          label: "Gate 2",
          x: 735,
          y: 334,
          width: 34,
          height: 82,
          terraceIndex: 1,
        },
        {
          id: 2,
          label: "Gate 3",
          x: 1005,
          y: 414,
          width: 34,
          height: 82,
          terraceIndex: 2,
        },
      ];

      this.bounds = {
        left: 28,
        right: width - 28,
        top: 196,
        bottom: height - 24,
      };

      this.rain = this._createRain(160);
      this.stalks = this._createRiceStalks();
      this.foliage = this._createDecorativeVegetation();
      this.steppingStones = this._createSteppingStones();
      this.mirrorPanels = [
        { x: 560, y: 268, label: "M1" },
        { x: 842, y: 342, label: "M2" },
        { x: 1118, y: 422, label: "M3" },
      ];
      this.waterParticles = [];
    }

    _createDecorativeVegetation() {
      return {
        bambooClusters: [
          { x: 56, y: 242, count: 4, h: 92 },
          { x: 112, y: 240, count: 3, h: 74 },
          { x: 1218, y: 498, count: 4, h: 98 },
          { x: 1170, y: 502, count: 3, h: 70 },
        ],
        shrubs: [
          { x: 42, y: 382, r: 22, hue: "#2c5438" },
          { x: 78, y: 416, r: 28, hue: "#284b33" },
          { x: 380, y: 388, r: 20, hue: "#325c3c" },
          { x: 432, y: 472, r: 24, hue: "#2a4f34" },
          { x: 486, y: 650, r: 26, hue: "#284a32" },
          { x: 716, y: 660, r: 22, hue: "#30583a" },
          { x: 984, y: 668, r: 24, hue: "#2b5035" },
          { x: 1236, y: 642, r: 26, hue: "#25452e" },
        ],
        rocks: [
          { x: 325, y: 498, rx: 18, ry: 10 },
          { x: 446, y: 356, rx: 14, ry: 8 },
          { x: 716, y: 434, rx: 15, ry: 9 },
          { x: 986, y: 514, rx: 16, ry: 9 },
          { x: 180, y: 616, rx: 22, ry: 12 },
          { x: 386, y: 640, rx: 18, ry: 10 },
        ],
      };
    }

    _createSteppingStones() {
      const stones = [];
      // Path from capstan deck toward Gate 1
      for (let i = 0; i < 6; i++) {
        stones.push({
          x: 274 + i * 32,
          y: 418 - i * 11,
          rx: 11 + (i % 2) * 3,
          ry: 5.5,
          rot: (i % 2 === 0 ? -1 : 1) * 0.14,
        });
      }
      // Stepping stones descending beside terraces
      for (let i = 0; i < 5; i++) {
        stones.push({
          x: 494 + i * 48,
          y: 454 + i * 14,
          rx: 12,
          ry: 5.5,
          rot: 0.08,
        });
      }
      for (let i = 0; i < 5; i++) {
        stones.push({
          x: 766 + i * 48,
          y: 534 + i * 14,
          rx: 12,
          ry: 5.5,
          rot: -0.06,
        });
      }
      return stones;
    }

    _createRain(count) {
      const drops = [];
      for (let i = 0; i < count; i++) {
        drops.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          len: 12 + Math.random() * 18,
          speed: 480 + Math.random() * 260,
          alpha: 0.14 + Math.random() * 0.24,
        });
      }
      return drops;
    }

    _createRiceStalks() {
      const stalks = [];
      const beds = [
        { xStart: 500, xEnd: 715, yBase: 368, count: 24 },
        { xStart: 768, xEnd: 982, yBase: 448, count: 24 },
        { xStart: 1038, xEnd: 1245, yBase: 528, count: 22 },
      ];
      beds.forEach((bed, terraceIndex) => {
        for (let i = 0; i < bed.count; i++) {
          const t = i / (bed.count - 1);
          stalks.push({
            terraceIndex,
            x: bed.xStart + t * (bed.xEnd - bed.xStart) + (Math.random() - 0.5) * 8,
            y: bed.yBase + (Math.random() - 0.5) * 14,
            height: 22 + Math.random() * 16,
            phase: Math.random() * Math.PI * 2,
          });
        }
      });
      return stalks;
    }

    update(dt, state) {
      const wind = 95 + state.rainIntensity * 90;
      const activeCount = Math.floor(this.rain.length * (0.25 + state.rainIntensity * 0.75));

      for (let i = 0; i < activeCount; i++) {
        const drop = this.rain[i];
        drop.x -= wind * dt;
        drop.y += drop.speed * (0.7 + state.rainIntensity * 0.6) * dt;
        if (drop.y > this.height + 20 || drop.x < -30) {
          drop.x = Math.random() * (this.width + 180);
          drop.y = -20 - Math.random() * 80;
        }
      }

      // Emit flowing water droplets through open sluice gates
      this.gates.forEach((gate, i) => {
        const opening = state.gateOpenings[i];
        if (opening > 0.05 && state.reservoir > 0.02) {
          const chance = opening * state.reservoir * 0.85;
          if (Math.random() < chance) {
            this.waterParticles.push({
              x: gate.x + gate.width,
              y: gate.y + gate.height - 6 - Math.random() * (opening * 34),
              vx: 95 + Math.random() * 110 * opening,
              vy: 25 + Math.random() * 45,
              life: 0,
              maxLife: 0.7 + Math.random() * 0.5,
              size: 2.5 + Math.random() * 2.5,
            });
          }
        }
      });

      for (let i = this.waterParticles.length - 1; i >= 0; i--) {
        const p = this.waterParticles[i];
        p.life += dt;
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life >= p.maxLife) {
          this.waterParticles.splice(i, 1);
        }
      }
    }

    render(ctx, state, time, pointer) {
      this._drawSky(ctx, time, state.rainIntensity);
      this._drawDistantHills(ctx);
      this._drawReservoir(ctx, state, time);
      this._drawTerraces(ctx, state, time);
      this._drawMuddyPathways(ctx);
      this._drawSluiceChannels(ctx, state, time);
      this._drawRiceStalks(ctx, state, time);
      this._drawVegetationAndRocks(ctx, state, time);
      this._drawRopeLink(ctx, state);
      this._drawGates(ctx, state, pointer);
      this._drawCapstan(ctx, state, pointer);
      if (state.level >= 3) {
        this._drawSecondaryCapstan(ctx, state);
        this._drawMirrorPanels(ctx, state, time);
      }
      this._drawPlayableBoundaries(ctx);
      this._drawWaterParticles(ctx);
      this._drawRain(ctx, state.rainIntensity);
    }

    _drawSky(ctx, time, rainIntensity) {
      const grad = ctx.createLinearGradient(0, 0, 0, 420);
      grad.addColorStop(0, "#1c2d31");
      grad.addColorStop(0.55, "#2b4548");
      grad.addColorStop(1, "#3f605d");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Soft monsoon clouds
      ctx.save();
      ctx.fillStyle = `rgba(195, 222, 218, ${0.05 + rainIntensity * 0.04})`;
      for (let i = 0; i < 4; i++) {
        const drift = ((time * (8 + i * 3) + i * 340) % (this.width + 420)) - 210;
        ctx.beginPath();
        ctx.ellipse(drift, 86 + i * 28, 190 + i * 24, 38 + (i % 2) * 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawDistantHills(ctx) {
      ctx.fillStyle = "#263f3d";
      ctx.beginPath();
      ctx.moveTo(0, 320);
      ctx.quadraticCurveTo(220, 175, 480, 260);
      ctx.quadraticCurveTo(790, 150, 1080, 240);
      ctx.quadraticCurveTo(1200, 200, this.width, 260);
      ctx.lineTo(this.width, this.height);
      ctx.lineTo(0, this.height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#213634";
      ctx.beginPath();
      ctx.moveTo(0, 360);
      ctx.quadraticCurveTo(280, 250, 560, 315);
      ctx.quadraticCurveTo(860, 230, 1140, 310);
      ctx.lineTo(this.width, 320);
      ctx.lineTo(this.width, this.height);
      ctx.lineTo(0, this.height);
      ctx.closePath();
      ctx.fill();
    }

    _drawReservoir(ctx, state, time) {
      // Stone embankment wall
      ctx.fillStyle = "#48524e";
      ctx.beginPath();
      ctx.moveTo(0, 240);
      ctx.lineTo(445, 240);
      ctx.lineTo(485, 360);
      ctx.lineTo(0, 360);
      ctx.closePath();
      ctx.fill();

      // Water surface inside reservoir
      const waterTop = 252 + (1 - state.reservoir) * 76;
      const waterGrad = ctx.createLinearGradient(0, waterTop, 0, 355);
      waterGrad.addColorStop(0, "rgba(92, 190, 178, 0.88)");
      waterGrad.addColorStop(1, "rgba(38, 104, 108, 0.96)");
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.moveTo(0, waterTop);
      for (let x = 0; x <= 450; x += 30) {
        const wave = Math.sin(time * 2.8 + x * 0.04) * (2.5 + state.rainIntensity * 2.5);
        ctx.lineTo(x, waterTop + wave);
      }
      ctx.lineTo(470, 355);
      ctx.lineTo(0, 355);
      ctx.closePath();
      ctx.fill();

      // Subtle rim highlight
      ctx.strokeStyle = "rgba(210, 246, 238, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= 450; x += 30) {
        const wave = Math.sin(time * 2.8 + x * 0.04) * (2.5 + state.rainIntensity * 2.5);
        if (x === 0) ctx.moveTo(x, waterTop + wave);
        else ctx.lineTo(x, waterTop + wave);
      }
      ctx.stroke();

      // Retaining slope beneath reservoir
      ctx.fillStyle = "#36463b";
      ctx.beginPath();
      ctx.moveTo(0, 352);
      ctx.lineTo(485, 352);
      ctx.lineTo(520, this.height);
      ctx.lineTo(0, this.height);
      ctx.closePath();
      ctx.fill();
    }

    _drawTerraces(ctx, state, time) {
      const terraces = [
        { x: 465, y: 344, w: 280, h: 376, fill: "#334d39", waterY: 368 },
        { x: 735, y: 424, w: 280, h: 296, fill: "#2e4635", waterY: 448 },
        { x: 1005, y: 504, w: 275, h: 216, fill: "#293f30", waterY: 528 },
      ];

      terraces.forEach((t, idx) => {
        // Soil terrace body
        ctx.fillStyle = t.fill;
        ctx.fillRect(t.x, t.y, t.w, t.h);

        // Paddy water pool
        const level = state.terraceLevels[idx];
        const poolHeight = 20 + level * 22;
        const poolTop = t.waterY + (1 - level) * 10;
        const shimmer = Math.sin(time * 2.2 + idx) * 1.6;

        const wGrad = ctx.createLinearGradient(0, poolTop, 0, poolTop + poolHeight);
        wGrad.addColorStop(0, "rgba(104, 198, 178, 0.58)");
        wGrad.addColorStop(1, "rgba(44, 110, 98, 0.72)");
        ctx.fillStyle = wGrad;
        ctx.fillRect(t.x + 10, poolTop + shimmer, t.w - 20, poolHeight);

        // Bund / stone lip
        ctx.fillStyle = "#56635b";
        ctx.fillRect(t.x - 4, t.y - 6, t.w + 8, 12);
        ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
        ctx.fillRect(t.x - 4, t.y - 6, t.w + 8, 3);

        // Terrace label
        const isOverflow = level > 0.85;
        ctx.fillStyle = isOverflow ? "#ff9f8e" : "rgba(220, 240, 232, 0.65)";
        ctx.font = "600 12px 'Segoe UI', sans-serif";
        ctx.fillText(
          isOverflow
            ? `TERRACE ${idx + 1} · OVERFLOW!`
            : `TERRACE ${idx + 1} · ${Math.round(level * 100)}%`,
          t.x + 18,
          t.y + 82
        );

        // Animated overflow warning zone
        if (isOverflow) {
          const pulse = 0.14 + Math.sin(time * 6 + idx) * 0.08;
          ctx.fillStyle = `rgba(224, 108, 88, ${pulse})`;
          ctx.fillRect(t.x, t.y, t.w, 64);
        }
      });
    }

    _drawSluiceChannels(ctx, state, time) {
      // Stone channel connecting reservoir across the three gates
      ctx.strokeStyle = "#4d5954";
      ctx.lineWidth = 28;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(420, 326);
      ctx.lineTo(486, 326);
      ctx.lineTo(752, 404);
      ctx.lineTo(1022, 484);
      ctx.stroke();

      // Animated water stream inside channel
      const avgFlow =
        (state.gateOpenings[0] + state.gateOpenings[1] + state.gateOpenings[2]) / 3;
      ctx.strokeStyle = `rgba(102, 212, 198, ${0.28 + avgFlow * 0.55})`;
      ctx.lineWidth = 10 + avgFlow * 6;
      ctx.setLineDash([18, 14]);
      ctx.lineDashOffset = -time * (50 + avgFlow * 160);
      ctx.beginPath();
      ctx.moveTo(420, 326);
      ctx.lineTo(486, 326);
      ctx.lineTo(752, 404);
      ctx.lineTo(1022, 484);
      ctx.stroke();
      ctx.setLineDash([]);

      // Secondary split water lane (Level 3)
      if (state.level >= 3) {
        ctx.strokeStyle = "#4d5954";
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(486, 326);
        ctx.quadraticCurveTo(640, 445, 810, 488);
        ctx.lineTo(1022, 484);
        ctx.stroke();

        ctx.strokeStyle = `rgba(102, 212, 198, ${0.24 + avgFlow * 0.5})`;
        ctx.lineWidth = 8 + avgFlow * 4;
        ctx.setLineDash([14, 12]);
        ctx.lineDashOffset = -time * (40 + avgFlow * 120);
        ctx.beginPath();
        ctx.moveTo(486, 326);
        ctx.quadraticCurveTo(640, 445, 810, 488);
        ctx.lineTo(1022, 484);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Animated directional water current arrows
      const dir = state.currentDir || 1;
      const arrowPts = [
        { x: 460, y: 326, a: 0 },
        { x: 618, y: 365, a: Math.atan2(78, 266) },
        { x: 886, y: 444, a: Math.atan2(80, 270) },
      ];
      const shift = ((time * 28 * dir) % 24 + 24) % 24 - 12;
      ctx.save();
      ctx.strokeStyle = dir > 0 ? "rgba(116, 232, 206, 0.9)" : "rgba(240, 178, 118, 0.92)";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      arrowPts.forEach((p) => {
        ctx.save();
        ctx.translate(p.x + Math.cos(p.a) * shift, p.y + Math.sin(p.a) * shift);
        ctx.rotate(dir > 0 ? p.a : p.a + Math.PI);
        ctx.beginPath();
        ctx.moveTo(-8, -5);
        ctx.lineTo(4, 0);
        ctx.lineTo(-8, 5);
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();
    }

    _drawRiceStalks(ctx, state, time) {
      this.stalks.forEach((s) => {
        const level = state.terraceLevels[s.terraceIndex];
        const sway =
          Math.sin(time * (2.4 + state.rainIntensity * 1.4) + s.phase) *
          (4 + state.rainIntensity * 5);
        const green = Math.round(135 + level * 60);
        ctx.strokeStyle = `rgb(82, ${green}, 92)`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.quadraticCurveTo(
          s.x + sway * 0.5,
          s.y - s.height * 0.55,
          s.x + sway,
          s.y - s.height
        );
        ctx.stroke();
      });
    }

    _drawRopeLink(ctx, state) {
      const gate = this.gates[state.activeGate];
      const opening = state.gateOpenings[state.activeGate];
      const gateTopY = gate.y - opening * 44;

      ctx.save();
      ctx.strokeStyle = "rgba(228, 192, 128, 0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.capstan.x, this.capstan.y - this.capstan.radius + 10);
      ctx.quadraticCurveTo(
        (this.capstan.x + gate.x) * 0.5,
        Math.min(this.capstan.y, gateTopY) - 68,
        gate.x + gate.width * 0.5,
        gateTopY
      );
      ctx.stroke();
      ctx.restore();
    }

    _drawGates(ctx, state, pointer) {
      this.gates.forEach((gate, i) => {
        const isActive = i === state.activeGate;
        const opening = state.gateOpenings[i];
        const lift = opening * 44;
        const hovered =
          pointer.x >= gate.x - 10 &&
          pointer.x <= gate.x + gate.width + 10 &&
          pointer.y >= gate.y - 52 &&
          pointer.y <= gate.y + gate.height + 8;

        // Frame posts
        ctx.fillStyle = "#3e3124";
        ctx.fillRect(gate.x - 6, gate.y - 50, 8, gate.height + 52);
        ctx.fillRect(gate.x + gate.width - 2, gate.y - 50, 8, gate.height + 52);
        ctx.fillRect(gate.x - 10, gate.y - 54, gate.width + 20, 10);

        // Sliding wooden sluice gate
        ctx.fillStyle = isActive ? "#b98449" : "#7f5b35";
        ctx.fillRect(gate.x, gate.y - lift, gate.width, gate.height);

        // Iron slats
        ctx.fillStyle = "#2b3230";
        ctx.fillRect(gate.x, gate.y - lift + 18, gate.width, 4);
        ctx.fillRect(gate.x, gate.y - lift + 44, gate.width, 4);
        ctx.fillRect(gate.x, gate.y - lift + 68, gate.width, 4);

        if (isActive || hovered) {
          ctx.strokeStyle = isActive ? "#63c7a9" : "rgba(255, 255, 255, 0.45)";
          ctx.lineWidth = 2.5;
          ctx.strokeRect(gate.x - 9, gate.y - 56, gate.width + 18, gate.height + 60);
        }

        // Gate badge
        ctx.fillStyle = isActive ? "#63c7a9" : "#c7dad3";
        ctx.font = "700 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          `${i + 1} (${Math.round(opening * 100)}%)`,
          gate.x + gate.width * 0.5,
          gate.y - 64
        );
        ctx.textAlign = "left";
      });
    }

    _drawCapstan(ctx, state, pointer) {
      const { x, y, radius } = this.capstan;
      const dist = Math.hypot(pointer.x - x, pointer.y - y);
      const hovered = dist <= radius + 16;

      // Wooden deck platform
      ctx.fillStyle = "#4b3828";
      ctx.fillRect(x - 92, y + 48, 184, 18);
      ctx.fillStyle = "#34271c";
      ctx.fillRect(x - 76, y + 66, 18, 42);
      ctx.fillRect(x + 58, y + 66, 18, 42);

      // Capstan drum
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(state.capstanAngle);

      // Outer ring
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#6c4d32";
      ctx.fill();
      ctx.lineWidth = hovered ? 4 : 3;
      ctx.strokeStyle = hovered ? "#63c7a9" : "#3a2819";
      ctx.stroke();

      // Capstan handles / spokes
      ctx.strokeStyle = "#b98952";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * -radius * 1.18, Math.sin(angle) * -radius * 1.18);
        ctx.lineTo(Math.cos(angle) * radius * 1.18, Math.sin(angle) * radius * 1.18);
        ctx.stroke();
      }

      // Inner iron hub
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fillStyle = "#2d3838";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#88a69d";
      ctx.stroke();
      ctx.restore();

      // Ratchet pawl on the upper-right rim of the capstan
      const pawlX = x + radius * 0.88;
      const pawlY = y - radius * 0.56;
      const ratchetTick = state.ratchetLocked ? Math.sin(state.capstanAngle * 8) * 0.14 : -0.45;
      ctx.save();
      ctx.translate(pawlX, pawlY);
      ctx.rotate(ratchetTick);
      ctx.fillStyle = state.ratchetLocked ? "#63c7a9" : "#c77d5c";
      ctx.fillRect(-4, -14, 18, 9);
      ctx.beginPath();
      ctx.arc(0, -9, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = "#2b3230";
      ctx.fill();
      ctx.restore();

      // Ratchet status badge
      ctx.fillStyle = "rgba(15, 27, 29, 0.84)";
      ctx.beginPath();
      ctx.roundRect(x - 48, y + 78, 96, 20, 5);
      ctx.fill();
      ctx.fillStyle = state.ratchetLocked ? "#63c7a9" : "#e4b56a";
      ctx.font = "700 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        state.ratchetLocked ? "RATCHET LOCKED [F]" : "RATCHET FREE [F]",
        x,
        y + 92
      );
      ctx.textAlign = "left";

      // Chain tension bar beside the capstan
      const tension = state.chainTension || 0;
      const barX = x - radius - 26;
      const barY = y - 42;
      const barH = 84;
      ctx.fillStyle = "rgba(15, 27, 29, 0.86)";
      ctx.beginPath();
      ctx.roundRect(barX, barY, 12, barH, 4);
      ctx.fill();
      const fillH = Math.max(2, tension * (barH - 4));
      ctx.fillStyle = tension > 0.78 ? "#e06c58" : tension > 0.5 ? "#e4b56a" : "#63c7a9";
      ctx.beginPath();
      ctx.roundRect(barX + 2, barY + barH - 2 - fillH, 8, fillH, 3);
      ctx.fill();
    }

    drawAnchorChain(ctx, barge, state) {
      if (!barge) return;
      const startX = this.capstan.x + this.capstan.radius * 0.55;
      const startY = this.capstan.y + 8;
      const endX = barge.x + Math.cos(barge.angle) * 16;
      const endY = barge.y + Math.sin(barge.angle) * 16;

      const tension = state.chainTension || 0;
      const midX = (startX + endX) * 0.5;
      const sag = (1 - tension) * (state.ratchetLocked ? 14 : 26);
      const midY = (startY + endY) * 0.5 + sag;

      ctx.save();
      ctx.strokeStyle = tension > 0.78 ? "#6b2b22" : "#2a3130";
      ctx.lineWidth = 4.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(midX, midY, endX, endY);
      ctx.stroke();

      ctx.strokeStyle = tension > 0.78 ? "#f0a090" : tension > 0.5 ? "#e8c88c" : "#9ab0a9";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(midX, midY, endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawMuddyPathways(ctx) {
      // Main muddy footpath from left ridge under capstan toward the sluice gates
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Soft dark mud border
      ctx.strokeStyle = "rgba(58, 41, 27, 0.72)";
      ctx.lineWidth = 42;
      ctx.beginPath();
      ctx.moveTo(42, 462);
      ctx.quadraticCurveTo(185, 456, 270, 418);
      ctx.quadraticCurveTo(360, 382, 462, 356);
      ctx.stroke();

      // Inner wet clay path
      ctx.strokeStyle = "#6c4f37";
      ctx.lineWidth = 28;
      ctx.stroke();

      // Damp sheen highlight
      ctx.strokeStyle = "rgba(156, 128, 96, 0.24)";
      ctx.lineWidth = 8;
      ctx.stroke();

      // Secondary muddy walkways across terrace fronts
      ctx.strokeStyle = "rgba(74, 52, 34, 0.65)";
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(486, 454);
      ctx.lineTo(724, 514);
      ctx.moveTo(758, 534);
      ctx.lineTo(996, 594);
      ctx.moveTo(1028, 614);
      ctx.lineTo(1240, 650);
      ctx.stroke();

      // Stepping stones
      this.steppingStones.forEach((s) => {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = "#6c7670";
        ctx.beginPath();
        ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(210, 224, 214, 0.28)";
        ctx.beginPath();
        ctx.ellipse(-2, -1.5, s.rx * 0.55, s.ry * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();
    }

    _drawVegetationAndRocks(ctx, state, time) {
      // Bamboo clumps swaying gently in monsoon wind
      this.foliage.bambooClusters.forEach((cluster) => {
        for (let i = 0; i < cluster.count; i++) {
          const offsetX = i * 9;
          const stalkH = cluster.h - (i % 2) * 14;
          const sway =
            Math.sin(time * (1.8 + state.rainIntensity * 0.9) + cluster.x * 0.05 + i) *
            (5 + state.rainIntensity * 5);

          ctx.strokeStyle = i % 2 === 0 ? "#4d7442" : "#3d6238";
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(cluster.x + offsetX, cluster.y);
          ctx.quadraticCurveTo(
            cluster.x + offsetX + sway * 0.4,
            cluster.y - stalkH * 0.55,
            cluster.x + offsetX + sway,
            cluster.y - stalkH
          );
          ctx.stroke();

          // Bamboo leaf tufts
          ctx.fillStyle = "#4c8044";
          ctx.beginPath();
          ctx.ellipse(
            cluster.x + offsetX + sway,
            cluster.y - stalkH,
            13,
            4.5,
            -0.35 + (i % 2) * 0.2,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      });

      // Mossy rocks
      this.foliage.rocks.forEach((rock) => {
        ctx.fillStyle = "#525c57";
        ctx.beginPath();
        ctx.ellipse(rock.x, rock.y, rock.rx, rock.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(84, 134, 78, 0.55)";
        ctx.beginPath();
        ctx.ellipse(rock.x - 2, rock.y - rock.ry * 0.35, rock.rx * 0.65, rock.ry * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // Hillside shrubs / ferns
      this.foliage.shrubs.forEach((shrub) => {
        ctx.fillStyle = shrub.hue;
        ctx.beginPath();
        ctx.arc(shrub.x, shrub.y, shrub.r, 0, Math.PI * 2);
        ctx.arc(shrub.x - shrub.r * 0.55, shrub.y + 6, shrub.r * 0.72, 0, Math.PI * 2);
        ctx.arc(shrub.x + shrub.r * 0.55, shrub.y + 5, shrub.r * 0.68, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(116, 178, 108, 0.22)";
        ctx.beginPath();
        ctx.arc(shrub.x - 3, shrub.y - shrub.r * 0.3, shrub.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    _drawSecondaryCapstan(ctx, state) {
      const x = 890;
      const y = 618;
      const r = 42;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(state.capstanAngle * 0.7);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = "#5f432c";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#63c7a9";
      ctx.stroke();
      ctx.strokeStyle = "#b98952";
      ctx.lineWidth = 6;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -r * 1.15, Math.sin(a) * -r * 1.15);
        ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#e6f2ee";
      ctx.font = "600 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("AUX CAPSTAN", x, y + r + 18);
      ctx.textAlign = "left";
    }

    _drawMirrorPanels(ctx, state, time) {
      const angles = state.mirrorAngles || [0.42, -0.35, 0.28];
      const glint = 0.28 + Math.sin(time * 3.2) * 0.14;
      const flash = state.switchFlash || 0;

      // Dashed linkage wires connecting M1 -> M2 -> M3
      ctx.save();
      ctx.strokeStyle = flash > 0 ? `rgba(99, 199, 169, ${0.5 + flash * 0.5})` : "rgba(228, 181, 106, 0.42)";
      ctx.lineWidth = flash > 0 ? 3 : 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      for (let i = 0; i < this.mirrorPanels.length - 1; i++) {
        const a = this.mirrorPanels[i];
        const b = this.mirrorPanels[i + 1];
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      this.mirrorPanels.forEach((p, i) => {
        const angle = angles[i] !== undefined ? angles[i] : 0;
        const beamAngle = angle + Math.PI * 0.5;
        ctx.save();
        ctx.translate(p.x, p.y);

        // Redirected water-flow beam
        ctx.strokeStyle = `rgba(148, 238, 224, ${glint + 0.1})`;
        ctx.lineWidth = 11;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(beamAngle) * 115, Math.sin(beamAngle) * 115);
        ctx.stroke();

        // Orientation indicator arrow
        ctx.strokeStyle = "#e4b56a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(beamAngle) * 30, Math.sin(beamAngle) * 30);
        ctx.stroke();

        ctx.rotate(angle);
        ctx.fillStyle = "#4b3827";
        ctx.fillRect(-22, -5, 44, 10);
        ctx.fillStyle = "#b8ece4";
        ctx.fillRect(-19, -3, 38, 6);
        ctx.restore();

        // Panel label & degree readout
        const deg = Math.round(((angle * 180) / Math.PI) % 360);
        ctx.fillStyle = "rgba(15, 27, 29, 0.8)";
        ctx.beginPath();
        ctx.roundRect(p.x - 24, p.y - 28, 48, 16, 4);
        ctx.fill();
        ctx.fillStyle = "#e6f2ee";
        ctx.font = "700 9px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${p.label} ${deg}°`, p.x, p.y - 17);
        ctx.textAlign = "left";
      });
    }

    _drawPlayableBoundaries(ctx) {
      const b = this.bounds;
      ctx.save();

      // Subtle timber-and-stone boundary frame for the playable hillside area
      ctx.strokeStyle = "rgba(214, 198, 162, 0.38)";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.strokeRect(b.left, b.top, b.right - b.left, b.bottom - b.top);
      ctx.setLineDash([]);

      // Wooden boundary posts along bottom drainage edge
      ctx.fillStyle = "#4b3827";
      for (let x = b.left + 12; x <= b.right - 12; x += 120) {
        ctx.fillRect(x - 4, b.bottom - 18, 8, 22);
        ctx.fillStyle = "#6c523a";
        ctx.fillRect(x - 4, b.bottom - 18, 8, 4);
        ctx.fillStyle = "#4b3827";
      }

      // Corner markers
      const corners = [
        [b.left, b.top],
        [b.right, b.top],
        [b.left, b.bottom],
        [b.right, b.bottom],
      ];
      ctx.fillStyle = "rgba(228, 192, 128, 0.72)";
      corners.forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    _drawWaterParticles(ctx) {
      ctx.fillStyle = "rgba(154, 238, 224, 0.78)";
      for (let i = 0; i < this.waterParticles.length; i++) {
        const p = this.waterParticles[i];
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = Math.max(0, alpha * 0.85);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    _drawRain(ctx, rainIntensity) {
      const count = Math.floor(this.rain.length * (0.25 + rainIntensity * 0.75));
      ctx.save();
      ctx.lineWidth = 1.3;
      for (let i = 0; i < count; i++) {
        const drop = this.rain[i];
        ctx.strokeStyle = `rgba(196, 232, 226, ${drop.alpha * (0.55 + rainIntensity * 0.55)})`;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - 4 - rainIntensity * 4, drop.y + drop.len);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  global.PaddySluiceEnvironment = PaddySluiceEnvironment;
})(window);
