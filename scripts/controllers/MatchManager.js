import { MATCH_SETTINGS, TEAMS } from '../config.js';

export const MATCH_STATES = {
  KICKOFF: 'kickoff',
  PLAYING: 'playing',
  GOAL_SCORED: 'goalScored',
  FINISHED: 'finished',
};

export class MatchManager {
  constructor({ durationSeconds, goalLimit }, events) {
    this.durationSeconds = durationSeconds;
    this.goalLimit = goalLimit;
    this.events = events;
  }

  start() {
    this.scores = { [TEAMS.LEFT]: 0, [TEAMS.RIGHT]: 0 };
    this.timeLeft = this.durationSeconds;
    this.isGoldenGoal = false;
    this.shouldFinishAfterGoal = false;
    this.lastScoringTeam = null;
    this.enterKickoff();
  }

  get canScore() {
    return this.state === MATCH_STATES.PLAYING;
  }

  get playersCanMove() {
    return this.state === MATCH_STATES.PLAYING || this.state === MATCH_STATES.GOAL_SCORED;
  }

  update(deltaTime) {
    switch (this.state) {
      case MATCH_STATES.KICKOFF:
        this.updateKickoff(deltaTime);
        break;
      case MATCH_STATES.PLAYING:
        this.updateClock(deltaTime);
        break;
      case MATCH_STATES.GOAL_SCORED:
        this.updateCelebration(deltaTime);
        break;
      default:
        break;
    }
  }

  enterKickoff() {
    this.state = MATCH_STATES.KICKOFF;
    this.stateTimer = MATCH_SETTINGS.kickoffFreezeTime;
  }

  updateKickoff(deltaTime) {
    this.stateTimer -= deltaTime;
    if (this.stateTimer <= 0) {
      this.state = MATCH_STATES.PLAYING;
    }
  }

  updateClock(deltaTime) {
    if (this.isGoldenGoal) {
      return;
    }

    this.timeLeft -= deltaTime;
    if (this.timeLeft > 0) {
      return;
    }

    this.timeLeft = 0;
    if (this.isTie()) {
      this.isGoldenGoal = true;
      this.events.onGoldenGoal();
    } else {
      this.finish();
    }
  }

  updateCelebration(deltaTime) {
    this.stateTimer -= deltaTime;
    if (this.stateTimer > 0) {
      return;
    }

    if (this.shouldFinishAfterGoal) {
      this.finish();
    } else {
      this.enterKickoff();
      this.events.onKickoff();
    }
  }

  registerGoal(scoringTeam) {
    if (!this.canScore) {
      return;
    }

    this.scores[scoringTeam] += 1;
    this.lastScoringTeam = scoringTeam;

    const reachedGoalLimit = this.goalLimit > 0 && this.scores[scoringTeam] >= this.goalLimit;
    this.shouldFinishAfterGoal = reachedGoalLimit || this.isGoldenGoal;

    this.state = MATCH_STATES.GOAL_SCORED;
    this.stateTimer = MATCH_SETTINGS.goalCelebrationTime;
    this.events.onGoal(scoringTeam);
  }

  isTie() {
    return this.scores[TEAMS.LEFT] === this.scores[TEAMS.RIGHT];
  }

  getWinner() {
    if (this.isTie()) {
      return null;
    }
    return this.scores[TEAMS.LEFT] > this.scores[TEAMS.RIGHT] ? TEAMS.LEFT : TEAMS.RIGHT;
  }

  finish() {
    this.state = MATCH_STATES.FINISHED;
    this.events.onFinish(this.getWinner());
  }

  getFormattedTime() {
    if (this.isGoldenGoal) {
      return 'GOL DE ORO';
    }
    const totalSeconds = Math.ceil(this.timeLeft);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
  }
}
