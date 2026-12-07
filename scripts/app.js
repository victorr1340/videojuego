import { InputManager } from './controllers/InputManager.js';
import { AudioManager } from './controllers/AudioManager.js';
import { Field } from './types/Field.js';
import { Ball } from './types/Ball.js';
import { Player } from './types/Player.js';
import { KeyboardController } from './controllers/KeyboardController.js';
import { AIController } from './controllers/AIController.js';
import { PhysicsSystem } from './controllers/PhysicsSystem.js';
import { KickSystem } from './controllers/KickSystem.js';
import { MatchManager, MATCH_STATES } from './controllers/MatchManager.js';
import { Renderer } from './controllers/Renderer.js';
import { HUD } from './controllers/HUD.js';
import { MenuManager } from './controllers/MenuManager.js';
import { KEY_BINDINGS, TEAMS, TEAM_COLORS, PHYSICS_SETTINGS, CANVAS_SIZE } from './config.js';

const GAME_STATES = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameOver',
};

const TICK_DURATION = 1 / PHYSICS_SETTINGS.ticksPerSecond;
const MAX_FRAME_TIME = 0.25;
const TEAM_NAMES = { [TEAMS.LEFT]: 'Rojo', [TEAMS.RIGHT]: 'Azul' };

export class Game {
  constructor(canvas) {
    this.input = new InputManager();
    this.audio = new AudioManager();
    this.renderer = new Renderer(canvas);
    this.hud = new HUD();
    this.menu = new MenuManager({
      onPlay: (settings) => this.startMatch(settings),
      onResume: () => this.resume(),
      onRestart: () => this.startMatch(this.settings),
      onQuit: () => this.goToMainMenu(),
    });

    this.state = GAME_STATES.MENU;
    this.field = null;
    this.ball = null;
    this.players = [];
    this.lastTimestamp = 0;
    this.timeAccumulator = 0;

    this.input.onKeyPressed('Escape', () => this.togglePause());
    this.input.onKeyPressed('KeyM', () => this.audio.toggleMute());

    requestAnimationFrame((timestamp) => this.loop(timestamp));
  }

  startMatch(settings) {
    this.settings = settings;
    this.audio.unlock();

    this.field = new Field(settings.teamSize);
    this.renderer.setField(this.field);
    this.ball = new Ball(this.field.center.x, this.field.center.y);
    this.players = this.createPlayers(settings);
    this.kickSystem = new KickSystem(this.ball, this.audio);

    this.match = new MatchManager(settings, {
      onGoal: () => this.audio.playGoal(),
      onKickoff: () => this.resetPositions(),
      onGoldenGoal: () => this.audio.playWhistle(),
      onFinish: (winner) => this.endMatch(winner),
    });

    this.resetPositions();
    this.match.start();
    this.input.clear();
    this.state = GAME_STATES.PLAYING;
    this.menu.hideAll();
    this.hud.show();
    this.audio.playWhistle();
  }

  createPlayers(settings) {
    const players = [];
    let botNumber = 1;

    [TEAMS.LEFT, TEAMS.RIGHT].forEach((team) => {
      this.field.getSpawnPositions(team).forEach((spawnPosition, index) => {
        const humanBindings = this.getHumanBindings(team, index, settings.mode);
        const controller = humanBindings
          ? new KeyboardController(this.input, humanBindings.keys)
          : new AIController(settings.difficulty);
        const name = humanBindings ? humanBindings.name : `BOT ${botNumber++}`;

        players.push(new Player({ name, team, controller, spawnPosition }));
      });
    });

    return players;
  }

  getHumanBindings(team, index, mode) {
    if (index !== 0) {
      return null;
    }
    if (team === TEAMS.LEFT) {
      return { name: 'P1', keys: KEY_BINDINGS.player1 };
    }
    if (mode === 'local') {
      return { name: 'P2', keys: KEY_BINDINGS.player2 };
    }
    return null;
  }

