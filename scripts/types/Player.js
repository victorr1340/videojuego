import { Entity } from './Entity.js';
import { Vector2 } from './Vector2.js';
import { PLAYER_SETTINGS, KICK_SETTINGS, TEAMS } from '../config.js';

export class Player extends Entity {
  constructor({ name, team, controller, spawnPosition }) {
    super(spawnPosition.x, spawnPosition.y, PLAYER_SETTINGS);
    this.name = name;
    this.team = team;
    this.controller = controller;
    this.spawnPosition = spawnPosition.clone();
    this.skinColor = PLAYER_SETTINGS.skinColor;

    this.facing = this.getDefaultFacing();
    this.command = { moveX: 0, moveY: 0, kickHeld: false };

    this.isCharging = false;
    this.chargeTime = 0;
    this.kickCooldown = 0;
  }

  get isHuman() {
    return this.controller.isHuman;
  }

  get chargeRatio() {
    return this.chargeTime / KICK_SETTINGS.maxChargeTime;
  }

  getDefaultFacing() {
    return new Vector2(this.team === TEAMS.LEFT ? 1 : -1, 0);
  }

  readCommand(context) {
    this.command = this.controller.getCommand(this, context);
  }

  accelerate() {
    const direction = new Vector2(this.command.moveX, this.command.moveY);
    if (direction.length() === 0) {
      return;
    }

    direction.normalize();
    this.facing.copy(direction);

    const baseAcceleration = this.isCharging
      ? PLAYER_SETTINGS.chargingAcceleration
      : PLAYER_SETTINGS.acceleration;
    this.velocity.add(direction.scale(baseAcceleration * this.controller.speedFactor));
  }

  updateKick(deltaTime) {
    this.kickCooldown = Math.max(0, this.kickCooldown - deltaTime);

    if (this.command.kickHeld) {
      this.isCharging = true;
      this.chargeTime = Math.min(this.chargeTime + deltaTime, KICK_SETTINGS.maxChargeTime);
      return 0;
    }

    if (!this.isCharging) {
      return 0;
    }

    const power = KICK_SETTINGS.minPower
      + (KICK_SETTINGS.maxPower - KICK_SETTINGS.minPower) * this.chargeRatio;
    this.isCharging = false;
    this.chargeTime = 0;
    return power;
  }

  resetToSpawn() {
    this.position.copy(this.spawnPosition);
    this.velocity.set(0, 0);
    this.facing = this.getDefaultFacing();
    this.isCharging = false;
    this.chargeTime = 0;
    this.kickCooldown = 0;
  }
}
