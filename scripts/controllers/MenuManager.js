export class MenuManager {
  constructor({ onPlay, onResume, onRestart, onQuit }) {
    this.screens = {
      main: document.getElementById('main-menu'),
      pause: document.getElementById('pause-menu'),
      gameOver: document.getElementById('game-over'),
    };
    this.form = document.getElementById('settings-form');
    this.resultTitle = document.getElementById('result-title');
    this.resultScore = document.getElementById('result-score');

    this.form.addEventListener('submit', (event) => {
      event.preventDefault();
      onPlay(this.readSettings());
    });
    document.getElementById('resume-button').addEventListener('click', onResume);
    document.getElementById('pause-quit-button').addEventListener('click', onQuit);
    document.getElementById('restart-button').addEventListener('click', onRestart);
    document.getElementById('menu-button').addEventListener('click', onQuit);
  }

  readSettings() {
    const data = new FormData(this.form);
    return {
      teamSize: Number(data.get('teamSize')),
      mode: data.get('mode'),
      durationSeconds: Number(data.get('duration')) * 60,
      goalLimit: Number(data.get('goalLimit')),
      difficulty: data.get('difficulty'),
    };
  }

  showOnly(screenName) {
    Object.entries(this.screens).forEach(([name, element]) => {
      element.classList.toggle('hidden', name !== screenName);
    });
  }

  showMainMenu() {
    this.showOnly('main');
  }

  showPause() {
    this.showOnly('pause');
  }

  hideAll() {
    this.showOnly(null);
  }

  showGameOver(title, scoreText) {
    this.resultTitle.textContent = title;
    this.resultScore.textContent = scoreText;
    this.showOnly('gameOver');
  }
}
