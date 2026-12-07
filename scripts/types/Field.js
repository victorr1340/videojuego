import { Vector2 } from './Vector2.js';
import { FIELD_PRESETS, FIELD_SETTINGS, TEAMS } from '../config.js';

const FORMATIONS = {
  1: [{ depth: 0.4, offsetY: 0 }],
  2: [{ depth: 0.3, offsetY: -0.3 }, { depth: 0.6, offsetY: 0.3 }],
  3: [{ depth: 0.3, offsetY: -0.4 }, { depth: 0.3, offsetY: 0.4 }, { depth: 0.65, offsetY: 0 }],
};

export class Field {
  constructor(teamSize) {
    const preset = FIELD_PRESETS[teamSize];
    this.teamSize = teamSize;
    this.width = preset.width;
    this.height = preset.height;
    this.goalWidth = preset.goalWidth;
    this.goalDepth = FIELD_SETTINGS.goalDepth;
    this.margin = FIELD_SETTINGS.outerMargin;
    this.postRadius = FIELD_SETTINGS.postRadius;

    this.worldWidth = this.width + this.margin * 2;
    this.worldHeight = this.height + this.margin * 2;

    this.left = this.margin;
    this.right = this.margin + this.width;
    this.top = this.margin;
    this.bottom = this.margin + this.height;
    this.center = new Vector2(this.worldWidth / 2, this.worldHeight / 2);

    this.goalTop = this.center.y - this.goalWidth / 2;
    this.goalBottom = this.center.y + this.goalWidth / 2;

    this.posts = [
      new Vector2(this.left, this.goalTop),
      new Vector2(this.left, this.goalBottom),
      new Vector2(this.right, this.goalTop),
      new Vector2(this.right, this.goalBottom),
    ];
  }

  isInGoalMouth(y) {
    return y > this.goalTop && y < this.goalBottom;
  }

  getOwnGoalX(team) {
    return team === TEAMS.LEFT ? this.left : this.right;
  }

  getAttackingGoalX(team) {
    return team === TEAMS.LEFT ? this.right : this.left;
  }

  getAttackingGoalCenter(team) {
    return new Vector2(this.getAttackingGoalX(team), this.center.y);
  }

  getOwnGoalCenter(team) {
    return new Vector2(this.getOwnGoalX(team), this.center.y);
  }

  getSpawnPositions(team) {
    const direction = team === TEAMS.LEFT ? -1 : 1;
    const halfWidth = this.width / 2;
    const halfHeight = this.height / 2;

    return FORMATIONS[this.teamSize].map((slot) => new Vector2(
      this.center.x + direction * slot.depth * halfWidth,
      this.center.y + slot.offsetY * halfHeight,
    ));
  }

  clampPlayer(player) {
    const r = player.radius;
    player.position.x = Math.min(Math.max(player.position.x, r), this.worldWidth - r);
    player.position.y = Math.min(Math.max(player.position.y, r), this.worldHeight - r);
  }
}
