export default class InputManager {
  constructor() {
    this.keys = {};
    this.bombPressed = false;
    this.sequence = 0;
    this.lastDx = 0;
    this.lastDy = 0;
    this.changed = false;
    // Track which axis was pressed most recently: 'x' or 'y'
    this.lastAxis = null;

    window.addEventListener('keydown', (e) => {
      if (!this.keys[e.code]) {
        this.keys[e.code] = true;
        this.changed = true;

        // Track which axis was pressed last for diagonal priority
        if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ' ||
            e.code === 'ArrowRight' || e.code === 'KeyD') {
          this.lastAxis = 'x';
        }
        if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyZ' ||
            e.code === 'ArrowDown' || e.code === 'KeyS') {
          this.lastAxis = 'y';
        }
      }
      if (e.code === 'Space') {
        e.preventDefault();
        this.bombPressed = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      if (this.keys[e.code]) {
        this.keys[e.code] = false;
        this.changed = true;
      }
    });
  }

  getInput() {
    let dx = 0;
    let dy = 0;

    // ZQSD (AZERTY) + Arrow keys
    const up = this.keys['ArrowUp'] || this.keys['KeyW'] || this.keys['KeyZ'];
    const down = this.keys['ArrowDown'] || this.keys['KeyS'];
    const left = this.keys['ArrowLeft'] || this.keys['KeyA'] || this.keys['KeyQ'];
    const right = this.keys['ArrowRight'] || this.keys['KeyD'];

    if (left) dx -= 1;
    if (right) dx += 1;
    if (up) dy -= 1;
    if (down) dy += 1;

    // When both axes are active, prioritize the most recently pressed axis
    if (dx !== 0 && dy !== 0) {
      if (this.lastAxis === 'x') {
        dy = 0;
      } else {
        dx = 0;
      }
    }

    // Only increment sequence and mark as needing send when input changed
    const inputChanged = dx !== this.lastDx || dy !== this.lastDy;
    if (inputChanged) {
      this.sequence++;
      this.lastDx = dx;
      this.lastDy = dy;
    }

    return {
      dx,
      dy,
      seq: this.sequence,
      changed: inputChanged || this.changed,
    };
  }

  consumeChanged() {
    this.changed = false;
  }

  consumeBombPress() {
    const pressed = this.bombPressed;
    this.bombPressed = false;
    return pressed;
  }
}
