// PETIR SENJA — dribble.js
// One job: carrying the ball by touches instead of glue. Possession
// still lives in ball.owner, but the ball itself is a physical object
// between touches: the carrier knocks it into the space his run is
// opening, it rolls and slows on the grass, then he runs onto it and
// touches again. A jog keeps the touch short and collectable; a
// sprint knocks it further ahead, where a defender who reaches the
// loose touch first can steal it and a sharp turn can leave it
// behind. Standing still, the ball settles at the carrier's feet.

const COLLECT_RADIUS = 21;
const REST_RADIUS = 56;
const LOSE_RADIUS = 88;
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
  const ty = carrier.y;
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
  // the touch and closes again at collection. The leads are short:
  // a jog touch stays within a stride of the boots, and even a
  // sprint touch is collectable without a lunge — control first,
  // ground second. Sprinting still separates clearly further.
  // Close control, console-style: small frequent touches keep the
  // ball inside one short stride at a jog, and even a sprint touch
  // stays within reach of the next stride. The carrier's speed is
  // matched, never chased — the ball is carried, not kicked ahead
  // and fetched.
  const lead = sprinting ? 100 : 50;
  // A firm correction toward the carrier's running lane pulls the
  // touch back onto his line after a cut, so a sharp turn keeps the
  // ball near instead of stranding it on the old line.
  const laneX = carrier.x + ux * 19;
  const laneY = carrier.y + uy * 19;
  const corrX = (laneX - ball.x) * 2.1;
  const corrY = (laneY - ball.y) * 2.1;
  ball.vx = ux * (speed + lead) + corrX;
  ball.vy = uy * (speed + lead) + corrY;
  ball.z = 0;
  ball.vz = 0;
  touch.cooldown = sprinting ? 0.19 : 0.14;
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
