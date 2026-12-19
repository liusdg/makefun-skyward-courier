// Flight rules and world state without any drawing: steering, fuel, damage, mountain
// collision, three gate checks and the final runway landing. step() advances one fixed tick.

import { FLIGHT, GATES, RUNWAY } from './config.js';

export const EVENT_GATE = 1;
export const EVENT_MISS = 2;
export const EVENT_DAMAGE = 4;
export const EVENT_LAND = 8;
export const EVENT_CRASH = 16;

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

function toward(current, target, rate, dt) {
  return current + (target - current) * Math.min(1, rate * dt);
}

export function terrainHeight(x, z) {
  const ridge = 96 * Math.sin(z / 430) + 74 * Math.cos(x / 310) + 44 * Math.sin((x + z) / 217);
  const corridor = Math.max(0, 1 - Math.abs(x) / 520);
  const detail = 18 * Math.sin(x / 97 + z / 141) + 11 * Math.cos(z / 63 - x / 181);
  const runwayFlat = z > RUNWAY.z - 520 && z < RUNWAY.z + 480 && Math.abs(x) < 430
    ? Math.min(1, (Math.abs(x) - 100) / 330) : 1;
  return Math.max(0, (ridge * (1 - corridor * 0.78) + detail) * runwayFlat);
}

export function riverCenter(z) {
  return 420 * Math.sin(z / 910) + 130 * Math.sin(z / 237);
}

export function createWorld() {
  const plane = { x: 0, y: 210, z: 0, heading: 0, bank: 0, pitch: 0, speed: 130, throttle: 0.55 };
  const state = {
    plane, time: 0, score: 0, fuel: 1, integrity: 100, gateIndex: 0,
    status: 'flying', message: 'Fly through the three rings, then land.', messageTime: 4,
    verticalSpeed: 0, lastGate: '', landingScore: 0,
  };

  function say(text, seconds = 3.2) {
    state.message = text;
    state.messageTime = seconds;
  }

  function reset() {
    plane.x = 0; plane.y = 210; plane.z = 0;
    plane.heading = 0; plane.bank = 0; plane.pitch = 0;
    plane.speed = 130; plane.throttle = 0.55;
    state.time = 0; state.score = 0; state.fuel = 1; state.integrity = 100;
    state.gateIndex = 0; state.status = 'flying'; state.verticalSpeed = 0;
    state.lastGate = ''; state.landingScore = 0;
    say('Fly through the three rings, then land.', 4);
  }

  function checkGates(previous) {
    if (state.gateIndex >= GATES.length) return 0;
    const gate = GATES[state.gateIndex];
    if (!(previous < gate.z && plane.z >= gate.z)) return 0;
    const fraction = (gate.z - previous) / Math.max(0.001, plane.z - previous);
    const crossX = plane.x - Math.sin(plane.heading) * plane.speed * (1 - fraction) / 60;
    const crossY = plane.y - Math.sin(plane.pitch) * plane.speed * (1 - fraction) / 60;
    const miss = Math.hypot(crossX - gate.x, crossY - gate.y) > FLIGHT.gateRadius;
    state.gateIndex += 1;
    if (miss) {
      state.integrity = Math.max(0, state.integrity - FLIGHT.missDamage);
      state.lastGate = gate.label + ' MISSED';
      say(gate.label + ' missed — integrity -' + FLIGHT.missDamage, 3.4);
      return EVENT_MISS;
    }
    state.score += FLIGHT.gateScore;
    state.fuel = Math.min(1, state.fuel + FLIGHT.gateFuelBonus);
    state.lastGate = gate.label + ' CLEARED';
    say(gate.label + ' cleared — +' + FLIGHT.gateScore, 3.2);
    return EVENT_GATE;
  }

  function checkRunway() {
    if (state.gateIndex < GATES.length) return 0;
    const relativeX = plane.x - RUNWAY.x;
    const relativeZ = plane.z - RUNWAY.z;
    if (Math.abs(relativeZ) > RUNWAY.halfLength || Math.abs(relativeX) > RUNWAY.halfWidth + 24) {
      if (relativeZ > RUNWAY.halfLength) {
        state.status = 'crashed';
        say('Overshot the runway — mission failed', 6);
        return EVENT_CRASH;
      }
      return 0;
    }
    const aligned = Math.abs(plane.heading - RUNWAY.heading) < 0.12;
    const onGround = plane.y <= terrainHeight(plane.x, plane.z) + FLIGHT.terrainClearance + 6;
    const gentle = Math.abs(state.verticalSpeed) < 26 && plane.speed < 128;
    if (aligned && onGround && gentle) {
      state.status = 'landed';
      state.landingScore = Math.round(2400 + state.fuel * 1800 + state.integrity * 12);
      state.score += state.landingScore;
      say('Courier delivered — clean landing! +' + state.landingScore, 8);
      return EVENT_LAND;
    }
    state.status = 'crashed';
    say('Hard landing — airframe lost', 6);
    return EVENT_CRASH;
  }

  function step(dt, control) {
    if (state.status !== 'flying') return 0;
    let events = 0;
    const previousZ = plane.z;
    state.time += dt;
    state.messageTime = Math.max(0, state.messageTime - dt);

    plane.throttle = clamp(plane.throttle + control.throttle * FLIGHT.throttleRate * dt, 0.32, 1);
    plane.speed = FLIGHT.minSpeed + plane.throttle * (FLIGHT.maxSpeed - FLIGHT.minSpeed);
    plane.bank = toward(plane.bank, control.bank * 0.92, FLIGHT.bankResponse, dt);
    plane.pitch = toward(plane.pitch, control.pitch * 0.34, FLIGHT.pitchResponse, dt);
    plane.heading += plane.bank * FLIGHT.headingGain * dt;
    if (plane.heading > Math.PI) plane.heading -= Math.PI * 2;
    if (plane.heading < -Math.PI) plane.heading += Math.PI * 2;

    const previousY = plane.y;
    plane.x += Math.sin(plane.heading) * plane.speed * dt;
    plane.z += Math.cos(plane.heading) * plane.speed * dt;
    state.verticalSpeed = (Math.sin(plane.pitch) * FLIGHT.climbGain * plane.speed + (plane.throttle - 0.55) * 16);
    plane.y = clamp(plane.y + state.verticalSpeed * dt, 8, FLIGHT.maxAltitude);
    if (plane.y === FLIGHT.maxAltitude && previousY === FLIGHT.maxAltitude) state.verticalSpeed = 0;

    const burn = FLIGHT.fuelIdle + plane.throttle * FLIGHT.fuelThrottle +
      Math.max(0, plane.pitch) * FLIGHT.fuelClimb;
    state.fuel = Math.max(0, state.fuel - burn * dt / 100);
    if (state.fuel <= 0) {
      state.status = 'crashed';
      say('Fuel exhausted — glider down', 6);
      return EVENT_CRASH;
    }

    events |= checkGates(previousZ);
    if (state.status !== 'flying') return events;
    if (plane.y < terrainHeight(plane.x, plane.z) + FLIGHT.terrainClearance) {
      state.integrity = 0;
      state.status = 'crashed';
      say('Controlled flight into terrain', 6);
      return events | EVENT_CRASH;
    }
    events |= checkRunway();
    return events;
  }

  reset();
  return { state, reset, step, say, terrainHeight, riverCenter };
}
