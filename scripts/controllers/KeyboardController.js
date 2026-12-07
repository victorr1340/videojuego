export class KeyboardController {
  constructor(inputManager, bindings) {
    this.input = inputManager;
    this.bindings = bindings;
    this.isHuman = true;
    this.speedFactor = 1;
  }

  getCommand() {
    const isDown = (action) => this.input.isAnyDown(this.bindings[action]);

    return {
      moveX: Number(isDown('right')) - Number(isDown('left')),
      moveY: Number(isDown('down')) - Number(isDown('up')),
      kickHeld: isDown('kick'),
    };
  }
}
