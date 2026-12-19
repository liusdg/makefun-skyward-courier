// Screenshot scenes. Each one sets the real world state to a moment a player can reach,
// then main.js lets the ordinary renderer paint it in the browser. No image is composited.

import { GATES } from './config.js';
import { SCREEN_CRASHED, SCREEN_LANDED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  const plane = state.plane;

  if (name === 'gate') {
    plane.x = GATES[0].x - 70;
    plane.y = GATES[0].y + 34;
    plane.z = GATES[0].z - 340;
    plane.heading = 0.09;
    plane.bank = 0.32;
    plane.pitch = -0.06;
    state.gateIndex = 0;
    state.score = 240;
    state.messageTime = 0;
    return { screen: SCREEN_PLAY, best: 6900 };
  }

  if (name === 'landing') {
    plane.x = 34;
    plane.y = 78;
    plane.z = 4120;
    plane.heading = -0.035;
    plane.bank = -0.11;
    plane.pitch = -0.12;
    state.gateIndex = GATES.length;
    state.score = 4420;
    state.fuel = 0.62;
    state.integrity = 84;
    state.lastGate = 'LOW PASS CLEARED';
    state.messageTime = 0;
    return { screen: SCREEN_PLAY, best: 6900 };
  }

  if (name === 'result') {
    state.status = 'landed';
    state.gateIndex = GATES.length;
    state.score = 7350;
    state.landingScore = 3150;
    state.lastGate = 'LOW PASS CLEARED';
    state.fuel = 0.53;
    state.integrity = 92;
    state.messageTime = 0;
    plane.x = 0; plane.y = 28; plane.z = 4180; plane.heading = 0; plane.bank = 0;
    return { screen: SCREEN_LANDED, best: 7350 };
  }

  if (name === 'crash') {
    state.status = 'crashed';
    state.message = 'Controlled flight into terrain';
    state.messageTime = 0;
    state.gateIndex = 2;
    state.score = 3100;
    plane.x = -480; plane.y = 145; plane.z = 3020; plane.bank = -0.62;
    return { screen: SCREEN_CRASHED, best: 6900 };
  }

  plane.x = -160;
  plane.y = 246;
  plane.z = 680;
  plane.heading = 0.06;
  plane.bank = -0.22;
  plane.pitch = 0.04;
  plane.throttle = 0.68;
  state.score = 180;
  state.messageTime = 0;
  return { screen: SCREEN_TITLE, best: 6900 };
}
