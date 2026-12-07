import { TEAMS } from '../config.js';

export class HUD {
  constructor() {
    this.container = document.getElementById('hud');
    this.leftScore = document.getElementById('score-left');
    this.rightScore = document.getElementById('score-right');
    this.timer = document.getElementById('timer');
  }

  show() {
    this.container.classList.remove('hidden');
  }

  hide() {
    this.container.classList.add('hidden');
  }

  update(match) {
    this.leftScore.textContent = match.scores[TEAMS.LEFT];
    this.rightScore.textContent = match.scores[TEAMS.RIGHT];
    this.timer.textContent = match.getFormattedTime();
    this.timer.classList.toggle('golden', match.isGoldenGoal);
  }
}
