# Futchibol

2D browser football game where players are tokens, inspired by HaxBall.
Made with **HTML5, CSS3 and vanilla JavaScript** (Canvas 2D, no external libraries).

Author: Víctor

## How to play

| Action | Player 1 | Player 2 (local mode) |
|---|---|---|
| Move | W A S D | Arrow keys |
| Kick (hold for more power) | Space / X | Enter / L |
| Pause | ESC | ESC |
| Mute | M | M |

- Physics works like HaxBall: you **push** the ball by running into it, players have inertia,
  and everything runs at a fixed 60 ticks per second.
- Tap the kick key for a normal kick, **hold** it to charge a stronger one (white ring).
- The ball bounces off the lines, but players can walk outside them.
- Players collide and can push each other.
- The match ends when time runs out or a team reaches the goal limit.
  If it is a tie when time runs out: **golden goal** (next goal wins).

## Running it locally

The code uses ES modules, so it needs to be served over HTTP
(opening `index.html` directly with `file://` will not work):

- VS Code: install the **Live Server** extension → right click `index.html` → *Open with Live Server*.
- Or from a terminal: `python -m http.server` and open `http://localhost:8000`.

It can also be published for free with **GitHub Pages**
(Settings → Pages → Deploy from branch → `main` / root).

## Project structure

```
index.html
data/
  config.json                 Static game data: physics, field sizes, teams, keys, AI levels
resources/
  images/ball.svg             Favicon
styles/
  style.css
scripts/
  app.js                      Game class: main loop, state machine, joins every controller
  config.js                   Loads data/config.json
  types/
    Vector2.js                2D vector math
    Entity.js                 Base physics body: position, velocity, mass, bounce
    Player.js                 Player token: acceleration, inertia, kick charge
    Ball.js                   Ball movement and kicks
    Field.js                  Pitch geometry, goals, spawn formations
  controllers/
    KeyboardController.js     Human input -> player command
    AIController.js           Bot behaviour -> player command
    InputManager.js           Keyboard state
    AudioManager.js           Sound effects (Web Audio API)
    PhysicsSystem.js          Collisions: bodies, walls, posts, nets
    KickSystem.js             Kick range and direction
    MatchManager.js           Clock, score, goal limit, golden goal
    Renderer.js               Canvas drawing
    HUD.js                    Score bar
    MenuManager.js            Menus (main, pause, game over)
```

### Design notes

- `Player` does not know who controls it: it asks its controller for a command
  (`{ moveX, moveY, kickHeld }`). Humans and bots share the same interface.
- `MatchManager` only handles rules and communicates through callbacks (`onGoal`, `onFinish`...).
- Every tunable value lives in `data/config.json`.

## Credits

- Code, art (geometric shapes drawn with Canvas, ball favicon) and sound effects (generated with Web Audio API): own work.
- Inspired by [HaxBall](https://www.haxball.com/).
<!-- Add any downloaded assets here, e.g.: "Kick sound by Kenney (kenney.nl), CC0" -->
