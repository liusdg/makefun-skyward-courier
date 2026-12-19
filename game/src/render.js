// Drawing only: a chase camera over procedural terrain, the courier aircraft, lit instruments
// and the screens. All geometry comes from the world state; nothing is loaded from the network.

import { CAMERA, FIELD, FLIGHT, GATES, PALETTE, RUNWAY, FONT } from './config.js';
import { riverCenter, terrainHeight } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_LANDED = 'landed';
export const SCREEN_CRASHED = 'crashed';

const X_SAMPLES = [-2600, -1800, -1200, -760, -420, -180, 0, 180, 420, 760, 1200, 1800, 2600];
const GROUND_STEPS = 46;
const GROUND_DEPTH = 128;

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function font(size) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    return fonts.get(size);
  }

  function text(value, x, y, size, color, align = 'left', baseline = 'alphabetic') {
    ctx.font = font(size);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(value, x, y);
  }

  function project(state, x, y, z) {
    const plane = state.plane;
    const sin = Math.sin(plane.heading);
    const cos = Math.cos(plane.heading);
    const cameraX = plane.x - sin * CAMERA.back;
    const cameraZ = plane.z - cos * CAMERA.back;
    const dx = x - cameraX;
    const dz = z - cameraZ;
    const forward = dx * sin + dz * cos;
    if (forward < CAMERA.near) return null;
    const lateral = dx * cos - dz * sin;
    const cameraY = plane.y + CAMERA.height;
    const scale = CAMERA.focal / forward;
    return {
      x: FIELD.width / 2 + lateral * scale,
      y: FIELD.horizon - (y - cameraY) * scale,
      scale,
    };
  }

  function drawSky(state) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.horizon + 80);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.62, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.horizon + 82);

    const sunX = 984 - state.plane.heading * 220;
    const sunY = 212;
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
    glow.addColorStop(0, 'rgba(255,221,160,0.95)');
    glow.addColorStop(0.22, 'rgba(255,190,120,0.36)');
    glow.addColorStop(1, 'rgba(255,170,100,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(225,235,238,0.16)';
    for (let index = 0; index < 5; index += 1) {
      const cx = ((index * 317 - state.plane.z * 0.035) % 1500 + 1500) % 1500 - 110;
      const cy = 78 + (index % 3) * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 118, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 74, cy - 10, 66, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function terrainTone(height, band) {
    if (height > 150) return band % 2 ? PALETTE.groundHigh : '#6f8776';
    if (height > 88) return band % 2 ? '#4c6d59' : '#547761';
    return band % 2 ? PALETTE.groundNear : PALETTE.groundFar;
  }

  function drawTerrain(state) {
    for (let step = GROUND_STEPS - 1; step >= 0; step -= 1) {
      const nearZ = state.plane.z - CAMERA.back + CAMERA.near + 4 + step * GROUND_DEPTH;
      const farZ = nearZ + GROUND_DEPTH;
      for (let segment = 0; segment < X_SAMPLES.length - 1; segment += 1) {
        const xa = X_SAMPLES[segment];
        const xb = X_SAMPLES[segment + 1];
        const p1 = project(state, xa, terrainHeight(xa, nearZ), nearZ);
        const p2 = project(state, xb, terrainHeight(xb, nearZ), nearZ);
        const p3 = project(state, xb, terrainHeight(xb, farZ), farZ);
        const p4 = project(state, xa, terrainHeight(xa, farZ), farZ);
        if (!p1 || !p2 || !p3 || !p4) continue;
        const height = terrainHeight((xa + xb) / 2, (nearZ + farZ) / 2);
        ctx.fillStyle = terrainTone(height, step + segment);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.lineTo(p4.x, p4.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.strokeStyle = 'rgba(188,225,204,0.10)';
    ctx.lineWidth = 1;
    for (let z = Math.floor(state.plane.z / 250) * 250 + 250; z < state.plane.z + 4400; z += 250) {
      ctx.beginPath();
      let started = false;
      for (const x of X_SAMPLES) {
        const p = project(state, x, terrainHeight(x, z), z);
        if (!p) { started = false; continue; }
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  }

  function drawRiver(state) {
    ctx.fillStyle = 'rgba(61,134,166,0.82)';
    for (let z = state.plane.z + 110; z < state.plane.z + 4200; z += 180) {
      const next = z + 180;
      const c1 = riverCenter(z);
      const c2 = riverCenter(next);
      const points = [
        project(state, c1 - 62, terrainHeight(c1 - 62, z) + 2, z),
        project(state, c1 + 62, terrainHeight(c1 + 62, z) + 2, z),
        project(state, c2 + 62, terrainHeight(c2 + 62, next) + 2, next),
        project(state, c2 - 62, terrainHeight(c2 - 62, next) + 2, next),
      ];
      if (points.some((point) => point === null)) continue;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawRunway(state) {
    const z1 = RUNWAY.z - RUNWAY.halfLength;
    const z2 = RUNWAY.z + RUNWAY.halfLength;
    const corners = [
      project(state, RUNWAY.x - RUNWAY.halfWidth, 1, z1),
      project(state, RUNWAY.x + RUNWAY.halfWidth, 1, z1),
      project(state, RUNWAY.x + RUNWAY.halfWidth, 1, z2),
      project(state, RUNWAY.x - RUNWAY.halfWidth, 1, z2),
    ];
    if (corners.some((point) => point === null)) return;
    ctx.fillStyle = PALETTE.runway;
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (const point of corners.slice(1)) ctx.lineTo(point.x, point.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.runwayEdge;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(240,245,240,0.75)';
    ctx.lineWidth = 3;
    for (let z = z1 + 60; z < z2 - 40; z += 120) {
      const a = project(state, RUNWAY.x, 2, z);
      const b = project(state, RUNWAY.x, 2, z + 52);
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (const side of [-1, 1]) {
      const a = project(state, RUNWAY.x + side * 36, 2, z1 + 20);
      const b = project(state, RUNWAY.x + side * 36, 2, z1 + 76);
      if (!a || !b) continue;
      ctx.strokeStyle = PALETTE.runwayEdge;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  function drawGates(state) {
    for (let index = 0; index < GATES.length; index += 1) {
      const gate = GATES[index];
      const distance = gate.z - state.plane.z;
      if (distance < 30 || distance > 4200) continue;
      const center = project(state, gate.x, gate.y, gate.z);
      const foot = project(state, gate.x, terrainHeight(gate.x, gate.z), gate.z);
      if (!center) continue;
      const radius = clamp(FLIGHT.gateRadius * center.scale, 8, 460);
      const done = index < state.gateIndex;
      const color = done ? 'rgba(120,160,150,0.45)' : PALETTE.amber;
      if (foot) {
        ctx.strokeStyle = 'rgba(255,200,87,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(center.x - radius, center.y);
        ctx.lineTo(foot.x - radius * 0.12, foot.y);
        ctx.moveTo(center.x + radius, center.y);
        ctx.lineTo(foot.x + radius * 0.12, foot.y);
        ctx.stroke();
      }
      ctx.save();
      ctx.shadowColor = done ? 'transparent' : PALETTE.amber;
      ctx.shadowBlur = done ? 0 : 24;
      ctx.strokeStyle = color;
      ctx.lineWidth = done ? 2 : 5;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y, radius, radius * 0.88, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      for (let tick = 0; tick < 12; tick += 1) {
        const angle = (tick / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(center.x + Math.cos(angle) * radius * 0.86, center.y + Math.sin(angle) * radius * 0.76);
        ctx.lineTo(center.x + Math.cos(angle) * radius * 1.08, center.y + Math.sin(angle) * radius * 0.95);
        ctx.stroke();
      }
      if (!done && distance < 2600) {
        text(gate.label, center.x, center.y - radius - 18, 18, PALETTE.hud, 'center');
        text(Math.round(distance) + ' m', center.x, center.y + radius + 26, 15, PALETTE.muted, 'center');
      }
    }
  }

  function drawAircraft(state) {
    const plane = state.plane;
    ctx.save();
    ctx.translate(FIELD.width / 2, 596);
    ctx.rotate(plane.bank * 1.15);

    const exhaust = ctx.createLinearGradient(0, 54, 0, 112);
    exhaust.addColorStop(0, 'rgba(255,190,90,0.95)');
    exhaust.addColorStop(1, 'rgba(255,110,40,0)');
    ctx.fillStyle = exhaust;
    ctx.beginPath();
    ctx.moveTo(-13, 52);
    ctx.lineTo(13, 52);
    ctx.lineTo(7 + plane.throttle * 9, 116);
    ctx.lineTo(-7 - plane.throttle * 9, 116);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#18222c';
    ctx.beginPath();
    ctx.moveTo(-11, -84); ctx.lineTo(-38, 20); ctx.lineTo(-126, 62);
    ctx.lineTo(-126, 84); ctx.lineTo(-28, 62); ctx.lineTo(-13, 54);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -84); ctx.lineTo(38, 20); ctx.lineTo(126, 62);
    ctx.lineTo(126, 84); ctx.lineTo(28, 62); ctx.lineTo(13, 54);
    ctx.closePath();
    ctx.fill();

    const body = ctx.createLinearGradient(-26, 0, 26, 0);
    body.addColorStop(0, '#3f5361');
    body.addColorStop(0.5, '#d9e3e1');
    body.addColorStop(1, '#374958');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -104);
    ctx.lineTo(17, -48);
    ctx.lineTo(25, 38);
    ctx.lineTo(15, 66);
    ctx.lineTo(-15, 66);
    ctx.lineTo(-25, 38);
    ctx.lineTo(-17, -48);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1f3446';
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(11, -30);
    ctx.lineTo(8, 4);
    ctx.lineTo(-8, 4);
    ctx.lineTo(-11, -30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,230,255,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#2b3d49';
    ctx.beginPath();
    ctx.moveTo(-8, 42); ctx.lineTo(-46, 82); ctx.lineTo(-40, 91); ctx.lineTo(-5, 68); ctx.closePath();
    ctx.moveTo(8, 42); ctx.lineTo(46, 82); ctx.lineTo(40, 91); ctx.lineTo(5, 68); ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ff5f57';
    ctx.shadowColor = '#ff5f57';
    ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(-124, 73, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6ef08b';
    ctx.shadowColor = '#6ef08b';
    ctx.beginPath(); ctx.arc(124, 73, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawHorizon(state, cx, cy, radius) {
    const plane = state.plane;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(-plane.bank);
    const offset = plane.pitch * 170;
    ctx.fillStyle = '#17324e';
    ctx.fillRect(-radius, -radius * 2, radius * 2, radius * 2 + offset);
    ctx.fillStyle = '#6b5036';
    ctx.fillRect(-radius, offset, radius * 2, radius * 2);
    ctx.strokeStyle = '#dff7e8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius, offset); ctx.lineTo(radius, offset);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,245,235,0.45)';
    ctx.lineWidth = 1;
    for (let mark = -3; mark <= 3; mark += 1) {
      if (mark === 0) continue;
      const y = offset + mark * 22;
      const half = mark % 2 === 0 ? 30 : 18;
      ctx.beginPath(); ctx.moveTo(-half, y); ctx.lineTo(half, y); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#8fd6c1';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 10, cy);
    ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 34, cy);
    ctx.moveTo(cx, cy - 4); ctx.lineTo(cx, cy + 4);
    ctx.stroke();
  }

  function drawCompass(state, cx, cy, radius) {
    const degrees = (state.plane.heading * 180 / Math.PI + 360) % 360;
    ctx.strokeStyle = '#8fd6c1';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-state.plane.heading);
    for (let tick = 0; tick < 36; tick += 1) {
      const angle = tick * Math.PI / 18;
      const long = tick % 9 === 0;
      ctx.strokeStyle = long ? PALETTE.amber : 'rgba(143,214,193,0.55)';
      ctx.lineWidth = long ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.sin(angle) * (radius - (long ? 14 : 8)), -Math.cos(angle) * (radius - (long ? 14 : 8)));
      ctx.lineTo(Math.sin(angle) * radius, -Math.cos(angle) * radius);
      ctx.stroke();
    }
    ctx.restore();
    text('N', cx, cy - radius - 8, 14, PALETTE.amber, 'center');
    text(Math.round(degrees).toString().padStart(3, '0') + '°', cx, cy + 7, 22, PALETTE.hud, 'center');
  }

  function drawHud(state) {
    const plane = state.plane;
    const altitude = Math.round(plane.y);
    const speed = Math.round(plane.speed * 1.94);
    const heading = Math.round((plane.heading * 180 / Math.PI + 360) % 360);

    ctx.fillStyle = 'rgba(5,13,20,0.62)';
    ctx.fillRect(428, 18, 424, 52);
    text(`ALT ${String(altitude).padStart(4, '0')} m`, 448, 45, 20, PALETTE.hud, 'left', 'middle');
    text(`SPD ${String(speed).padStart(3, '0')} kt`, 608, 45, 20, PALETTE.hud, 'left', 'middle');
    text(`HDG ${String(heading).padStart(3, '0')}°`, 828, 45, 20, PALETTE.amber, 'right', 'middle');

    text('SKYWARD COURIER', 26, 34, 18, PALETTE.text);
    const gateLabel = state.gateIndex < GATES.length
      ? `GATE ${state.gateIndex + 1}/3 · ${GATES[state.gateIndex].label}`
      : 'FINAL · RUNWAY 09';
    text(gateLabel, 26, 62, 17, PALETTE.hud);
    text(`SCORE ${state.score}`, 26, 90, 17, PALETTE.amber);

    const barWidth = 190;
    text('FUEL', 1000, 34, 14, PALETTE.muted);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(1050, 22, barWidth, 12);
    ctx.fillStyle = state.fuel < 0.2 ? PALETTE.danger : PALETTE.hud;
    ctx.fillRect(1050, 22, barWidth * state.fuel, 12);
    text('HULL', 1000, 60, 14, PALETTE.muted);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(1050, 48, barWidth, 12);
    ctx.fillStyle = state.integrity < 40 ? PALETTE.danger : PALETTE.amber;
    ctx.fillRect(1050, 48, barWidth * state.integrity / 100, 12);

    if (state.messageTime > 0) {
      ctx.fillStyle = 'rgba(5,13,20,0.68)';
      ctx.fillRect(350, 108, 580, 40);
      text(state.message, 640, 133, 20, PALETTE.amber, 'center', 'middle');
    }

    drawHorizon(state, 164, 624, 68);
    drawCompass(state, 1110, 624, 62);

    ctx.fillStyle = 'rgba(5,13,20,0.55)';
    ctx.fillRect(246, 586, 122, 76);
    text('THR', 307, 604, 13, PALETTE.muted, 'center');
    for (let tick = 0; tick < 10; tick += 1) {
      const active = tick / 10 <= plane.throttle;
      ctx.fillStyle = active ? PALETTE.amber : 'rgba(255,255,255,0.16)';
      ctx.fillRect(258 + tick * 11, 616, 8, 32);
    }
    text(Math.round(plane.throttle * 100) + '%', 307, 668, 13, PALETTE.hud, 'center');

    ctx.fillStyle = 'rgba(5,13,20,0.55)';
    ctx.fillRect(912, 586, 136, 76);
    text('V/S', 980, 604, 13, PALETTE.muted, 'center');
    text((state.verticalSpeed >= 0 ? '+' : '') + Math.round(state.verticalSpeed) + ' m/s', 980, 636, 19, PALETTE.hud, 'center');
    text(state.lastGate || 'AWAITING FIRST GATE', 980, 662, 12, PALETTE.muted, 'center');
  }

  function drawPanel(title, lines, prompt) {
    const x = 58;
    const y = 146;
    const width = 446;
    const height = 336;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = 'rgba(143,214,193,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    text(title, x + 26, y + 66, 42, PALETTE.text);
    ctx.fillStyle = PALETTE.amber;
    ctx.fillRect(x + 26, y + 82, 92, 3);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], x + 26, y + 126 + index * 36, 18, index === 0 ? PALETTE.hud : PALETTE.muted);
    }
    text(prompt, x + 26, y + height - 32, 18, PALETTE.amber);
  }

  function drawCenteredPanel(title, lines, prompt, color) {
    const x = 318;
    const y = 216;
    const width = 644;
    const height = 288;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 72, 44, color, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 130 + index * 38, 21, PALETTE.text, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 19, PALETTE.amber, 'center');
  }

  function draw(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawSky(state);
    drawTerrain(state);
    drawRiver(state);
    drawRunway(state);
    drawGates(state);
    drawAircraft(state);
    drawHud(state);

    if (screen === SCREEN_TITLE) {
      drawPanel('Skyward Courier', [
        'Three mountain rings. One runway. A full fuel tank.',
        'A / D or mouse — bank     W / S — climb and dive',
        'Shift / Q — throttle     P — pause',
        `Best delivery score: ${best}`,
      ], 'Press Space or click to launch');
    } else if (screen === SCREEN_PAUSED) {
      drawCenteredPanel('Holding Pattern', ['The courier waits.', `Score ${state.score}`], 'Press P to resume', PALETTE.hud);
    } else if (screen === SCREEN_LANDED) {
      drawCenteredPanel('Courier Delivered', [
        `Landing bonus ${state.landingScore} · score ${state.score}`,
        `Fuel left ${Math.round(state.fuel * 100)}% · hull ${Math.round(state.integrity)}%`,
        `Best delivery score: ${best}`,
      ], 'Press Space or click to fly again', PALETTE.hud);
    } else if (screen === SCREEN_CRASHED) {
      drawCenteredPanel('Mission Lost', [
        state.message,
        `Score ${state.score} · best ${best}`,
        'Rings reward fuel; smooth approaches reward hull.',
      ], 'Press Space or click to try again', PALETTE.danger);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, project };
}
