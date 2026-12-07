import { TEAM_COLORS, FIELD_SETTINGS } from '../config.js';

const GRASS_DARK = '#4a8f3c';
const GRASS_LIGHT = '#559e46';
const OUTSIDE_COLOR = '#3b7531';
const LINE_COLOR = 'rgba(255, 255, 255, 0.85)';
const STRIPE_COUNT = 10;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  setField(field) {
    this.scale = Math.min(
      this.canvas.width / field.worldWidth,
      this.canvas.height / field.worldHeight,
    );
    this.offsetX = (this.canvas.width - field.worldWidth * this.scale) / 2;
    this.offsetY = (this.canvas.height - field.worldHeight * this.scale) / 2;
  }

  render({ field, ball, players, bannerText, bannerColor }) {
    const ctx = this.context;
    ctx.fillStyle = OUTSIDE_COLOR;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    if (!field) {
      return;
    }

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    this.drawPitch(field);
    players.forEach((player) => this.drawPlayer(player));
    this.drawBall(ball);

    ctx.restore();

    if (bannerText) {
      this.drawBanner(bannerText, bannerColor);
    }
  }

  drawPitch(field) {
    const ctx = this.context;

    const stripeWidth = field.width / STRIPE_COUNT;
    for (let i = 0; i < STRIPE_COUNT; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? GRASS_DARK : GRASS_LIGHT;
      ctx.fillRect(field.left + i * stripeWidth, field.top, stripeWidth, field.height);
    }

    ctx.strokeStyle = LINE_COLOR;
    ctx.lineWidth = 3;
    ctx.strokeRect(field.left, field.top, field.width, field.height);

    ctx.beginPath();
    ctx.moveTo(field.center.x, field.top);
    ctx.lineTo(field.center.x, field.bottom);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(field.center.x, field.center.y, FIELD_SETTINGS.centerCircleRadius, 0, Math.PI * 2);
    ctx.stroke();

    this.drawGoal(field, field.left - field.goalDepth, TEAM_COLORS.left);
    this.drawGoal(field, field.right, TEAM_COLORS.right);

    field.posts.forEach((post) => {
      ctx.beginPath();
      ctx.arc(post.x, post.y, field.postRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    });
  }

  drawGoal(field, x, color) {
    const ctx = this.context;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(x, field.goalTop, field.goalDepth, field.goalWidth);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, field.goalTop, field.goalDepth, field.goalWidth);
  }

  drawPlayer(player) {
    const ctx = this.context;
    const { x, y } = player.position;

    if (player.isCharging) {
      ctx.beginPath();
      ctx.arc(x, y, player.radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * player.chargeRatio);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(x, y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = player.skinColor;
    ctx.fill();
    ctx.strokeStyle = TEAM_COLORS[player.team];
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + player.facing.x * player.radius * 0.55, y + player.facing.y * player.radius * 0.55, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = player.isHuman ? '#ffffff' : 'rgba(255, 255, 255, 0.6)';
    ctx.fillText(player.name, x, y - player.radius - 8);
  }

  drawBall(ball) {
    const ctx = this.context;
    ctx.beginPath();
    ctx.arc(ball.position.x, ball.position.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  drawBanner(text, color = '#ffffff') {
    const ctx = this.context;
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.strokeText(text, this.canvas.width / 2, this.canvas.height / 2);
    ctx.fillStyle = color;
    ctx.fillText(text, this.canvas.width / 2, this.canvas.height / 2);
    ctx.textBaseline = 'alphabetic';
  }
}
