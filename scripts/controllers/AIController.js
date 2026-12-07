import { Vector2 } from '../types/Vector2.js';
import { AI_DIFFICULTY, KICK_SETTINGS, TEAMS } from '../config.js';

const ARRIVAL_DISTANCE = 3;
const PRESSURE_DISTANCE = 50;
const ALIGNED_TO_SHOOT = 0.7;
const ALIGNED_TO_PUSH = 0.5;
const MAX_EXTRA_CHARGE = 0.6;
const DODGE_ANGLE = Math.PI / 3;

export class AIController {
  constructor(difficulty) {
    this.settings = AI_DIFFICULTY[difficulty];
    this.isHuman = false;
    this.speedFactor = this.settings.speedFactor;

    this.target = null;
    this.reactionTimer = 0;
    this.isChargingKick = false;
    this.chargeTimer = 0;
    this.aimOffset = 0;
    this.dodgeSide = 1;
    this.rerollAim();
  }

  rerollAim() {
    this.aimOffset = Math.random() * 2 - 1;
    this.dodgeSide = Math.random() < 0.5 ? -1 : 1;
  }

  getAimPoint(player, field) {
    const goal = field.getAttackingGoalCenter(player.team);
    goal.y += this.aimOffset * field.goalWidth * 0.35;
    return goal;
  }

  getCommand(player, context) {
    const { deltaTime } = context;

    this.reactionTimer -= deltaTime;
    if (this.reactionTimer <= 0 || !this.target) {
      this.target = this.chooseTarget(player, context);
      this.reactionTimer = this.settings.reactionTime;
    }

    const kickHeld = this.updateKick(player, context);
    return this.moveTowards(player, this.target, kickHeld);
  }

  updateKick(player, context) {
    const canReachBall = player.isTouching(context.ball, KICK_SETTINGS.reach);

    if (this.isChargingKick) {
      this.chargeTimer += context.deltaTime;
      const isCharged = this.chargeTimer >= this.settings.chargeTime;
      const gaveUp = this.chargeTimer >= this.settings.chargeTime + MAX_EXTRA_CHARGE;
      if ((isCharged && canReachBall) || gaveUp) {
        this.isChargingKick = false;
        this.rerollAim();
        return false;
      }
      return true;
    }

    if (canReachBall && this.wantsToKick(player, context)) {
      this.isChargingKick = true;
      this.chargeTimer = 0;
      return true;
    }
    return false;
  }

  wantsToKick(player, context) {
    const { ball, field, players } = context;
    const goal = this.getAimPoint(player, field);
    const kickDirection = Vector2.subtract(ball.position, player.position).normalize();
    const toGoal = Vector2.subtract(goal, ball.position);
    const alignment = kickDirection.dot(toGoal.clone().normalize());

    if (alignment > ALIGNED_TO_SHOOT && toGoal.length() < this.settings.shootDistance) {
      return true;
    }

    const isUnderPressure = players.some((other) => (
      other.team !== player.team && other.distanceTo(player) < PRESSURE_DISTANCE
    ));
    return isUnderPressure && alignment > 0.3;
  }

  chooseTarget(player, context) {
    const { ball, field, players } = context;
    const teammates = players.filter((other) => other.team === player.team);
    const closestTeammate = this.findClosestToBall(teammates, ball);

    if (closestTeammate === player) {
      return this.getAttackPoint(player, ball, this.getAimPoint(player, field), players);
    }

    const supporters = teammates.filter((other) => other !== closestTeammate);
    return this.getSupportPosition(player, ball, field, supporters.indexOf(player));
  }

  findClosestToBall(players, ball) {
    return players.reduce((closest, current) => (
      current.distanceTo(ball) < closest.distanceTo(ball) ? current : closest
    ));
  }

  getAttackPoint(player, ball, attackingGoal, players) {
    const toGoal = Vector2.subtract(attackingGoal, ball.position).normalize();
    if (this.isBallBlocked(player, ball, toGoal, players)) {
      toGoal.copy(this.rotate(toGoal, DODGE_ANGLE * this.dodgeSide));
    }
    const ballToPlayer = Vector2.subtract(player.position, ball.position);
    const behindAmount = -ballToPlayer.clone().normalize().dot(toGoal);
    const contactDistance = player.radius + ball.radius;

    if (behindAmount > ALIGNED_TO_PUSH) {
      return ball.position.clone().add(toGoal.scale(contactDistance));
    }

    const behindPoint = ball.position.clone().subtract(toGoal.clone().scale(contactDistance + 4));
    const isInFrontOfBall = behindAmount < 0;
    if (!isInFrontOfBall) {
      return behindPoint;
    }

    const side = new Vector2(-toGoal.y, toGoal.x);
    const sideSign = ballToPlayer.dot(side) >= 0 ? 1 : -1;
    return behindPoint.add(side.scale(sideSign * contactDistance * 1.5));
  }

  isBallBlocked(player, ball, toGoal, players) {
    return players.some((other) => (
      other.team !== player.team
      && other.isTouching(ball, 8)
      && Vector2.subtract(other.position, ball.position).dot(toGoal) > 0
    ));
  }

  rotate(vector, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return new Vector2(vector.x * cos - vector.y * sin, vector.x * sin + vector.y * cos);
  }

  getSupportPosition(player, ball, field, roleIndex) {
    const ownGoal = field.getOwnGoalCenter(player.team);

    if (roleIndex === 0) {
      return ownGoal.clone().add(Vector2.subtract(ball.position, ownGoal).scale(0.4));
    }

    const attackDirection = player.team === TEAMS.LEFT ? 1 : -1;
    const verticalOffset = ball.position.y < field.center.y ? 1 : -1;
    return new Vector2(
      ball.position.x + attackDirection * 120,
      field.center.y + verticalOffset * field.height * 0.25,
    );
  }

  moveTowards(player, target, kickHeld) {
    const toTarget = Vector2.subtract(target, player.position);
    const distance = toTarget.length();
    if (distance < ARRIVAL_DISTANCE) {
      return { moveX: 0, moveY: 0, kickHeld };
    }

    const stoppingDistance = player.speed * 20;
    const desired = toTarget.normalize();
    if (distance < stoppingDistance) {
      desired.subtract(player.velocity.clone().normalize().scale(0.6));
    }
    return { moveX: desired.x, moveY: desired.y, kickHeld };
  }
}
