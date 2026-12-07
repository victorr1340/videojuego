import { Vector2 } from '../types/Vector2.js';
import { KICK_SETTINGS } from '../config.js';

export class KickSystem {
  constructor(ball, audioManager) {
    this.ball = ball;
    this.audio = audioManager;
  }

  tryKick(player, power) {
    if (player.kickCooldown > 0 || !player.isTouching(this.ball, KICK_SETTINGS.reach)) {
      return false;
    }

    const direction = Vector2.subtract(this.ball.position, player.position);
    this.ball.applyKick(direction, power);
    this.ball.lastTouchedBy = player;
    player.kickCooldown = KICK_SETTINGS.cooldown;

    const strength = (power - KICK_SETTINGS.minPower)
      / (KICK_SETTINGS.maxPower - KICK_SETTINGS.minPower);
    this.audio.playKick(strength);
    return true;
  }
}
