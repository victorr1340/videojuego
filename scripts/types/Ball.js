import { Entity } from './Entity.js';
import { BALL_SETTINGS } from '../config.js';

export class Ball extends Entity {
  constructor(x, y) {
    super(x, y, BALL_SETTINGS);
    this.lastTouchedBy = null;
  }

  update() {
    this.integrate();
    if (this.speed < 0.01) {
      this.velocity.set(0, 0);
    }
  }

  applyKick(direction, power) {
    this.velocity.add(direction.clone().normalize().scale(power));
    if (this.speed > BALL_SETTINGS.maxSpeed) {
      this.velocity.normalize().scale(BALL_SETTINGS.maxSpeed);
    }
  }

  reset(position) {
    this.position.copy(position);
    this.velocity.set(0, 0);
    this.lastTouchedBy = null;
  }
}
