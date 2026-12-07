import { Vector2 } from '../types/Vector2.js';
import { BALL_SETTINGS, TEAMS } from '../config.js';

export class PhysicsSystem {
  static resolveCollision(a, b) {
    const offset = Vector2.subtract(a.position, b.position);
    const distance = offset.length();
    const minDistance = a.radius + b.radius;

    if (distance >= minDistance || distance === 0) {
      return false;
    }

    const normal = offset.scale(1 / distance);
    const totalInverseMass = a.inverseMass + b.inverseMass;
    const overlap = minDistance - distance;

    a.position.add(normal.clone().scale(overlap * (a.inverseMass / totalInverseMass)));
    b.position.subtract(normal.clone().scale(overlap * (b.inverseMass / totalInverseMass)));

    const relativeSpeed = Vector2.subtract(a.velocity, b.velocity).dot(normal);
    if (relativeSpeed < 0) {
      const bounce = a.bounce * b.bounce;
      const impulse = (-(1 + bounce) * relativeSpeed) / totalInverseMass;
      a.velocity.add(normal.clone().scale(impulse * a.inverseMass));
      b.velocity.subtract(normal.clone().scale(impulse * b.inverseMass));
    }
    return true;
  }

  static bounceOffCircle(ball, center, radius, restitution) {
    const offset = Vector2.subtract(ball.position, center);
    const distance = offset.length();
    const minDistance = ball.radius + radius;

    if (distance >= minDistance || distance === 0) {
      return false;
    }

    const normal = offset.scale(1 / distance);
    ball.position.copy(center).add(normal.clone().scale(minDistance));

    const normalSpeed = ball.velocity.dot(normal);
    if (normalSpeed < 0) {
      ball.velocity.subtract(normal.scale((1 + restitution) * normalSpeed));
    }
    return true;
  }

  static resolveBallWithField(ball, field) {
    const r = ball.radius;
    const restitution = BALL_SETTINGS.bounce * BALL_SETTINGS.wallBounce;
    const position = ball.position;
    const velocity = ball.velocity;

    field.posts.forEach((post) => {
      this.bounceOffCircle(ball, post, field.postRadius, restitution);
    });

    if (position.y - r < field.top) {
      position.y = field.top + r;
      velocity.y = Math.abs(velocity.y) * restitution;
    } else if (position.y + r > field.bottom) {
      position.y = field.bottom - r;
      velocity.y = -Math.abs(velocity.y) * restitution;
    }

    const isInsideLeftGoal = position.x < field.left;
    const isInsideRightGoal = position.x > field.right;

    if (isInsideLeftGoal || isInsideRightGoal) {
      this.keepBallInsideNet(ball, field, isInsideLeftGoal);
    } else if (!field.isInGoalMouth(position.y)) {
      if (position.x - r < field.left) {
        position.x = field.left + r;
        velocity.x = Math.abs(velocity.x) * restitution;
      } else if (position.x + r > field.right) {
        position.x = field.right - r;
        velocity.x = -Math.abs(velocity.x) * restitution;
      }
    }

    if (position.x + r < field.left) {
      return TEAMS.RIGHT;
    }
    if (position.x - r > field.right) {
      return TEAMS.LEFT;
    }
    return null;
  }

  static keepBallInsideNet(ball, field, isLeftGoal) {
    const r = ball.radius;
    const restitution = BALL_SETTINGS.bounce * BALL_SETTINGS.wallBounce;
    const position = ball.position;
    const velocity = ball.velocity;

    if (position.y - r < field.goalTop) {
      position.y = field.goalTop + r;
      velocity.y = Math.abs(velocity.y) * restitution;
    } else if (position.y + r > field.goalBottom) {
      position.y = field.goalBottom - r;
      velocity.y = -Math.abs(velocity.y) * restitution;
    }

    if (isLeftGoal && position.x - r < field.left - field.goalDepth) {
      position.x = field.left - field.goalDepth + r;
      velocity.x = Math.abs(velocity.x) * restitution;
    } else if (!isLeftGoal && position.x + r > field.right + field.goalDepth) {
      position.x = field.right + field.goalDepth - r;
      velocity.x = -Math.abs(velocity.x) * restitution;
    }
  }
}
