(function (global) {
  "use strict";

  class Barge {
    constructor(channelPoints) {
      this.points = channelPoints;
      this.minT = 0.06;
      this.maxT = 0.92;
      this.t = 0.14;
      this.speed = 0;
      this.weightTons = 2.4;
      this.arrived = false;
      this.grounded = false;
      this.x = 0;
      this.y = 0;
      this.angle = 0;
      this._syncPosition();
    }

    _sampleChannel(t) {
      const pts = this.points;
      const segLengths = [];
      let total = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        segLengths.push(len);
        total += len;
      }

      let dist = Math.max(0, Math.min(1, t)) * total;
      for (let i = 0; i < segLengths.length; i++) {
        if (dist <= segLengths[i] || i === segLengths.length - 1) {
          const localT = segLengths[i] > 0 ? dist / segLengths[i] : 0;
          const p0 = pts[i];
          const p1 = pts[i + 1];
          return {
            x: p0.x + (p1.x - p0.x) * localT,
            y: p0.y + (p1.y - p0.y) * localT,
            angle: Math.atan2(p1.y - p0.y, p1.x - p0.x),
          };
        }
        dist -= segLengths[i];
      }
      return { x: pts[0].x, y: pts[0].y, angle: 0 };
    }

    _syncPosition() {
      const pos = this._sampleChannel(this.t);
      this.x = pos.x;
      this.y = pos.y;
      this.angle = pos.angle;
    }

    reset(channelPoints, weightTons = 2.4) {
      if (channelPoints) {
        this.points = channelPoints;
      }
      this.weightTons = weightTons;
      this.t = 0.08;
      this.speed = 0;
      this.arrived = false;
      this._syncPosition();
    }

    pull(deltaT, gateOpenings, terraceLevels) {
      if (this.arrived) return;
      if (deltaT > 0 && terraceLevels) {
        const idx = Math.min(
          terraceLevels.length - 1,
          Math.floor(this.t * terraceLevels.length)
        );
        if (terraceLevels[idx] < 0.25) {
          this.grounded = true;
          return;
        }
      }
      this.grounded = false;
      let nextT = Math.max(this.minT, Math.min(this.maxT, this.t + deltaT));
      if (gateOpenings && deltaT > 0) {
        const gatesT = [0.22, 0.56, 0.86];
        for (let i = 0; i < Math.min(gatesT.length, gateOpenings.length); i++) {
          if (this.t < gatesT[i] && nextT >= gatesT[i] && gateOpenings[i] < 0.35) {
            nextT = gatesT[i] - 0.01;
            break;
          }
        }
      }
      this.t = nextT;
      if (this.t >= this.maxT - 0.005) {
        this.arrived = true;
        this.speed = 0;
      }
      this._syncPosition();
    }

    update(dt, state) {
      const avgFlow =
        (state.gateOpenings[0] + state.gateOpenings[1] + state.gateOpenings[2]) / 3;
      const drive = avgFlow * state.reservoir;
      const currentDir = state.currentDir || 1;
      const currentStrength = state.ratchetLocked ? 0.012 : 0.032;

      // Changing water current pushes the barge forward or backward along the channel
      const targetSpeed = this.arrived ? 0 : drive * 0.04 + currentDir * currentStrength;
      this.speed += (targetSpeed - this.speed) * Math.min(1, 2.2 * dt);

      this.t = Math.max(this.minT, Math.min(this.maxT, this.t + this.speed * dt));
      if (this.t >= this.maxT - 0.005) {
        this.arrived = true;
        this.speed = 0;
      }

      this._syncPosition();
    }

    renderDestination(ctx, time) {
      const dest = this._sampleChannel(this.maxT);
      const pulse = 1 + Math.sin(time * 4) * 0.12;

      ctx.save();
      ctx.translate(dest.x, dest.y);

      // Pulsing docking ring
      ctx.strokeStyle = this.arrived ? "rgba(99, 199, 169, 0.9)" : "rgba(228, 181, 106, 0.78)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Mooring flag post
      ctx.strokeStyle = "#4b3827";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(18, 6);
      ctx.lineTo(18, -32);
      ctx.stroke();

      // Flag
      ctx.fillStyle = this.arrived ? "#63c7a9" : "#e4b56a";
      ctx.beginPath();
      ctx.moveTo(18, -32);
      ctx.lineTo(42, -26);
      ctx.lineTo(18, -19);
      ctx.closePath();
      ctx.fill();

      // Label
      ctx.fillStyle = this.arrived ? "#63c7a9" : "#f2d69b";
      ctx.font = "700 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(this.arrived ? "DOCKED" : "DEST", 0, 28);

      ctx.restore();
    }

    render(ctx, time) {
      this.renderDestination(ctx, time);

      const bob = Math.sin(time * 2.6) * 1.8;

      ctx.save();
      ctx.translate(this.x, this.y + bob);
      ctx.rotate(this.angle);

      // Water ripple wake behind barge
      if (this.speed > 0.005) {
        ctx.strokeStyle = "rgba(182, 240, 232, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-28, -9);
        ctx.lineTo(-42 - this.speed * 180, -14);
        ctx.moveTo(-28, 9);
        ctx.lineTo(-42 - this.speed * 180, 14);
        ctx.stroke();
      }

      // Hull shadow in water
      ctx.fillStyle = "rgba(10, 24, 24, 0.36)";
      ctx.beginPath();
      ctx.roundRect(-28, -8, 56, 22, 8);
      ctx.fill();

      // Heavy wooden hull
      ctx.fillStyle = "#5c3d24";
      ctx.strokeStyle = "#2d1d11";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, -11);
      ctx.lineTo(20, -11);
      ctx.lineTo(30, 0);
      ctx.lineTo(20, 11);
      ctx.lineTo(-26, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Deck planks
      ctx.fillStyle = "#7a5434";
      ctx.fillRect(-21, -7, 38, 14);

      // Heavy cargo crates & rice sacks
      ctx.fillStyle = "#b58b4c";
      ctx.fillRect(-17, -6, 12, 12);
      ctx.strokeStyle = "#5a401f";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-17, -6, 12, 12);

      ctx.fillStyle = "#8c6b3e";
      ctx.fillRect(-3, -5, 11, 10);
      ctx.strokeRect(-3, -5, 11, 10);

      // Bow rope cleat
      ctx.fillStyle = "#353c3a";
      ctx.beginPath();
      ctx.arc(17, 0, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Weight indicator badge above the barge
      ctx.save();
      ctx.fillStyle = "rgba(15, 27, 29, 0.86)";
      ctx.beginPath();
      ctx.roundRect(this.x - 32, this.y + bob - 40, 64, 18, 5);
      ctx.fill();
      ctx.strokeStyle = "rgba(228, 181, 106, 0.6)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = this.grounded ? "#e06c58" : "#f2d69b";
      ctx.font = "700 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        this.grounded ? "LOW WATER" : `${this.weightTons.toFixed(1)}t HEAVY`,
        this.x,
        this.y + bob - 27.5
      );
      ctx.restore();
    }
  }

  global.Barge = Barge;
})(window);
