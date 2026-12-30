// VIEL visual engine. See credits.txt for the underlying surface data.
// Coordinates in world units (Y up). All pointer coordinates are CSS pixels.
const tau = Math.PI * 2, { sin, cos, pow, sqrt, abs, exp, min, max, floor } = Math;
function random(seed) {
  return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
}
function clamp(x, a = 0, b = 1) {
  return x < a ? a : x > b ? b : x;
}
function ease(t) {
  return t * t * t * (t * (6 * t - 15) + 10);
}
function renderer(el) {
  const gl = el.getContext("webgl", { alpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat:true, powerPreference: "low-power", premultipliedAlpha: true });
  if (gl) {
    const program = gl.createProgram();
    const compile = (type, code) => {
      let s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) || "Shader error");
      gl.attachShader(program, s);
      gl.deleteShader(s);
    };
    compile(gl.VERTEX_SHADER, `
   attribute vec3 position;
   attribute vec3 brightness;
   uniform vec3 frame;
   varying vec3 light;
   void main(){
    gl_Position=vec4(position.xy*frame.xy+vec2(-1.,1.),0.,1.);
    gl_PointSize=max(1.1,position.z*frame.z);
    light=brightness;
   }`);
    compile(gl.FRAGMENT_SHADER, `
   precision mediump float;
   varying vec3 light;
   void main(){
    vec2 p=gl_PointCoord-vec2(0.5);
    float f=dot(p,p);
    float falloff=exp(-18.*f)*1.18;
    vec3 col=light*falloff;
    gl_FragColor=vec4(col,0.);
   }`);
    gl.linkProgram(program);
    gl.useProgram(program);
    const v = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, v);
    for (const [name, offset] of [["position", 0], ["brightness", 12]]) {
      let loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 24, offset);
    }
    const frame = gl.getUniformLocation(program, "frame");
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    return { accelerated:true, draw: (points, n, w, h, d) => {
      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(frame, 2 / w, -2 / h, d);
      gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, n);
    }, clean: () => {
      gl.deleteBuffer(v);
      gl.deleteProgram(program);
    } };
  }
  const ctx = el.getContext("2d", { alpha: false });
  let im;
  return { draw: (pts, n, w, h, d) => {
    const W = el.width, H = el.height;
    if (!im || im.width !== W || im.height !== H) im = ctx.createImageData(W, H);
    const data = im.data;
    new Uint32Array(data.buffer).fill(4278190080);
    for (let i = 0; i < n * 6; i += 6) {
      const x = pts[i] * d, y = pts[i + 1] * d, sz = max(1.1, pts[i + 2] * d);
      if (x < sz || x > W - sz || y < sz || y > H - sz) continue;
      const scale = 18 / (sz * sz);
      for (let yy = floor(y - 0.5 * sz); yy <= y + sz * 0.5; yy++) {
        const dy = yy + 0.5 - y;
        for (let xx = floor(x - 0.5 * sz); xx <= x + sz * 0.5; xx++) {
          const dx = xx + 0.5 - x, b = (xx + yy * W) * 4, t = max(0, 1 - (dx * dx + dy * dy) * scale * 0.35);
          const s = 270 * t * t;
          data[b] += pts[i + 3] * s;
          data[b + 1] += pts[i + 4] * s;
          data[b + 2] += pts[i + 5] * s;
        }
      }
    }
    ctx.putImageData(im, 0, 0);
  }, clean: () => {
  } };
}
function shapes(bin, N) {
  const rand = random(8654), gauss = () => rand() + rand() + rand() - 1.5;
  const p = Array.from({ length: 5 }, () => new Float32Array(N * 3)), normals = new Float32Array(N * 3), light = new Float32Array(N), seed = new Float32Array(N), tint = new Float32Array(N);
  const view = new DataView(bin);
  for (let i = 0, k = 0; i < N; i++, k += 3) {
    for (let j = 0; j < 3; j++) {
      p[0][k + j] = view.getInt16(i * 10 + j * 2, true) / 300;
      normals[k + j] = view.getInt8(i * 10 + j + 6) / 126;
    }
    light[i] = view.getUint8(i * 10 + 9) / 255;
    seed[i] = rand();
    tint[i] = rand();
    let r = pow(rand(), 1.07) * 120, a = i % 3 * tau / 3 + Math.log(1 + r / 18) * 2.8 + gauss() * (0.19 + 4 / (2 + r));
    if (i % 5 === 0) a += gauss() * 1.7;
    const x = cos(a) * r, y = sin(a) * r * 0.49 + gauss() * (3 + 6 * exp(-r * 0.12));
    p[1][k] = x * 0.973 - y * 0.23;
    p[1][k + 1] = y * 0.973 + x * 0.23;
    p[1][k + 2] = sin(a) * r * 0.83;
    const rung = i % 6 === 0;
    let t = rung ? Math.round(rand() * 62) / 62 : rand();
    a = t * tau * 2.38 + i % 2 * Math.PI;
    r = rung ? (rand() - 0.5) * 64 : 32 + gauss() * 4;
    let side = sin(a) * r + gauss() * 1.95, len = (t - 0.5) * 214 + gauss() * 1.8;
    p[2][k] = len * 0.921 - side * 0.39;
    p[2][k + 1] = len * 0.39 + side * 0.921;
    p[2][k + 2] = cos(a) * r + gauss() * 2.25;
    a = rand() * tau;
    if (i % 8 < 5) {
      const u = rand() * 2 - 1, q = sqrt(1 - u * u);
      r = 48 + gauss() * 1.8 + 2 * sin(6 * a + 13 * u) * cos(4 * a - 14 * u);
      if (i % 14 === 0) r *= rand();
      p[3][k] = r * q * cos(a);
      p[3][k + 1] = r * u;
      p[3][k + 2] = r * q * sin(a);
    } else {
      r = 72 + gauss() * 2.8 + (i % 8 - 6) * 4;
      let b = i % 8 === 5 ? 0.46 : i % 8 === 6 ? -1 : 0.98, offset = sin(a) * r * 0.35;
      p[3][k] = cos(b) * r * cos(a) - sin(b) * offset;
      p[3][k + 1] = sin(b) * r * cos(a) + cos(b) * offset;
      p[3][k + 2] = r * sin(a) * 0.934;
    }
    a = rand() * tau;
    r = 36 + pow(rand(), 1.8) * 86;
    let dx = cos(a) * r, dy = sin(a) * r * 0.155 + gauss() * 1.35, dz = -sin(a) * r;
    if (dz < 0) {
      const lift = exp(-dx * dx / (1850 + r * 6)) * 34, sign = i % 6 === 0 ? -1 : 1;
      dy = sign * (dy + lift * (0.83 + 0.35 * pow(36 / r, 4)));
    }
    if (i % 5 === 0) {
      r = 34 + gauss() * 1.1;
      dx = cos(a) * r;
      dy = sin(a) * r;
      dz = 0;
    }
    p[4][k] = dx * 0.981 - dy * 0.19;
    p[4][k + 1] = dy * 0.981 + dx * 0.19;
    p[4][k + 2] = dz;
  }
  return { p, normals, light, seed, tint };
}
const duration = 518 / 30;
const chapters = [2.34, 5.66, 9.05, 12.17, 15.94];
const changes = [[3.18, 4.7], [6.5, 8.08], [9.81, 11.44], [13.04, 14.73]];
const track = [
  [0, 1.75, 0.79, 0.16, -0.27, 1.04, 0],
  [0.49, 1.86, 0.77, 0.18, -0.25, 1.15, 0.01],
  [0.94, 2.51, 0.69, 0.22, -0.18, 0.94, 0.32],
  [1.23, 2.72, 0.61, 0.25, -0.13, 0.39, 0.76],
  [1.52, 1.46, 0.34, 0.22, -0.02, 0.025, 0.18],
  [1.88, 1.036, 0.19, 0.136, 0.031, 0, 0],
  [2.14, 1.033, 0.18, 0.13, 0.031, 0, 0],
  [2.54, 1.033, 0.18, 0.13, 0.031, 0, 0],
  [2.98, 1.06, 0.015, 0.129, 0.04, 0, 0],
  [3.18, 1.15, -0.13, 0.13, 0.02, 0, 0.048],
  [3.51, 1.85, -0.49, 0.14, -0.17, 0.12, 0.41],
  [3.89, 2.48, -0.85, 0.235, -0.35, 0.91, 0.86],
  [4.11, 2.27, -0.72, 0.21, -0.26, 0.97, 0.77],
  [4.45, 1.65, -0.34, 0.13, -0.15, 0.25, 0.28],
  [4.7, 1.38, -0.19, 0.09, -0.11, 0, 0.03],
  [5.26, 1.14, -0.053, 0.065, -0.063, 0, 0],
  [5.49, 1.12, -0.024, 0.051, -0.045, 0, 0],
  [5.83, 1.12, -0.024, 0.051, -0.045, 0, 0],
  [6.3, 1.24, 0.13, 0.145, -0.11, 0, 0],
  [6.5, 1.38, 0.23, 0.23, -0.16, 0, 0.04],
  [6.9, 2.25, 0.61, 0.33, -0.33, 0.29, 0.46],
  [7.25, 2.63, 1.11, 0.49, -0.53, 0.84, 0.9],
  [7.46, 2.32, 1.33, 0.48, -0.59, 0.79, 0.67],
  [7.81, 1.74, 1.53, 0.408, -0.5, 0.18, 0.22],
  [8.08, 1.57, 1.31, 0.35, -0.34, 0, 0.04],
  [8.51, 1.14, 0.43, 0.12, -0.045, 0, 0],
  [8.88, 1.055, 0.22, 0.048, -0.028, 0, 0],
  [9.22, 1.055, 0.22, 0.048, -0.028, 0, 0],
  [9.62, 1.135, 0.031, -0.024, -0.04, 0, 0],
  [9.81, 1.27, -0.15, -0.085, 0.052, 0, 0.05],
  [10.18, 1.96, -0.66, 0.11, 0.21, 0.24, 0.48],
  [10.56, 2.64, -1.23, 0.37, 0.31, 0.88, 0.89],
  [10.78, 2.27, -1.12, 0.41, 0.27, 0.83, 0.68],
  [11.15, 1.75, -0.72, 0.32, 0.19, 0.23, 0.25],
  [11.44, 1.33, -0.46, 0.28, 0.11, 0, 0.02],
  [11.96, 1.08, -0.23, 0.15, -0.01, 0, 0],
  [12.38, 1.08, -0.23, 0.15, -0.01, 0, 0],
  [12.86, 1.21, 0.04, 0.24, -0.16, 0, 0],
  [13.04, 1.39, 0.22, 0.3, -0.18, 0, 0.06],
  [13.4, 2.5, 0.65, 0.32, -0.4, 0.29, 0.53],
  [13.84, 3.03, 0.75, 0.27, -0.42, 1.02, 0.95],
  [14.05, 2.85, 0.49, 0.16, -0.34, 1.12, 0.69],
  [14.39, 2.06, 0.125, 0.059, -0.22, 0.37, 0.22],
  [14.73, 1.51, 0.057, 0.04, -0.19, 0.025, 0.016],
  [15.28, 1.16, 0.029, 2e-3, -0.13, 0, 0],
  [15.71, 1.062, 0, -0.01, -0.113, 0, 0],
  [16.17, 1.062, 0, -0.01, -0.113, 0, 0],
  [16.81, 1.027, 0.031, 9e-3, -0.05, 0, 0],
  [duration, 1, 0, 0.032, 0, 0, 0]
];
function camera(time) {
  const t = clamp(time, 0, duration);
  let i = 0;
  while (i < track.length - 2 && track[i + 1][0] <= t) i++;
  const a = track[i], b = track[i + 1], u = (t - a[0]) / (b[0] - a[0]);
  const velocity = (n, k) => {
    if (n === 0 || n === track.length - 1) return 0;
    const x = track[n - 1], y = track[n], z = track[n + 1];
    const l = (y[k] - x[k]) / (y[0] - x[0]), r = (z[k] - y[k]) / (z[0] - y[0]);
    return l * r <= 0 ? 0 : 2 * l * r / (l + r);
  };
  let start = 0, end = 0, mix = 0;
  for (const [lo, hi] of changes) {
    if (t < lo) break;
    if (t < hi) {
      end = start + 1;
      mix = ease((t - lo) / (hi - lo));
      break;
    }
    start++;
    end = start;
  }
  const frame = [t, start, end, mix];
  for (let k = 1; k < a.length; k++) {
    const m0 = velocity(i, k), m1 = velocity(i + 1, k);
    frame.push(a[k] + (b[k] - a[k]) * u * u * (3 - 2 * u) + (b[0] - a[0]) * u * (1 - u) * ((1 - u) * m0 - u * m1));
  }
  return frame;
}
function beacon(c, x, y, size, color = "61,153,255", intensity = 1) {
  const fill = c.createRadialGradient(x, y, 0, x, y, size);
  fill.addColorStop(0, "rgba(248,254,255," + intensity + ")");
  fill.addColorStop(0.072, "rgba(218,245,255," + 0.87 * intensity + ")");
  fill.addColorStop(0.19, "rgba(" + color + "," + 0.52 * intensity + ")");
  fill.addColorStop(0.48, "rgba(" + color + "," + 0.16 * intensity + ")");
  fill.addColorStop(1, "rgba(" + color + ",0)");
  c.fillStyle = fill;
  c.fillRect(x - size, y - size, size * 2, size * 2);
}
function gyroscope(c, x, y, r, time) {
  if (r < 1) return;
  c.save();
  c.translate(x, y);
  const fade = clamp((r - 1) / 26);
  c.globalAlpha = fade;
  const halo = c.createRadialGradient(0, 0, 0, 0, 0, 2.08 * r);
  halo.addColorStop(0, "rgba(30,58,97,.93)");
  halo.addColorStop(0.45, "rgba(10,22,46,.83)");
  halo.addColorStop(0.58, "rgba(10,32,70,.44)");
  halo.addColorStop(1, "rgba(20,70,135,0)");
  c.fillStyle = halo;
  c.fillRect(-2.1 * r, -2.1 * r, 4.2 * r, 4.2 * r);
  beacon(c, 0, 0, 1.9 * r, "72,144,246", 0.74);
  const strips = [];
  const steel = (v, blue = 1) => "rgb(" + floor(min(255, v * 0.87)) + "," + floor(min(255, v * 0.98 + blue * 7)) + "," + floor(min(255, v + blue * 22)) + ")";
  const sectors = 120;
  const glints = [];
  for (let k = 0; k < 3; k++) {
    const a = [-0.66, 0.35, 1.11][k] + time * [0.46, -0.51, 0.33][k] + 0.19 * sin(time * 1.29 + k);
    const b = [1.04, -1.07, 0.55][k] + time * [1.04, 1.69, -2.28][k];
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    const R = 1 - k * 0.171, dr = [0.054, 0.05, 0.042][k], width = [0.171, 0.148, 0.121][k];
    const spin = time * (k === 1 ? -0.83 : 0.72) + k * 1.75;
    let last = [];
    let top = [0, 0, 0], best = 0;
    for (let i = 0; i <= sectors; i++) {
      let project = function(rad, offset) {
        const Z = rad * nz + offset * cb;
        const mag = r / (1 - 0.142 * Z);
        return [mag * (rad * nx + offset * sa * sb), mag * (rad * ny - offset * ca * sb), Z];
      };
      const angle = i * tau / sectors + spin, cu = cos(angle), su = sin(angle);
      const nx = cu * ca - su * sa * cb, ny = cu * sa + su * ca * cb, nz = su * sb;
      const slice = [project(R, -width * 0.5), project(R, width * 0.5), project(R - dr, -width * 0.5), project(R - dr, width * 0.5)];
      if (i) {
        const side = nz > 0.142 * R;
        const dot = (nx * -0.55 - ny * 0.71 + nz * 0.43) * (side ? 1 : -1);
        const shine = pow(max(0, dot), 22) + 0.95 * pow(max(0, -dot), 30) + 0.52 * pow(abs(sin(3 * angle - spin * 3 + 0.5 * b)), 12);
        const light = clamp(0.32 + 0.24 * dot + 0.2 * sin(5 * (angle - spin) - a + b) + 0.24 * nz + shine * 0.78);
        strips.push({ v: last, w: slice, depth: nz * (R - dr * 0.5), light, shine, side, cap: cb >= 0, i, k });
        if (shine * (0.9 + nz) > best) {
          best = shine * (0.9 + nz);
          top = slice[cb >= 0 ? 1 : 0];
        }
      }
      last = slice;
    }
    glints.push([top[0], top[1], best]);
  }
  strips.sort((a, b) => a.depth - b.depth);
  const quad = (a, b, d, e, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.lineTo(d[0], d[1]);
    c.lineTo(e[0], e[1]);
    c.closePath();
    c.fill();
  };
  const line = (a, b, th, color) => {
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.lineWidth = max(0.46, th * r);
    c.strokeStyle = color;
    c.stroke();
  };
  const between = (a, b, u) => [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]), 0];
  c.lineCap = "round";
  for (const { v, w, light, shine, side, cap, i, k, depth } of strips) {
    const n = side ? 0 : 2, z = cap ? 1 : 0, base = 25 + light * (side ? 169 : 106);
    const a = v[n], b = w[n], d = w[n + 1], e = v[n + 1];
    quad(a, b, d, e, steel(base + 20 * shine));
    line(a, e, 4e-3, steel(base + 6));
    const slot = i % 6;
    if (slot <= 3) {
      const m = slot === 0 ? 0.22 : 0, h = slot === 3 ? 0.78 : 1;
      const p = between(a, b, m), q = between(a, b, h), s = between(e, d, m), t = between(e, d, h);
      const plate = slot === 1 || slot === 2;
      quad(between(p, s, 0.16), between(q, t, 0.16), between(q, t, 0.84), between(p, s, 0.84), steel((plate ? 6 : 16) + light * 29 + shine * 69, k === 2 ? 2 : 0.65));
      if (slot === 0) line(between(p, s, 0.16), between(p, s, 0.84), 5e-3, "#adc9e6");
      if (slot === 2) {
        const p0 = between(p, s, 0.51), p1 = between(q, t, 0.51);
        line(p0, p1, 0.013, steel(69 + light * 153, 2.2));
      }
    }
    quad(v[z], w[z], w[z + 2], v[z + 2], steel(42 + light * 137 + shine * 80));
    line(v[z + 2], w[z + 2], 8e-3, steel(87 + light * 152 + shine * 100, 1.36));
    line(a, b, 0.011, steel(125 + light * 131 + shine * 56));
    line(e, d, 0.01, steel(98 + light * 152 + shine * 46));
    if (depth > 0 && i % 12 === 4) line(between(a, e, 0.25), between(a, e, 0.74), 0.01, "#e1faff");
  }
  c.globalCompositeOperation = "lighter";
  for (const [gx, gy, power] of glints) {
    const f = clamp(power * 0.57);
    beacon(c, gx, gy, r * 0.22, "140,202,255", f);
    c.strokeStyle = "rgba(212,239,255," + f * 0.7 + ")";
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(gx - r * 0.081, gy);
    c.lineTo(gx + r * 0.081, gy);
    c.moveTo(gx, gy - r * 0.041);
    c.lineTo(gx, gy + r * 0.041);
    c.stroke();
  }
  beacon(c, 0, 0, r * (0.27 + 0.064 * cos(time * 6)), "106,197,255", 0.9);
  c.restore();
}
function startSpace(parent, state, packet, onTick, onDrag) {
  const points = parent.querySelector(".points"), effects = parent.querySelector(".effects"), stage = parent.querySelector(".skyTouch");
  const onZoom = (n) => state.zoom = n;
  const rings = parent.querySelector(".rings");
  const metal = rings.getContext("2d");
  const ctx = effects.getContext("2d"), paint = renderer(points);
  const buf = document.createElement("canvas"), blur = buf.getContext("2d");
  const bloom = document.createElement("canvas"), soft = bloom.getContext("2d");
  let ridges = new Int16Array();
  const ctrl = new AbortController();
  if(!navigator.connection?.saveData&&innerWidth>=1024&&navigator.hardwareConcurrency>=6)void fetch(new URL("gyri.bin", import.meta.url), { signal: ctrl.signal }).then((r) => r.ok ? r.arrayBuffer() : new ArrayBuffer(0)).then((b) => {
    ridges = new Int16Array(b);
    dirty = true;
  }).catch(() => {
  });
  // Each point has 10 bytes. Sample across the full surface on smaller devices.
  const lite=!paint.accelerated || matchMedia('(pointer:coarse)').matches || innerWidth<780 || navigator.hardwareConcurrency<5;
  const perPoint=lite?6:3;
  if(perPoint>1){
    const n=Math.floor(packet.byteLength/(10*perPoint)),a=new Uint8Array(packet),small=new Uint8Array(n*10);
    for(let i=0;i<n;i++){const k=i*perPoint*10;small.set(a.subarray(k,k+10),i*10)}
    packet=small.buffer;
  }
  const width = packet.byteLength / 10, { p, normals, light, seed, tint } = shapes(packet, width);
  const drawData = new Float32Array(width * 6), src = new Float32Array(width * 3);
  const lum = new Float32Array(width);
  let w = 0, h = 0, hh = 0, cy = 0, cx = 0, px = 1, s = 0, dirty = true, down = false, ignoreClick = false, clickX = 0, clickY = 0;
  let turn = 0, tilt = 0, vturn = 0, vtilt = 0, prevReset = state.reset, prevSpin = state.spin;
  let stageMode = 0, oldMode = 0, last = 0, blend = 1, birth = 0, split = 0, lastBorn = state.born;
  let clock = 0, at = 0, frame = 0, lastTick = -1, demo = false, wasPaused = false, prevZoom = 0, packed = state.density;
  let zoom = state.zoom, pxTarget = 0, pyTarget = 0, hoverX = 0, hoverY = 0, prevActive = state.active;
  let renderCost = 0, drawnAt = 0, economy = lite;
  let lastTouch = 0, prevN = 0, hasRings = false, settling = 0, visible = true;
  const drag = new Map();
  const io = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) { dirty = true; wake(); }
    else suspend();
  });
  io.observe(parent);
  const coarse = matchMedia("(pointer:coarse)").matches;
  function resize() {
    w = parent.clientWidth;
    h = parent.clientHeight;
    hh = stage.clientHeight;
    if (!w || !h) return;
    cx = w * 0.5;
    cy = h * 0.5;
    s = min(w / 252, h / 212);
    // Bound the combined cost of the particle surface, rings and effects on HiDPI screens.
    px = min(devicePixelRatio || 1, coarse ? 1.15 : 1.3, sqrt((economy?450000:1060000)/(w*h)));
    for (const canvas of [points, effects, rings]) {
      canvas.width = Math.round(w * px);
      canvas.height = Math.round(h * px);
    }
    metal.setTransform(px, 0, 0, px, 0, 0);
    ctx.setTransform(px, 0, 0, px, 0, 0);
    bloom.width = buf.width = Math.round(w / (economy?5:3.2));
    bloom.height = buf.height = Math.round(h / (economy?5:3.2));
    dirty = true;
    wake();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(parent);
  ro.observe(stage);
  function pinch() {
    const a = Array.from(drag.values());
    return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
  }
  stage.onpointerdown = (e) => {
    if (e.button !== 0) return;
    stage.setPointerCapture(e.pointerId);
    drag.set(e.pointerId, [e.clientX, e.clientY]);
    clickX = e.clientX;
    clickY = e.clientY;
    down = true;
    ignoreClick = drag.size > 1;
    vturn = 0;
    vtilt = 0;
    lastTouch = clock;
    if (drag.size === 2) onDrag();
  };
  stage.onpointermove = (e) => {
    const pos = drag.get(e.pointerId);
    if (!pos) {
      const rect = parent.getBoundingClientRect();
      pxTarget = (e.clientX - rect.x) / w - 0.5;
      pyTarget = (e.clientY - rect.y) / h - 0.5;
      
      return;
    }
    if (!ignoreClick && Math.hypot(clickX - e.clientX, clickY - e.clientY) > 4) {
      ignoreClick = true;
      onDrag();
    }
    const dist = drag.size === 2 ? pinch() : 0, x = e.clientX - pos[0], y = e.clientY - pos[1];
    drag.set(e.pointerId, [e.clientX, e.clientY]);
    lastTouch = clock;
    if (dist > 5) onZoom(clamp(state.zoom * pinch() / dist, 0.5, 3));
    else if (ignoreClick) {
      const delta = 3.9 / min(w, hh);
      turn += x * delta;
      tilt = clamp(tilt + y * delta, -1.57, 1.57);
      vturn = clamp(x * delta, -0.07, 0.07);
      vtilt = clamp(y * delta, -0.07, 0.07);
    }
    dirty = true;
  };
  stage.onpointerup = stage.onpointercancel = (e) => {
    drag.delete(e.pointerId);
    down = drag.size > 0;
    if (!ignoreClick && e.type === "pointerup") {
      stage.dispatchEvent(new Event("playtoggle"));
    }
    lastTouch = clock;
  };
  stage.onpointerleave = () => {
    pxTarget = 0;
    pyTarget = 0;
  };
  const wheel = (e) => {
    if (!state.focus || !state.tour) return;
    e.preventDefault();
    onZoom(clamp(state.zoom * Math.exp(-e.deltaY * 13e-4), 0.5, 3));
    dirty = true;
  };
  stage.addEventListener("wheel", wheel, { passive: false });
  function tick(stamp) {
    frame = 0;
    if (!w || !h || document.hidden || !visible || state.hidden) {
      last = 0;
      return;
    }
    wake();
    if(drawnAt){
      renderCost=renderCost*.84+.16*Math.min(80,Math.max(0,performance.now()-drawnAt-16));drawnAt=0;
    }
    // Avoid repeated quality changes. Step down once if frames consistently run late.
    if(!economy && renderCost>38){economy=true;resize()}
    const elapsed = last ? (stamp - last) / 1e3 : 0;
    if (last && elapsed < 0.94 / (coarse||renderCost>26 ? 30 : 60)) return;
    const dt = min(0.26, elapsed);
    last = stamp;
    if (state.tour === 0 && demo) {
      settling = at >= duration - 1e-3 && state.mode === 4 && state.motion ? 1 : 0;
      if (settling) clock = 0;
      demo = false;
      dirty = true;
      const frameAtExit = camera(at);
      oldMode = stageMode = state.focus ? state.mode : frameAtExit[frameAtExit[3] < 0.5 ? 1 : 2];
      blend = 1;
      turn = 0;
      tilt = 0;
      vturn = vtilt = 0;
    } else if (settling > 0) {
      settling = max(0, settling - dt / 0.78);
      dirty = true;
    }
    if (state.tour > 0 && !demo) {
      settling = 0;
      at = 0;
      lastTick = -1;
      demo = true;
      turn = 0;
      tilt = 0;
      dirty = true;
    }
    const paused = state.tour === 2;
    if (state.motion && !paused || state.tour === 1) clock += dt;
    if (state.tour === 1) {
      at = min(duration, at + elapsed * state.rate);
      dirty = true;
    }
    if (state.reset !== prevReset) {
      prevReset = state.reset;
      vtilt = vturn = turn = tilt = 0;
      dirty = true;
    }
    if (state.born !== lastBorn) {
      lastBorn = state.born;
      birth = 1;
    }
    if (!demo && state.mode !== stageMode) {
      oldMode = max(0, stageMode);
      if (blend < 1) for (let k = 0; k < src.length; k++) src[k] += (p[oldMode][k] - src[k]) * ease(blend);
      else src.set(p[oldMode]);
      stageMode = state.mode;
      blend = state.motion ? 0 : 1;
      dirty = true;
      turn = 0;
      tilt = 0;
      vturn = vtilt = 0;
    }
    if (!dirty && wasPaused === paused && (paused || !state.motion) && prevZoom === state.zoom && prevN === state.keys.length && Math.abs(split - Number(state.explode)) < 2e-3 && prevActive === state.active && packed === state.density && prevSpin === state.spin && Math.abs(zoom - state.zoom) < 1e-3 && Math.abs(split - Number(state.explode)) < 1e-3 && birth <= 0) return;
    dirty = false;
    prevZoom = state.zoom;
    prevActive = state.active;
    prevN = state.keys.length;
    packed = state.density;
    prevSpin = state.spin;
    wasPaused = paused;
    if (!state.motion && !demo) {
      blend = 1;
      vtilt = vturn = 0;
    }
    const follow = state.motion ? 1 - exp(-dt * 10) : 1;
    if (!paused) birth = max(0, birth - dt * 0.94);
    if (!down && !paused && state.motion) {
      turn += vturn * dt * 55;
      tilt = clamp(tilt + vtilt * dt * 55, -1.57, 1.57);
      vturn *= exp(-dt * 6);
      vtilt *= exp(-dt * 6);
      if (state.spin && !demo && clock - lastTouch > 1) turn += dt * 0.19;
    }
    if (!paused && state.motion) {
      hoverX += (pxTarget - hoverX) * follow * 0.45;
      hoverY += (pyTarget - hoverY) * follow * 0.45;
    }
    zoom += (state.zoom - zoom) * follow;
    split += (Number(state.explode) - split) * follow * 0.67;
    if (!paused) blend = min(1, blend + elapsed / 1.42);
    let mode = stageMode, f = ease(blend), from = src, to = p[mode], arc = sin(f * Math.PI), mult = 1, ring = 0;
    let yaw = turn + (state.motion ? 0.088 * sin(clock * 0.37) + 0.115 * hoverX : 0), pitch = tilt + (state.motion ? 0.032 * cos(clock * 0.48) + 0.07 * hoverY : 0), roll = 0;
    let baseCortex = (oldMode === 0 ? 1 - f : 0) + (stageMode === 0 ? f : 0);
    yaw += baseCortex * 0.124;
    pitch += baseCortex * 0.041;
    roll += baseCortex * 0.035;
    if (demo) {
      const v = camera(at);
      mode = v[2];
      from = p[v[1]];
      to = p[mode];
      f = v[3];
      mult = state.focus || at < 1.9 ? v[4] : 1 + (v[4]-1)*.55;
      yaw = v[5] + turn;
      pitch = v[6] + tilt;
      roll = v[7];
      ring = v[8];
      arc = v[9];
      baseCortex = (v[1] === 0 ? 1 - f : 0) + (v[2] === 0 ? f : 0);
      if ((at >= duration && at !== lastTick) || at < lastTick || at - lastTick > 0.05) {
        lastTick = at;
        onTick(at, f < 0.5 ? v[1] : mode, at >= duration);
      }
    }
    
    const fit = (index) => [1, 2, 4].includes(index) ? 0.86 : 1;
    const padding = fit(demo ? p.indexOf(from) : oldMode) * (1 - f) + fit(mode) * f;
    const settle = ease(settling);
    const filmScale = min(w / 252, h / 212);
    const world = demo ? filmScale * mult * zoom * padding : (s + (filmScale - s) * settle) * zoom * (1 + arc * 0.07) * padding;
    const origin = demo ? h * 0.5 : cy + (h * 0.5 - cy) * settle;
    drawnAt=performance.now();const N = width;
    const bob = state.motion && !demo ? sin(clock * 0.89) * 1.9 : 0;
    const center = origin + bob;
    const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch), e = cos(roll), g = sin(roll);
    const xx = e * a - g * d * b, xy = -g * c, xz = e * b + g * d * a;
    const yx = g * a + e * d * b, yy = e * c, yz = g * b - e * d * a;
    const zx = -b * c, zy = d, zz = a * c;
    const tw = demo ? at : clock, phase = sin(tw * 1.53), swirl = cos(tw * 1.53);
    const opening = demo ? 0.62 + 0.38 * ease(clamp(at / 0.62)) : 1;
    const sharp = clamp(s / 3, 0.54, 1.64), exposure = Math.sqrt(perPoint) * (state.density ? 0.81 : 1) * (1 - 0.52 * min(1, arc)) * (9e-3 + 0.991 * opening);
    const cool = demo ? 0.08 * opening : 0;
    const sizeFactor = (state.density ? 0.87 : 1) * sharp * (1 + min(1, mult - 1) * 0.78 + max(0, zoom - 1) * 0.35);
    const scatter = arc * 43 + birth * 4;
    const spinTime = demo ? tw - 0.39 * ease(clamp((tw - 5.47) / 0.39)) : tw;
    const ga = cos(spinTime * 0.107), gb = sin(spinTime * 0.107);
    const galaxyFrom = from === p[1], galaxyTo = to === p[1];
    for (let i = 0, k = 0, j = 0; i < N; i++, k += 3, j += 6) {
      const rn = seed[i], u = tint[i];
      const phaseMix = clamp(f + (u - 0.5) * f * (1 - f) * 1.49), om = 1 - phaseMix;
      let x = to[k] * phaseMix + from[k] * om, y = to[k + 1] * phaseMix + from[k + 1] * om, z = to[k + 2] * phaseMix + from[k + 2] * om;
      if (galaxyFrom || galaxyTo) {
        const weight = (galaxyFrom ? om : 0) + (galaxyTo ? phaseMix : 0);
        const star = p[1], xo = star[k] * 0.973 + star[k + 1] * 0.23, zo = star[k + 2];
        const dx = weight * (xo * (ga - 1) + zo * gb), dz = weight * (zo * (ga - 1) - xo * gb);
        x += 0.973 * dx - 0.23 * 0.49 * dz;
        y += 0.23 * dx + 0.973 * 0.49 * dz;
        z += dz;
      }
      if (scatter > 0) {
        const bend = scatter * (rn + 0.24);
        x += (u - 0.5) * bend + z * arc * 0.53;
        y += (i % 19 * 0.053 - 0.5) * bend - (u - 0.5) * arc * 18;
        z += (rn - 0.5) * scatter;
      }
      if (split > 1e-3) {
        const group = baseCortex > 0.5 ? z > 0 ? -1 : 1 : i % 2 ? 1 : -1;
        x = x * (1 - 0.19 * split) + group * 37 * split;
        y -= group * 6 * split;
        z *= 1 - 0.25 * split;
      }
      const X = xx * x + xy * y + xz * z, Y = yx * x + yy * y + yz * z, Z = zx * x + zy * y + zz * z;
      const persp = 1 / (1 - clamp(Z, -150, 150) * 123e-5);
      drawData[j] = cx + X * world * persp;
      drawData[j + 1] = center - Y * world * persp;
      const nz = zx * normals[k] + zy * normals[k + 1] + zz * normals[k + 2];
      const front = clamp(0.58 + Z * 0.0105), rim = 1 - abs(nz);
      const sun = clamp(0.67 + (Y - X) * 45e-4);
      const shade = light[i] * (0.054 + front * front) * (0.57 + 1.12 * rim * rim) * (0.72 + 0.44 * sun) * (nz < -0.12 ? 0.29 : 1);
      const twinkle = 1 + 0.3 * (phase * (rn - 0.5) + swirl * (u - 0.5));
      let lum0 = shade * 1.8 * baseCortex + (1 - baseCortex) * (0.22 + 0.34 * rn) * (0.97 + Z * 2e-3);
      if (mode === 4) lum0 *= 0.82;
      let intensity = (0.42 + rn * 0.59 + rn * rn * rn * rn * (1.15 - 0.5 * baseCortex)) * lum0 * exposure * twinkle;
      const glass = i % 5 === 3 || i % 5 === 1;
      if (glass) intensity *= 1 - 0.713 * baseCortex;
      const stem = baseCortex > 0.9 && to[k + 1] < -45 && abs(to[k + 2]) < 12 && to[k] < 31;
      if (stem) intensity *= 4.1;
      const key = clamp(0.43 + (Y - X * 0.55) * 6e-3 + (u - 0.5) * 0.68 + (sun - 0.5) * 0.18);
      const ice = 0.11 + key * key * 0.62 + cool, green = 0.32 + key * 0.51 + cool * 0.54;
      if (i % 149 === 0) intensity *= 2;
      drawData[j + 2] = max(1.1, (1.38 + rn * 1.63 + (i % 149 === 0 ? 2.5 : 0) + baseCortex * (0.03 + (glass ? 6.75 : 0))) * sizeFactor * persp);
      drawData[j + 3] = intensity * ice;
      drawData[j + 4] = intensity * green;
      drawData[j + 5] = intensity * 1.3;
      lum[i] = lum0;
    }
    paint.draw(drawData, N, w, h, px);
    ctx.clearRect(0, 0, w, h);
    blur.drawImage(points, 0, 0, buf.width, buf.height);
    ctx.globalCompositeOperation = "lighter";
    soft.globalCompositeOperation = "copy";
    soft.filter = "blur(1.4px)";
    soft.drawImage(buf, 0, 0);
    ctx.globalAlpha = 0.76;
    ctx.drawImage(bloom, 0, 0, w, h);
    if(!economy){
      soft.filter = "blur(6px)";
      soft.drawImage(buf, 0, 0);
      ctx.globalAlpha = 0.85;
      ctx.drawImage(bloom, 0, 0, w, h);
    }
    ctx.globalAlpha = 1;
    if (demo && arc > 0.03) {
      ctx.save();
      ctx.globalAlpha = clamp(arc * 1.04) * opening;
      ctx.strokeStyle = "rgba(119,193,255,.38)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      const radius = min(h, w * 0.78);
      for (let i = 0; i < 400; i++) {
        const q = seed[i] * 6.28 + 0.38 * roll, t = (tint[i] + at * (0.36 + seed[i] * 0.47)) % 1;
        const x = radius * cos(q), y = radius * sin(q), l = 0.04 + 0.86 * t * t;
        const edge = l * (1 + arc * seed[i] * 0.46);
        ctx.moveTo(cx + l * x, center + l * y);
        ctx.lineTo(cx + edge * x, center + edge * y);
      }
      ctx.stroke();
      ctx.restore();
    }
    const paths = (mode === 0 || arc > 0.25 || mode === 3) && opening > 0.025;
    if (paths) {
      const rays = demo ? floor(arc * 295) : 0;
      ctx.globalAlpha = opening;
      ctx.lineWidth = 0.72;
      for (let m = 0; m < 156 + rays; m += economy ? 4 : 2) {
        const l = (m * 293 + 337) % N, other = (m * 887 + 652) % N;
        if (lum[l] < 0.16 && m < 156) continue;
        const j = l * 6, k = other * 6;
        let x = drawData[j], y = drawData[j + 1], tx = drawData[k], ty = drawData[k + 1];
        if (m >= 156) {
          const id = 6 * (m % 7 * 661 + 905);
          x = cx + (drawData[id] - cx) * 0.32;
          y = center + (drawData[id + 1] - center) * 0.62;
        }
        const b1 = (x + tx) * 0.5, b2 = (y + ty) * 0.5 - abs(x - tx) * (0.13 + seed[l] * 0.53);
        const num = m % 9 === 0 && m < 156 ? 4 : 1;
        for (let q = 0; q < num; q++) {
          ctx.strokeStyle = "rgba(104,188,255," + (m >= 156 ? 0.29 : 0.07 + seed[l] * 0.24) + ")";
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(b1 + q * 1.6, b2 + q * 2.1, tx, ty);
          ctx.stroke();
        }
        if (m % 3 === 0 && (state.motion || demo)) {
          const t = (tw * (0.18 + seed[l] * 0.21) + tint[l]) % 1;
          beacon(ctx, (1 - t) ** 2 * x + 2 * (1 - t) * t * b1 + t * t * tx, (1 - t) ** 2 * y + 2 * (1 - t) * t * b2 + t * t * ty, 4 + 4 * seed[l]);
        }
      }
    }
    ctx.globalAlpha = 1;
    if (arc > 0.015) {
      ctx.lineWidth = 0.69;
      ctx.strokeStyle = "rgba(151,208,255," + min(0.42, arc * 0.24) * opening + ")";
      ctx.beginPath();
      for (let i = 0; i < N; i += 15) {
        const j = i * 6, x = drawData[j], y = drawData[j + 1], m = arc * seed[i] * 0.21;
        ctx.moveTo(x, y);
        ctx.lineTo(x + (x - cx) * m, y + (y - center) * m);
      }
      ctx.stroke();
    }
    if (mode === 2 && arc < 0.35 && (f > 0.85 || from === to)) {
      ctx.save();
      ctx.globalAlpha = 0.64 * clamp(1 - arc * 3);
      ctx.strokeStyle = "#9adfff";
      ctx.lineWidth = 0.83;
      ctx.beginPath();
      for (let i = 0; i < 73; i++) {
        const t = i / 72, q = t * tau * 2.38, len = (t - 0.5) * 214;
        for (let side = -1; side < 2; side += 2) {
          const x = len * 0.921 - side * sin(q) * 32 * 0.39, y = len * 0.39 + side * sin(q) * 32 * 0.921, z = cos(q) * 32 * side;
          const persp = world / (1 - (zx * x + zy * y + zz * z) * 123e-5);
          const X = cx + persp * (xx * x + xy * y + xz * z), Y = center - persp * (yx * x + yy * y + yz * z);
          if (side === -1) ctx.moveTo(X, Y);
          else ctx.lineTo(X, Y);
        }
      }
      if (split < 0.05) ctx.stroke();
      ctx.restore();
    }
    if (mode === 4 && arc < 0.3 && split < 0.05 && (f > 0.85 || from === to)) {
      ctx.save();
      ctx.globalAlpha = clamp(0.94 - arc * 4);
      for (let i = 0; i < 25; i++) {
        const r = 38 + pow(i / 25, 1.5) * 83;
        ctx.beginPath();
        ctx.lineWidth = i % 5 === 0 ? 1.12 : 0.49;
        ctx.strokeStyle = i < 7 ? "#dbf8ff96" : "#abdaff77";
        for (let j = 0; j <= 240; j++) {
          const q = j * tau / 240, gx = r * cos(q), z = -r * sin(q);
          let gy = sin(q) * r * 0.155;
          if (z < 0) gy += exp(-gx * gx / (1850 + r * 6)) * 34 * (0.83 + 0.35 * pow(36 / r, 4));
          const x = gx * 0.981 - gy * 0.19, y = gy * 0.981 + gx * 0.19;
          const persp = world / (1 - (zx * x + zy * y + zz * z) * 123e-5);
          ctx.lineTo(cx + persp * (xx * x + xy * y + xz * z), center - persp * (yx * x + yy * y + yz * z));
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    if (baseCortex > 0.22 && arc < 0.44 && opening > 0.1) {
      ctx.save();
      const groups = [new Path2D(), new Path2D(), new Path2D()];
      for (let k = 0; k < ridges.length; k += state.tour===2 ? 6 : economy ? 36 : 18) {
        const x = ridges[k] / 300, y = ridges[k + 1] / 300, z = ridges[k + 2] / 300;
        const Z = zx * x + zy * y + zz * z;
        if (Z < 7) continue;
        const scale = world / (1 - Z * 123e-5), path = groups[Z < 23 ? 0 : Z < 43 ? 1 : 2];
        path.moveTo(cx + (xx * x + xy * y + xz * z) * scale, center - (yx * x + yy * y + yz * z) * scale);
        const x2 = ridges[k + 3] / 300, y2 = ridges[k + 4] / 300, z2 = ridges[k + 5] / 300, sc2 = world / (1 - (zx * x2 + zy * y2 + zz * z2) * 123e-5);
        path.lineTo(cx + (xx * x2 + xy * y2 + xz * z2) * sc2, center - (yx * x2 + yy * y2 + yz * z2) * sc2);
      }
      ctx.lineCap = "round";
      ctx.globalAlpha = clamp((1 - arc * 2.5) * baseCortex * (1 - split * 3)) * opening;
      ctx.lineWidth = clamp(world * 0.19, 0.45, 1.18);
      ["#67a0ff26", "#a1daff4d", "#bcf2ff82"].forEach((v, i) => {
        ctx.strokeStyle = v;
        ctx.stroke(groups[i]);
      });
      ctx.restore();
    }
    ctx.globalAlpha = opening;
    for (let i = 0; i < N; i += economy ? 197 : 107) {
      if (lum[i] < 0.115) continue;
      const j = i * 6, x = drawData[j], y = drawData[j + 1], r = seed[i], pulse = 0.62 + 0.37 * sin(tw * (1 + r) + i);
      const weight = clamp(lum[i] * 1.8) * pulse;
      if (r > 0.79) {
        beacon(ctx, x, y, (5 + 23 * weight) * sharp, "51,151,255", 0.54 + 0.45 * weight);
        if (r > 0.92) {
          ctx.fillStyle = "rgba(205,239,255," + 0.74 * pulse + ")";
          ctx.fillRect(x - 0.52, y - 4 * sharp, 1, 8 * sharp);
          ctx.fillRect(x - 6 * sharp, y - 0.5, 12 * sharp, 0.98);
        }
      }
      ctx.fillStyle = "rgba(220,248,255," + (0.43 + 0.55 * weight) + ")";
      ctx.beginPath();
      ctx.arc(x, y, (0.65 + 1.28 * weight) * sharp, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (mode === 1 && (f > 0.75 || from === to)) beacon(ctx, cx, center, world * 28, "129,191,255", 0.94);
    if (mode === 3 && (f > 0.75 || from === to)) beacon(ctx, cx, center, world * 30, "66,172,255", 0.87);
    if (!demo && birth > 0.01) {
      ctx.strokeStyle = "rgba(126,216,255," + birth * 0.7 + ")";
      ctx.lineWidth = 2 * birth;
      ctx.beginPath();
      ctx.arc(cx, center, (1 - birth) * s * 110, 0, tau);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    if (hasRings) metal.clearRect(0, 0, w, h);
    hasRings = ring > 5e-3;
    if (hasRings) gyroscope(metal, cx, center, min(h, w * 0.98) * 0.318 * ring, at);
    if (mode === 4 && arc < 0.22 && split < 0.015 && (f > 0.94 || from === to) && abs(yaw) < 0.45 && abs(pitch) < 0.26) {
      const radius = world * 33;
      const veil = metal.createRadialGradient(cx, center, 0, cx, center, radius * 1.12);
      veil.addColorStop(0, "#00020a");
      veil.addColorStop(0.67, "#01030bf7");
      veil.addColorStop(0.82, "#030713ad");
      veil.addColorStop(0.97, "#78b4ff16");
      veil.addColorStop(1, "#273e6600");
      metal.globalAlpha = clamp(1 - abs(yaw) / 0.45) * clamp(1 - abs(pitch) / 0.26) * clamp(1 - arc * 4.6);
      metal.fillStyle = veil;
      metal.fillRect(cx - 1.2 * radius, center - 1.2 * radius, radius * 2.4, radius * 2.4);
      metal.globalAlpha = 1;
      hasRings = true;
    }
    if (!state.focus && arc < 0.85 && ring < 0.2) orbit(ctx, cx, center, s, tw, yaw, pitch, (1 - arc / 0.85) * opening, mode);
  }
  function wake() {
    if (!frame && !document.hidden && !state.hidden) frame=requestAnimationFrame(tick);
  }
  function suspend() {
    cancelAnimationFrame(frame);
    frame=last=drawnAt=0;
  }
  const onVisibility=()=>document.hidden?suspend():wake();
  document.addEventListener('visibilitychange',onVisibility);
  wake();
  return {
    suspend,
    refresh() {
      dirty = true;
      resize();
    },
    seek(value) {
      at = clamp(value, 0, duration);
      lastTick = -1;
      last = 0;
      dirty = true;
      demo = true;
      settling = 0;
    },
    turn(x, y) {
      turn += x;
      tilt = clamp(tilt + y, -1.57, 1.57);
      dirty = true;
    },
    dispose() {
      document.removeEventListener("visibilitychange",onVisibility);
      io.disconnect();
      ctrl.abort();
      cancelAnimationFrame(frame);
      ro.disconnect();
      paint.clean();
      stage.removeEventListener("wheel", wheel);
      stage.onpointerdown = stage.onpointerup = stage.onpointermove = stage.onpointercancel = stage.onpointerleave = null;
    }
  };
}
function orbit(ctx, x, y, unit, clock, yaw, pitch, alpha, mode) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = "lighter";
  const angle = -0.366 + 0.042 * sin(clock * 0.31) + 0.014 * sin(yaw);
  function curve(a, r, ecc) {
    let dx = cos(a) * r, dy = sin(a) * r * ecc;
    return [dx * cos(angle) - dy * sin(angle), dy * cos(angle) + dx * sin(angle)];
  }
  const shift = 0.04 * sin(clock * 0.42 + 1.1);
  for (let k = 0; k < 3; k++) {
    const d = unit * [114, 118, 107][k], ecc = [0.244, 0.248, 0.26][k] + shift + 0.055 * sin(pitch);
    if (k === 2) ctx.rotate(0.18);
    const gap = mode === 0 ? 0.78 : mode === 3 ? 0.62 : 0.98;
    const path = new Path2D();
    for (let j = 0; j < 221; j++) {
      const a = -gap + j / 220 * (Math.PI + 2 * gap);
      const [u, v] = curve(a, d, ecc);
      path.lineTo(u, v);
    }
    const col = ctx.createLinearGradient(-d, 0, d, 0);
    for (const [f, strength] of [[0, 0.88], [0.18, 0.72], [0.32, 0.38], [0.47, 0.08], [0.65, 0.26], [0.92, 0.94], [1, 0.62]]) {
      col.addColorStop(f, "rgba(116,182,255," + strength + ")");
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = k === 0 ? 1.05 : 0.66;
    ctx.globalAlpha = alpha * [0.99, 0.4, 0.26][k];
    ctx.stroke(path);
    if (k === 0) {
      ctx.globalAlpha = alpha * 0.17;
      ctx.lineWidth = 4;
      ctx.stroke(path);
      ctx.globalAlpha = alpha * 0.07;
      ctx.lineWidth = 10;
      ctx.stroke(path);
    }
    const t = k === 2 ? 2.89 : clock * 0.082;
    for (let j = 0; j < 2; j++) {
      let a = ((k === 2 ? t + 0.28 * sin(clock * 0.21) : [2.45, 0.24][j] + t + k * 1.17) + gap) % tau - gap;
      if (a > Math.PI + gap) continue;
      const [u, v] = curve(a, d, ecc);
      const p = alpha * (k === 0 ? 1 : k === 1 ? 0.55 : 0.25) * clamp(min(a + gap, Math.PI + gap - a) * 5);
      ctx.globalAlpha = p;
      const r = k === 0 ? max(12, unit * 7.3) : 10;
      beacon(ctx, u, v, r * 1.7, "24,111,255", 0.83);
      beacon(ctx, u, v, r * 0.68, "118,200,255", 0.95);
      ctx.fillStyle = "#effaff";
      ctx.beginPath();
      ctx.arc(u, v, k === 0 ? 2 : 1.2, 0, tau);
      ctx.fill();
      if (k === 0) {
        ctx.strokeStyle = "#b7daff88";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(u - r, v);
        ctx.lineTo(u + r, v);
        ctx.moveTo(u, v - r * 0.47);
        ctx.lineTo(u, v + r * 0.47);
        ctx.stroke();
      }
      if (k === 2) break;
    }
  }
  ctx.restore();
}
export {
  camera,
  chapters,
  duration,
  shapes,
  startSpace
};
