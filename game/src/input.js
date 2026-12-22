// input.js — keyboard, mouse and touch controls, one shared state.
export class InputState {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.gas = false;
    this.brake = false;
    this.drift = false;
    this.itemQueued = false;
    this.confirmQueued = false;
    this.pauseQueued = false;
    this.respawnQueued = false;
    this.muteQueued = false;
    this.anyGesture = false;
    this.bindKeyboard();
    this.bindTouch();
    canvas.addEventListener('pointerdown', () => {
      this.anyGesture = true;
      this.confirmQueued = true;
    });
  }

  bindKeyboard() {
    const down = (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      this.anyGesture = true;
      if (k === 'arrowleft' || k === 'a') this.left = true;
      else if (k === 'arrowright' || k === 'd') this.right = true;
      else if (k === 'arrowup' || k === 'w') this.gas = true;
      else if (k === 'arrowdown' || k === 's') this.brake = true;
      else if (k === 'shift' || k === 'x' || k === 'k') this.drift = true;
      else if ((k === ' ' || k === 'e' || k === 'l') && !e.repeat) this.itemQueued = true;
      else if (k === 'enter' && !e.repeat) this.confirmQueued = true;
      else if ((k === 'p' || k === 'escape') && !e.repeat) this.pauseQueued = true;
      else if (k === 'r' && !e.repeat) this.respawnQueued = true;
      else if (k === 'm' && !e.repeat) this.muteQueued = true;
    };
    const up = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') this.left = false;
      else if (k === 'arrowright' || k === 'd') this.right = false;
      else if (k === 'arrowup' || k === 'w') this.gas = false;
      else if (k === 'arrowdown' || k === 's') this.brake = false;
      else if (k === 'shift' || k === 'x' || k === 'k') this.drift = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', () => {
      this.left = this.right = this.gas = this.brake = this.drift = false;
    });
  }

  bindTouch() {
    const hold = (id, prop) => {
      const el = document.getElementById(id);
      if (!el) return;
      const on = (e) => { e.preventDefault(); this.anyGesture = true; this[prop] = true; };
      const off = (e) => { e.preventDefault(); this[prop] = false; };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointerleave', off);
      el.addEventListener('pointercancel', off);
    };
    hold('t-left', 'left');
    hold('t-right', 'right');
    hold('t-gas', 'gas');
    hold('t-brake', 'brake');
    hold('t-drift', 'drift');
    const item = document.getElementById('t-item');
    if (item) item.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.anyGesture = true;
      this.itemQueued = true;
    });
  }

  consume(flag) {
    const value = this[flag];
    this[flag] = false;
    return value;
  }
}
