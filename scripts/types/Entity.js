import { Vector2 } from './Vector2.js';

export class Entity {
  constructor(x, y, { radius, damping, inverseMass, bounce }) {
    this.position = new Vector2(x, y);
    this.velocity = new Vector2();
    this.radius = radius;
    this.damping = damping;
    this.inverseMass = inverseMass;
    this.bounce = bounce;
  }

  get speed() {
    return this.velocity.length();
  }

  integrate() {
    this.position.add(this.velocity);
    this.velocity.scale(this.damping);
  }

  distanceTo(other) {
    return Vector2.distance(this.position, other.position);
  }

  isTouching(other, margin = 0) {
    return this.distanceTo(other) <= this.radius + other.radius + margin;
  }
}
