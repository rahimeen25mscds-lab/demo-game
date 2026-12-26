(function (global) {
  "use strict";

  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const reservoirReadout = document.getElementById("reservoirReadout");
  const gateReadout = document.getElementById("gateReadout");
  const capstanReadout = document.getElementById("capstanReadout");
  const rainReadout = document.getElementById("rainReadout");

  function setupCanvas() {
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const LEVEL_CONFIGS = [
    {
      level: 1,
      rainIntensity: 0.45,
      weightTons: 2.4,
      gateOpenings: [0.35, 0.2, 0.1],
      terraceLevels: [0.55, 0.42, 0.3],
      channel: [
        { x: 420, y: 326 },
        { x: 486, y: 326 },
        { x: 752, y: 404 },
        { x: 1022, y: 484 },
      ],
    },
    {
      level: 2,
      rainIntensity: 0.65,
      weightTons: 3.2,
      gateOpenings: [0.25, 0.15, 0.1, 0.05],
      terraceLevels: [0.48, 0.38, 0.32, 0.24],
      channel: [
        { x: 390, y: 312 },
        { x: 486, y: 326 },
        { x: 640, y: 392 },
        { x: 752, y: 378 },
        { x: 910, y: 454 },
        { x: 1022, y: 484 },
        { x: 1185, y: 545 },
      ],
    },
    {
      level: 3,
      rainIntensity: 0.8,
      weightTons: 3.8,
      gateOpenings: [0.2, 0.1, 0.05, 0.05],
      terraceLevels: [0.42, 0.34, 0.28, 0.22],
      channel: [
        { x: 390, y: 312 },
        { x: 486, y: 326 },
        { x: 640, y: 445 },
        { x: 810, y: 488 },
        { x: 1022, y: 484 },
        { x: 1185, y: 545 },
      ],
    },
    {
      level: 4,
      rainIntensity: 0.95,
      weightTons: 4.2,
      gateOpenings: [0.18, 0.12, 0.08, 0.05],
      terraceLevels: [0.38, 0.32, 0.26, 0.22],
      channel: [
        { x: 390, y: 312 },
        { x: 486, y: 326 },
        { x: 640, y: 392 },
        { x: 752, y: 404 },
        { x: 890, y: 488 },
        { x: 1022, y: 484 },
        { x: 1210, y: 565 },
      ],
    },
  ];

  let currentLevelIndex = 0;

  function createInitialState(levelIndex = currentLevelIndex) {
    const cfg = LEVEL_CONFIGS[levelIndex];
    return {
      level: cfg.level,
      paused: false,
      levelComplete: false,
      timeUp: false,
      timeLimit: 90,
      elapsedTime: 0,
      reservoir: 0.68,
      rainIntensity: cfg.rainIntensity,
      activeGate: 0,
      gateOpenings: cfg.gateOpenings.slice(),
      terraceLevels: cfg.terraceLevels.slice(),
      capstanAngle: 0,
      capstanVelocity: 0,
      activeCapstan: 0,
      chainTension: 0.25,
      slips: 0,
      overflowPenalty: 0,
      score: 0,
      ratchetLocked: true,
      currentDir: 1,
      currentTimer: 0,
      mirrorAngles: [0.42, -0.35, 0.28],
      mirrorTargetAngles: [0.42, -0.35, 0.28],
      switchFlash: 0,
    };
  }

  const input = new global.InputManager(canvas, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  const environment = new global.PaddySluiceEnvironment(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  const sfx = new global.SoundEffects();
  const barge = new global.Barge(LEVEL_CONFIGS[0].channel);
  const barge2 = new global.Barge(LEVEL_CONFIGS[2].channel);
  let player = new global.Player(282, 428);
  let state = createInitialState(0);
  let inMenu = true;

  function startLevel(index) {
    currentLevelIndex = index;
    const cfg = LEVEL_CONFIGS[currentLevelIndex];
    state = createInitialState(currentLevelIndex);
    player = new global.Player(282, 428);
    barge.reset(cfg.channel, cfg.weightTons);
    barge2.reset(LEVEL_CONFIGS[2].channel, cfg.weightTons);
    inMenu = false;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function rainLabel(intensity) {
    if (intensity < 0.35) return "Light";
    if (intensity < 0.7) return "Steady";
    return "Heavy";
  }

  function normalizeAngleDelta(delta) {
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    return delta;
  }

  function handleInput(dt) {
    if (inMenu) {
      if (input.wasPressed("Digit1") || input.wasPressed("Enter")) startLevel(0);
      if (input.wasPressed("Digit2")) startLevel(1);
      if (input.wasPressed("Digit3")) startLevel(2);
      if (input.wasPressed("Digit4")) startLevel(3);
      if (input.mouse.justDown) {
        const mx = input.mouse.x;
        const my = input.mouse.y;
        for (let i = 0; i < 4; i++) {
          const bx = LOGICAL_WIDTH * 0.5 - 230 + i * 120;
          const by = LOGICAL_HEIGHT * 0.5 + 10;
          if (mx >= bx && mx <= bx + 100 && my >= by && my <= by + 44) {
            startLevel(i);
            break;
          }
        }
      }
      return;
    }

    if (input.wasPressed("Escape")) {
      inMenu = true;
      return;
    }

    if (input.wasPressed("Space")) {
      state.paused = !state.paused;
    }

    if (input.wasPressed("KeyR")) {
      startLevel(currentLevelIndex);
    }

    if (
      state.levelComplete &&
      currentLevelIndex < LEVEL_CONFIGS.length - 1 &&
      (input.wasPressed("KeyN") || input.wasPressed("Enter"))
    ) {
      startLevel(currentLevelIndex + 1);
    }

    // Select active sluice gate via 1-4 keys
    if (input.wasPressed("Digit1")) state.activeGate = 0;
    if (input.wasPressed("Digit2")) state.activeGate = 1;
    if (input.wasPressed("Digit3")) state.activeGate = 2;
    if (input.wasPressed("Digit4") && state.gateOpenings.length > 3) state.activeGate = 3;

    // Toggle ratchet lock
    if (input.wasPressed("KeyF")) {
      state.ratchetLocked = !state.ratchetLocked;
    }

    // Switch between Main (0) and Aux (1) capstan in Levels 3-4
    if (state.level >= 3 && input.wasPressed("Tab")) {
      state.activeCapstan = state.activeCapstan === 0 ? 1 : 0;
    }

    // Open / close active sluice gate directly
    if (input.wasPressed("KeyO")) {
      state.gateOpenings[state.activeGate] = clamp(
        state.gateOpenings[state.activeGate] + 0.25,
        0,
        1
      );
    }
    if (input.wasPressed("KeyC")) {
      state.gateOpenings[state.activeGate] = clamp(
        state.gateOpenings[state.activeGate] - 0.25,
        0,
        1
      );
    }

    // Rotate mirror panels via M key switch (Level 3)
    if (state.level >= 3 && input.wasPressed("KeyM")) {
      state.mirrorTargetAngles = state.mirrorTargetAngles.map((a) => a + Math.PI / 4);
      state.currentDir = Math.cos(state.mirrorTargetAngles[0]) >= 0 ? 1 : -1;
      state.switchFlash = 1;
    }

    // Switch between upper and lower barge routes in Level 3
    if (state.level >= 3 && input.wasPressed("KeyL")) {
      const upperRoute = LEVEL_CONFIGS[1].channel;
      const lowerRoute = LEVEL_CONFIGS[2].channel;
      state.activeRoute = state.activeRoute === "upper" ? "lower" : "upper";
      barge.points = state.activeRoute === "upper" ? upperRoute : lowerRoute;
      barge._syncPosition();
    }

    if (state.paused) return;

    // Move player with WASD / Arrow keys and resolve environment collisions
    player.update(dt, input, environment);

    // Keyboard capstan rotation (Q/E when near the capstan)
    const turnSpeed = 2.8;
    let deltaAngle = 0;
    player.operatingCapstan = false;
    if (player.nearCapstan) {
      if (input.isDown("KeyE")) {
        deltaAngle += turnSpeed * dt;
        player.operatingCapstan = true;
      }
      if (input.isDown("KeyQ")) {
        deltaAngle -= turnSpeed * dt;
        player.operatingCapstan = true;
      }
    }

    // Mouse click on gates or drag on capstan
    const { mouse } = input;
    const capstan = environment.capstan;

    if (mouse.justDown) {
      const distToCapstan = Math.hypot(mouse.x - capstan.x, mouse.y - capstan.y);
      if (distToCapstan <= capstan.radius + 20) {
        mouse.draggingCapstan = true;
        mouse.lastAngle = Math.atan2(mouse.y - capstan.y, mouse.x - capstan.x);
      } else {
        // Check if user clicked on a sluice gate
        for (let i = 0; i < environment.gates.length; i++) {
          const g = environment.gates[i];
          if (
            mouse.x >= g.x - 14 &&
            mouse.x <= g.x + g.width + 14 &&
            mouse.y >= g.y - 60 &&
            mouse.y <= g.y + g.height + 12
          ) {
            state.activeGate = i;
            // Clicking an already-selected gate toggles it open / closed
            state.gateOpenings[i] = state.gateOpenings[i] > 0.5 ? 0.1 : 0.9;
            break;
          }
        }
        // Check if user clicked a mirror panel (Level 3)
        if (state.level >= 3) {
          for (let i = 0; i < environment.mirrorPanels.length; i++) {
            const p = environment.mirrorPanels[i];
            if (Math.hypot(mouse.x - p.x, mouse.y - p.y) <= 28) {
              state.mirrorTargetAngles[i] += Math.PI / 4;
              state.currentDir = Math.cos(state.mirrorTargetAngles[0]) >= 0 ? 1 : -1;
              state.switchFlash = 1;
              break;
            }
          }
        }
      }
    }

    if (mouse.draggingCapstan && mouse.down) {
      const currentAngle = Math.atan2(mouse.y - capstan.y, mouse.x - capstan.x);
      deltaAngle += normalizeAngleDelta(currentAngle - mouse.lastAngle);
      mouse.lastAngle = currentAngle;
    }

    if (deltaAngle !== 0) {
      // Prevent backward spin when ratchet is locked
      if (state.ratchetLocked && deltaAngle < 0) {
        deltaAngle = 0;
      } else {
        state.capstanAngle += deltaAngle;
        state.capstanVelocity = deltaAngle / Math.max(dt, 0.001);
        state.gateOpenings[state.activeGate] = clamp(
          state.gateOpenings[state.activeGate] + deltaAngle * 0.22,
          0,
          1
        );
        // Pull the heavy barge forward with tension-controlled strength
        if (deltaAngle > 0) {
          const currentLoad = state.currentDir < 0 ? 0.34 : 0.16;
          state.chainTension = clamp(state.chainTension + deltaAngle * currentLoad, 0, 1);

          if (state.chainTension >= 0.96) {
            // Over-tension slip: ease tension and lose a tiny bit of grip
            state.chainTension = 0.55;
            state.slips += 1;
            barge.pull(-0.018);
          } else {
            const capMult = state.activeCapstan === 1 ? 1.25 : 1;
            const pullStrength = (0.018 + (1 - state.chainTension * 0.4) * 0.01) * capMult;
            const targetBarge = state.level >= 4 && state.activeCapstan === 1 ? barge2 : barge;
            targetBarge.pull(deltaAngle * pullStrength, state.gateOpenings, state.terraceLevels);
          }
        } else {
          state.chainTension = clamp(state.chainTension + deltaAngle * 0.25, 0, 1);
        }
      }
    } else {
      state.capstanVelocity *= 0.88;
      // Ease chain tension gently when not actively winding
      const floorTension = state.ratchetLocked && state.currentDir < 0 ? 0.32 : 0.08;
      state.chainTension += (floorTension - state.chainTension) * Math.min(1, 1.4 * dt);
    }
  }

  function updateSimulation(dt) {
    if (inMenu || state.paused || state.levelComplete || state.timeUp) return;

    state.elapsedTime += dt;
    if (state.elapsedTime >= state.timeLimit) {
      state.elapsedTime = state.timeLimit;
      state.timeUp = true;
      return;
    }
    state.currentTimer += dt;
    if (state.currentTimer >= 6) {
      state.currentTimer = 0;
      state.currentDir *= -1;
    }
    // Gradually intensify monsoon rainfall and runoff over time
    state.rainIntensity = clamp(state.rainIntensity + 0.012 * dt, 0.1, 1);
    const inflow = state.rainIntensity * 0.036;
    let totalOutflow = 0;

    for (let i = 0; i < state.gateOpenings.length; i++) {
      const flow = state.gateOpenings[i] * state.reservoir * 0.045;
      totalOutflow += flow;
      state.terraceLevels[i] = clamp(
        state.terraceLevels[i] + (flow * 2.2 - 0.012) * dt,
        0.05,
        1
      );
    }

    state.reservoir = clamp(state.reservoir + (inflow - totalOutflow) * dt, 0.02, 1);

    // Smoothly animate mirror panels toward their 45° target angles
    for (let i = 0; i < state.mirrorAngles.length; i++) {
      const diff = state.mirrorTargetAngles[i] - state.mirrorAngles[i];
      state.mirrorAngles[i] += diff * Math.min(1, 10 * dt);
    }
    state.switchFlash = Math.max(0, state.switchFlash - 2.6 * dt);

    barge.update(dt, state);
    if (state.level >= 4) {
      barge2.update(dt, state);
    }
    // Penalize players if barge sits in an overflowing terrace (> 85% water level)
    const bargeTerraceIdx = Math.min(
      state.terraceLevels.length - 1,
      Math.floor(barge.t * state.terraceLevels.length)
    );
    if (state.terraceLevels[bargeTerraceIdx] > 0.85) {
      state.overflowPenalty += 40 * dt;
    }

    const allDocked = state.level >= 4 ? barge.arrived && barge2.arrived : barge.arrived;
    if (allDocked && !state.levelComplete) {
      state.levelComplete = true;
      sfx.victory();
      const haulBonus = state.level * 1000;
      const efficiencyBonus = Math.max(0, 500 - state.slips * 120);
      const timeBonus = Math.max(0, Math.round(600 - state.elapsedTime * 8));
      const penalty = Math.round(state.overflowPenalty);
      state.score = Math.max(0, haulBonus + efficiencyBonus + timeBonus - penalty);
      state.scoreBreakdown = { haulBonus, efficiencyBonus, timeBonus, penalty };
    }
    environment.update(dt, state);
  }

  function updateHud() {
    reservoirReadout.textContent = `${Math.round(state.reservoir * 100)}%`;
    gateReadout.textContent = environment.gates[state.activeGate].label;
    const deg = Math.round(((state.capstanAngle * 180) / Math.PI) % 360);
    capstanReadout.textContent = `${deg}°`;
    rainReadout.textContent = rainLabel(state.rainIntensity);
  }

  function render(time) {
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    environment.render(ctx, state, time, input.mouse);
    environment.drawAnchorChain(ctx, barge, state);
    barge.render(ctx, time);
    if (state.level >= 4) {
      environment.drawAnchorChain(ctx, barge2, state);
      barge2.render(ctx, time);
    }
    player.render(ctx, time);

    // Subtle pointer reticle on canvas
    ctx.save();
    ctx.strokeStyle = "rgba(230, 242, 238, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(input.mouse.x, input.mouse.y, input.mouse.down ? 7 : 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Countdown timer HUD pill
    const remaining = Math.max(0, state.timeLimit - state.elapsedTime);
    ctx.save();
    ctx.fillStyle = "rgba(15, 27, 29, 0.84)";
    ctx.beginPath();
    ctx.roundRect(LOGICAL_WIDTH - 140, 14, 124, 30, 8);
    ctx.fill();
    ctx.fillStyle = remaining < 15 ? "#e06c58" : "#63c7a9";
    ctx.font = "700 14px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`TIME ${remaining.toFixed(1)}s`, LOGICAL_WIDTH - 78, 34);
    ctx.restore();

    if (inMenu) {
      ctx.save();
      ctx.fillStyle = "rgba(15, 27, 29, 0.78)";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      ctx.fillStyle = "#e6f2ee";
      ctx.font = "700 44px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MONSOON CAPSTAN", LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5 - 64);

      ctx.fillStyle = "#8fb0a6";
      ctx.font = "500 16px 'Segoe UI', sans-serif";
      ctx.fillText(
        "Select a hillside paddy sluice level to begin",
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5 - 24
      );

      for (let i = 0; i < 4; i++) {
        const bx = LOGICAL_WIDTH * 0.5 - 230 + i * 120;
        const by = LOGICAL_HEIGHT * 0.5 + 10;
        const hover =
          input.mouse.x >= bx &&
          input.mouse.x <= bx + 100 &&
          input.mouse.y >= by &&
          input.mouse.y <= by + 44;
        ctx.fillStyle = hover ? "#63c7a9" : "rgba(21, 37, 40, 0.94)";
        ctx.strokeStyle = "#63c7a9";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx, by, 100, 44, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = hover ? "#0f1b1d" : "#e6f2ee";
        ctx.font = "700 14px 'Segoe UI', sans-serif";
        ctx.fillText(`LEVEL ${i + 1}`, bx + 50, by + 27);
      }

      ctx.fillStyle = "#8fb0a6";
      ctx.font = "500 13px 'Segoe UI', sans-serif";
      ctx.fillText(
        "Press 1–4 or click a level · Esc returns to menu",
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5 + 90
      );
      ctx.restore();
    } else if (state.timeUp) {
      ctx.save();
      ctx.fillStyle = "rgba(15, 27, 29, 0.72)";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.fillStyle = "#e06c58";
      ctx.font = "700 32px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TIME UP", LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5 - 10);
      ctx.fillStyle = "#e6f2ee";
      ctx.font = "500 15px 'Segoe UI', sans-serif";
      ctx.fillText("Press R to try again", LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5 + 22);
      ctx.restore();
    } else if (state.levelComplete) {
      ctx.save();
      ctx.fillStyle = "rgba(15, 27, 29, 0.68)";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      ctx.fillStyle = "rgba(21, 37, 40, 0.96)";
      ctx.strokeStyle = "#63c7a9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH * 0.5 - 210, LOGICAL_HEIGHT * 0.5 - 78, 420, 156, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#63c7a9";
      ctx.font = "700 28px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        `VICTORY · LEVEL ${state.level}`,
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5 - 38
      );

      const bd = state.scoreBreakdown || { haulBonus: 0, efficiencyBonus: 0, timeBonus: 0 };
      ctx.fillStyle = "#e6f2ee";
      ctx.font = "600 18px 'Segoe UI', sans-serif";
      ctx.fillText(
        `Total Score: ${state.score}`,
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5 - 4
      );

      ctx.fillStyle = "#b8d2c9";
      ctx.font = "500 13px 'Segoe UI', sans-serif";
      ctx.fillText(
        `Haul ${bd.haulBonus} · Efficiency ${bd.efficiencyBonus} · Time ${bd.timeBonus} (${state.elapsedTime.toFixed(1)}s, ${state.slips} slips)`,
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5 + 22
      );

      ctx.fillStyle = "#8fb0a6";
      ctx.font = "500 13px 'Segoe UI', sans-serif";
      const hasNext = currentLevelIndex < LEVEL_CONFIGS.length - 1;
      ctx.fillText(
        hasNext ? `Press N or Enter for Level ${state.level + 1} · R to replay` : "Press R to replay",
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5 + 52
      );
      ctx.restore();
    } else if (state.paused) {
      ctx.save();
      ctx.fillStyle = "rgba(15, 27, 29, 0.56)";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.fillStyle = "#e6f2ee";
      ctx.font = "700 32px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5 - 8);
      ctx.fillStyle = "#8fb0a6";
      ctx.font = "500 15px 'Segoe UI', sans-serif";
      ctx.fillText("Press Space to resume", LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5 + 22);
      ctx.restore();
    }
  }

  let lastTimestamp = 0;

  function gameLoop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;

    handleInput(dt);
    updateSimulation(dt);
    updateHud();
    render(timestamp / 1000);
    input.endFrame();

    global.requestAnimationFrame(gameLoop);
  }

  setupCanvas();
  global.addEventListener("resize", setupCanvas);
  global.requestAnimationFrame(gameLoop);
})(window);
