const KEYS_TO_BLOCK = new Set([
  'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter',
]);

const FORM_TAGS = new Set(['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON']);

export class InputManager {
  constructor(target = window) {
    this.keysDown = new Set();
    this.pressHandlers = new Map();

    target.addEventListener('keydown', (event) => this.handleKeyDown(event));
    target.addEventListener('keyup', (event) => this.keysDown.delete(event.code));
    target.addEventListener('blur', () => this.clear());
  }

  handleKeyDown(event) {
    const isTypingInForm = FORM_TAGS.has(event.target?.tagName);
    if (isTypingInForm) {
      return;
    }

    if (KEYS_TO_BLOCK.has(event.code)) {
      event.preventDefault();
    }

    this.keysDown.add(event.code);

    if (!event.repeat && this.pressHandlers.has(event.code)) {
      this.pressHandlers.get(event.code)();
    }
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  isAnyDown(codes) {
    return codes.some((code) => this.keysDown.has(code));
  }

  onKeyPressed(code, handler) {
    this.pressHandlers.set(code, handler);
  }

  clear() {
    this.keysDown.clear();
  }
}
