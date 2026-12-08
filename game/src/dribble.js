// PETIR SENJA — dribble.js
// One job: carrying the ball by touches instead of glue. Possession
// still lives in ball.owner, but the ball itself is a physical object
// between touches: the carrier knocks it into the space his run is
// opening, it rolls and slows on the grass, then he runs onto it and
// touches again. A jog keeps the touch short and collectable; a
// sprint knocks it further ahead, where a defender who reaches the
// loose touch first can steal it and a sharp turn can leave it
// behind. Standing still, the ball settles at the carrier's feet.

const COLLECT_RADIUS = 31;
const REST_RADIUS = 58;
const LOSE_RADIUS = 118;
const STILL_SPEED = 26;

export function ballWithinReach(ball, carrier, reach = 52) {
  return !!carrier
    && Math.hypot(ball.x - carrier.x, ball.y - carrier.y) <= reach;
}

function touchState(ball, carrier) {
  if (!ball.touch || ball.touch.carrier !== carrier) {
    ball.touch = {
      carrier,
      cooldown: 0,
      count: 0,
      separation: Math.hypot(ball.x - carrier.x, ball.y - carrier.y),
      peakSeparation: 0,
      lastLead: 0,
      sprinting: false,
    };
  }
  return ball.touch;
}

// Claim possession without teleporting the ball to the feet. A pass
// arriving at pace is cushioned, not caught dead; the next touch is
// allowed almost immediately so receiving and turning feels joined.
export function claimBall(ball, carrier, cushion = 0.28) {
  ball.owner = carrier;
  ball.lastTouch = carrier.team;
  ball.specialShot = false;
  ball.vx *= cushion;
  ball.vy *= cushion;
  ball.touch = {
    carrier,
    cooldown: 0.04,
    count: 0,
    separation: Math.hypot(ball.x - carrier.x, ball.y - carrier.y),
    peakSeparation: 0,
    lastLead: 0,
    sprinting: false,
  };
  return ball.touch;
}

export function releaseBall(ball) {
  ball.owner = null;
  ball.touch = null;
}

function settleAtFeet(ball, carrier, dt) {
  const tx = carrier.x + carrier.face * 19;
  const ty = carrier.y + 8;
  const blend = 1 - Math.exp(-11 * dt);
  ball.x += (tx - ball.x) * blend;
  ball.y += (ty - ball.y) * blend;
  ball.vx = carrier.vx;
  ball.vy = carrier.vy;
  ball.z = 0;
  ball.vz = 0;
}

function knockAhead(ball, carrier, touch, speed) {
  const ux = carrier.vx / speed;
  const uy = carrier.vy / speed;
  const sprinting = speed > 205;
  // Lead is relative speed, not a fixed teleport distance. Friction
  // eats it while the carrier runs on, so the visible gap opens after
  // the touch and closes again at collection. Sprinting buys ground
  // with a longer, riskier touch.
  const lead = sprinting ? 286 : 176;
  // A small correction toward the carrier's running lane keeps a
  // diagonal touch from drifting sideways forever, while preserving
  // the lag when he cuts sharply across the ball's old line.
  const laneX = carrier.x + ux * 24;
  const laneY = carrier.y + uy * 8;
  const corrX = (laneX - ball.x) * 0.9;
  const corrY = (laneY - ball.y) * 0.9;
  ball.vx = ux * (speed + lead) + corrX;
  ball.vy = uy * (speed + lead) + corrY;
  ball.z = 0;
  ball.vz = 0;
  touch.cooldown = sprinting ? 0.34 : 0.27;
  touch.count += 1;
  touch.lastLead = lead;
  touch.sprinting = sprinting;
  touch.peakSeparation = Math.max(
    touch.peakSeparation,
    Math.hypot(ball.x - carrier.x, ball.y - carrier.y),
  );
}

// Advance the touch cycle after player movement and ball physics.
// Returns the carrier/ball separation for debug and AI decisions.
export function updateTouchDribble(state, dt) {
  const { ball } = state;
  const carrier = ball.owner;
  if (!carrier) {
    ball.touch = null;
    return null;
  }
  const touch = touchState(ball, carrier);
  touch.cooldown = Math.max(0, touch.cooldown - dt);
  let separation = Math.hypot(ball.x - carrier.x, ball.y - carrier.y);
  touch.separation = separation;
  touch.peakSeparation = Math.max(touch.peakSeparation, separation);

  // An overhit sprint touch or a hard cut can genuinely lose the
  // ball. Possession ends instead of the ball rubber-banding back.
  if (separation > LOSE_RADIUS) {
    releaseBall(ball);
    return separation;
  }

  const speed = Math.hypot(carrier.vx, carrier.vy);
  if (speed < STILL_SPEED) {
    if (separation <= REST_RADIUS) settleAtFeet(ball, carrier, dt);
    separation = Math.hypot(ball.x - carrier.x, ball.y - carrier.y);
    touch.separation = separation;
    return separation;
  }

  // Collect only when the carrier has actually run onto the ball.
  // Between collections this function deliberately does not move the
  // ball at all: updateBall's friction owns it.
  if (separation <= COLLECT_RADIUS && touch.cooldown <= 0) {
    knockAhead(ball, carrier, touch, speed);
  }
  return separation;
}

export function dribbleDebug(ball) {
  if (!ball.owner || !ball.touch) return null;
  return {
    carrier: ball.owner.name,
    separation: Math.round(ball.touch.separation),
    peakSeparation: Math.round(ball.touch.peakSeparation),
    touches: ball.touch.count,
    lastLead: ball.touch.lastLead,
    sprinting: ball.touch.sprinting,
  };
}