  resetPositions() {
    this.players.forEach((player) => player.resetToSpawn());
    this.ball.reset(this.field.center);
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.state = GAME_STATES.PAUSED;
      this.menu.showPause();
    } else if (this.state === GAME_STATES.PAUSED) {
      this.resume();
    }
  }

  resume() {
    this.input.clear();
    this.state = GAME_STATES.PLAYING;
    this.menu.hideAll();
  }

  goToMainMenu() {
    this.state = GAME_STATES.MENU;
    this.hud.hide();
    this.menu.showMainMenu();
  }

  endMatch(winner) {
    this.state = GAME_STATES.GAME_OVER;
    this.audio.playWhistle();
    const scores = this.match.scores;
    const title = winner ? `¡Gana el equipo ${TEAM_NAMES[winner]}!` : 'Empate';
    this.menu.showGameOver(title, `${scores[TEAMS.LEFT]} - ${scores[TEAMS.RIGHT]}`);
  }

  loop(timestamp) {
    const frameTime = Math.min((timestamp - this.lastTimestamp) / 1000, MAX_FRAME_TIME);
    this.lastTimestamp = timestamp;

    if (this.state === GAME_STATES.PLAYING) {
      this.timeAccumulator += frameTime;
      while (this.timeAccumulator >= TICK_DURATION && this.state === GAME_STATES.PLAYING) {
        this.update(TICK_DURATION);
        this.timeAccumulator -= TICK_DURATION;
      }
    } else {
      this.timeAccumulator = 0;
    }
    this.render();

    requestAnimationFrame((nextTimestamp) => this.loop(nextTimestamp));
  }

  update(deltaTime) {
    this.match.update(deltaTime);

    if (this.match.playersCanMove) {
      this.updatePlayers(deltaTime);
      this.updateBall();
    }

    this.hud.update(this.match);
  }

  updatePlayers(deltaTime) {
    const context = {
      ball: this.ball,
      field: this.field,
      players: this.players,
      deltaTime,
    };

    this.players.forEach((player) => {
      player.readCommand(context);
      player.accelerate();
      const kickPower = player.updateKick(deltaTime);
      if (kickPower > 0) {
        this.kickSystem.tryKick(player, kickPower);
      }
    });

    this.players.forEach((player) => player.integrate());

    for (let i = 0; i < this.players.length; i += 1) {
      for (let j = i + 1; j < this.players.length; j += 1) {
        PhysicsSystem.resolveCollision(this.players[i], this.players[j]);
      }
    }

    this.players.forEach((player) => this.field.clampPlayer(player));
  }

  updateBall() {
    this.ball.update();

    this.players.forEach((player) => {
      if (PhysicsSystem.resolveCollision(this.ball, player)) {
        this.ball.lastTouchedBy = player;
      }
    });

    const scoringTeam = PhysicsSystem.resolveBallWithField(this.ball, this.field);
    if (scoringTeam && this.match.canScore) {
      this.match.registerGoal(scoringTeam);
    }
  }

  render() {
    this.renderer.render({
      field: this.field,
      ball: this.ball,
      players: this.players,
      ...this.getBanner(),
    });
  }

  getBanner() {
    if (!this.match || this.state === GAME_STATES.MENU) {
      return {};
    }
    if (this.match.state === MATCH_STATES.GOAL_SCORED) {
      return { bannerText: '¡GOL!', bannerColor: TEAM_COLORS[this.match.lastScoringTeam] };
    }
    if (this.match.state === MATCH_STATES.KICKOFF) {
      return { bannerText: this.match.isGoldenGoal ? 'GOL DE ORO' : 'PREPARADOS' };
    }
    return {};
  }
}

const canvas = document.getElementById('game-canvas');
canvas.width = CANVAS_SIZE.width;
canvas.height = CANVAS_SIZE.height;
new Game(canvas);
