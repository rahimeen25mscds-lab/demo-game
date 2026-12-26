(function (global) {
  "use strict";

  class InputManager {
    constructor(canvas, logicalWidth, logicalHeight) {
      this.canvas = canvas;
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;

      this.keys = new Set();
      this.justPressed = new Set();

      this.mouse = {
        x: logicalWidth * 0.5,
        y: logicalHeight * 0.5,
        down: false,
        justDown: false,
        justUp: false,
        draggingCapstan: false,
        lastAngle: 0,
      };

      this._bindEvents();
    }

    _toLogical(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.logicalWidth / (rect.width || 1);
      const scaleY = this.logicalHeight / (rect.height || 1);
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY,
      };
    }

    _bindEvents() {
      global.addEventListener("keydown", (event) => {
        const code = event.code;
        if (
          code === "ArrowUp" ||
          code === "ArrowDown" ||
          code === "ArrowLeft" ||
          code === "ArrowRight" ||
          code === "Space"
        ) {
          event.preventDefault();
        }
        if (!this.keys.has(code)) {
          this.justPressed.add(code);
        }
        this.keys.add(code);
      });

      global.addEventListener("keyup", (event) => {
        this.keys.delete(event.code);
      });

      global.addEventListener("blur", () => {
        this.keys.clear();
        this.mouse.down = false;
        this.mouse.draggingCapstan = false;
      });

      this.canvas.addEventListener("pointermove", (event) => {
        const pos = this._toLogical(event.clientX, event.clientY);
        this.mouse.x = pos.x;
        this.mouse.y = pos.y;
      });

      this.canvas.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        const pos = this._toLogical(event.clientX, event.clientY);
        this.mouse.x = pos.x;
        this.mouse.y = pos.y;
        this.mouse.down = true;
        this.mouse.justDown = true;
        this.canvas.setPointerCapture(event.pointerId);
      });

      this.canvas.addEventListener("pointerup", (event) => {
        if (event.button !== 0) return;
        const pos = this._toLogical(event.clientX, event.clientY);
        this.mouse.x = pos.x;
        this.mouse.y = pos.y;
        this.mouse.down = false;
        this.mouse.justUp = true;
        this.mouse.draggingCapstan = false;
      });

      this.canvas.addEventListener("pointercancel", () => {
        this.mouse.down = false;
        this.mouse.draggingCapstan = false;
      });
    }

    isDown(code) {
      return this.keys.has(code);
    }

    wasPressed(code) {
      return this.justPressed.has(code);
    }

    endFrame() {
      this.justPressed.clear();
      this.mouse.justDown = false;
      this.mouse.justUp = false;
    }
  }

  global.InputManager = InputManager;
})(window);
