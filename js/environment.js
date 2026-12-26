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

      this.rain = this._createRain(160);
      this.stalks = this._createRiceStalks();
      this.waterParticles = [];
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
      this._drawSluiceChannels(ctx, state, time);
      this._drawRiceStalks(ctx, state, time);
      this._drawRopeLink(ctx, state);
      this._drawGates(ctx, state, pointer);
      this._drawCapstan(ctx, state, pointer);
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
        ctx.fillStyle = "rgba(220, 240, 232, 0.65)";
        ctx.font = "600 12px 'Segoe UI', sans-serif";
        ctx.fillText(`TERRACE ${idx + 1} · ${Math.round(level * 100)}%`, t.x + 18, t.y + 82);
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

      // Label
      ctx.fillStyle = "#e6f2ee";
      ctx.font = "600 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("CAPSTAN", x, y + 92);
      ctx.textAlign = "left";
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
