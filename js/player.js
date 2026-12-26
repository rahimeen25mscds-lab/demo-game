(function (global) {
  "use strict";

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.radius = 15;
      this.speed = 210;
      this.facing = 1; // 1 right, -1 left
      this.walkPhase = 0;
      this.isMoving = false;
      this.operatingCapstan = false;
      this.nearCapstan = false;
    }

    update(dt, input, environment) {
      let ix = 0;
      let iy = 0;
      if (input.isDown("KeyA") || input.isDown("ArrowLeft")) ix -= 1;
      if (input.isDown("KeyD") || input.isDown("ArrowRight")) ix += 1;
      if (input.isDown("KeyW") || input.isDown("ArrowUp")) iy -= 1;
      if (input.isDown("KeyS") || input.isDown("ArrowDown")) iy += 1;

      const len = Math.hypot(ix, iy);
      if (len > 0) {
        ix /= len;
        iy /= len;
        this.facing = ix < -0.1 ? -1 : ix > 0.1 ? 1 : this.facing;
      }

      const targetVx = ix * this.speed;
      const targetVy = iy * this.speed;
      const accel = 12;
      this.vx += (targetVx - this.vx) * Math.min(1, accel * dt);
      this.vy += (targetVy - this.vy) * Math.min(1, accel * dt);

      this.isMoving = Math.hypot(this.vx, this.vy) > 12;
      if (this.isMoving) {
        this.walkPhase += dt * (Math.hypot(this.vx, this.vy) / 22);
      } else {
        this.walkPhase *= 0.85;
      }

      // Move X and resolve collisions
      this.x += this.vx * dt;
      this._resolveCollisions(environment);

      // Move Y and resolve collisions
      this.y += this.vy * dt;
      this._resolveCollisions(environment);

      // Check proximity to capstan
      const c = environment.capstan;
      const dist = Math.hypot(this.x - c.x, this.y - c.y);
      this.nearCapstan = dist <= c.radius + 54;
    }

    _resolveCollisions(environment) {
      const b = environment.bounds;
      const r = this.radius;

      // Playable area bounds
      if (this.x - r < b.left) {
        this.x = b.left + r;
        this.vx = 0;
      }
      if (this.x + r > b.right) {
        this.x = b.right - r;
        this.vx = 0;
      }
      if (this.y - r < b.top) {
        this.y = b.top + r;
        this.vy = 0;
      }
      if (this.y + r > b.bottom) {
        this.y = b.bottom - r;
        this.vy = 0;
      }

      // Upper reservoir embankment (keep player out of deep water)
      if (this.x < 455 && this.y - r < 358) {
        this.y = 358 + r;
        this.vy = 0;
      }

      // Capstan drum circular collision
      const c = environment.capstan;
      const capRadius = c.radius * 0.72;
      const dx = this.x - c.x;
      const dy = this.y - c.y;
      const dist = Math.hypot(dx, dy);
      const minDist = r + capRadius;
      if (dist < minDist && dist > 0.001) {
        const push = minDist - dist;
        this.x += (dx / dist) * push;
        this.y += (dy / dist) * push;
      }

      // Sluice gate post rectangular collisions
      for (let i = 0; i < environment.gates.length; i++) {
        const g = environment.gates[i];
        const rx = g.x - 8;
        const ry = g.y - 12;
        const rw = g.width + 16;
        const rh = g.height + 16;
        const closestX = Math.max(rx, Math.min(this.x, rx + rw));
        const closestY = Math.max(ry, Math.min(this.y, ry + rh));
        const gx = this.x - closestX;
        const gy = this.y - closestY;
        const gDist = Math.hypot(gx, gy);
        if (gDist < r && gDist > 0.001) {
          const push = r - gDist;
          this.x += (gx / gDist) * push;
          this.y += (gy / gDist) * push;
        }
      }
    }

    render(ctx, time) {
      const bob = this.isMoving ? Math.abs(Math.sin(this.walkPhase)) * 3.5 : Math.sin(time * 2.8) * 1.1;
      const legSwing = this.isMoving ? Math.sin(this.walkPhase) * 6 : 0;
      const armSwing = this.operatingCapstan
        ? Math.sin(time * 8) * 5
        : this.isMoving
          ? -Math.sin(this.walkPhase) * 5
          : 0;

      ctx.save();
      ctx.translate(this.x, this.y);

      // Ground shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
      ctx.beginPath();
      ctx.ellipse(0, 14, 14, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(0, -bob);
      ctx.scale(this.facing, 1);

      // Legs / boots
      ctx.strokeStyle = "#2b2520";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.lineTo(-4 + legSwing, 13);
      ctx.moveTo(4, 4);
      ctx.lineTo(4 - legSwing, 13);
      ctx.stroke();

      // Raincoat torso
      ctx.fillStyle = "#d99b43";
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(10, -8);
      ctx.lineTo(13, 6);
      ctx.lineTo(-13, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#6f491a";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Arms
      ctx.strokeStyle = "#c98b36";
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-9, -4);
      ctx.lineTo(-13, 3 + armSwing);
      ctx.moveTo(9, -4);
      ctx.lineTo(this.operatingCapstan ? 16 : 13, this.operatingCapstan ? -2 : 3 - armSwing);
      ctx.stroke();

      // Head
      ctx.fillStyle = "#e8c49e";
      ctx.beginPath();
      ctx.arc(0, -14, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // Conical monsoon bamboo hat
      ctx.fillStyle = "#b58d52";
      ctx.beginPath();
      ctx.moveTo(-16, -16);
      ctx.lineTo(0, -27);
      ctx.lineTo(16, -16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#6b4f26";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();

      // Interaction prompt when near the capstan
      if (this.nearCapstan) {
        ctx.save();
        ctx.fillStyle = "rgba(15, 27, 29, 0.84)";
        ctx.beginPath();
        ctx.roundRect(this.x - 48, this.y - 52, 96, 20, 6);
        ctx.fill();
        ctx.fillStyle = "#63c7a9";
        ctx.font = "600 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Q / E Turn Capstan", this.x, this.y - 38);
        ctx.restore();
      }
    }
  }

  global.Player = Player;
})(window);
