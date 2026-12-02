// Copied from anidoodle (https://github.com/alexgreensh/anidoodle), Copyright 2026 Alex Greenshpun,
// licensed under the Apache License, Version 2.0 (see ./LICENSE). Modified for Ghost Tour: the Ghost Tour ghost guide piece, written for this app with the anidoodle engine.
// GHOST GUIDE · scratchboard, for Ghost Tour's home page.
//
// THE IDEA. A ghost holds up a lantern to show you what the walls hide. It backs the headline
// "What the walls won't tell you." and it leans its light toward the address field.
//
// MEDIUM. Scratchboard: white clay under black ink, every mark ink scraped away. The page is
// #000, so the board IS the page. The only colour is the lantern flame (#ffb340).
//
// SUBJECT & REFERENCE. A bedsheet thrown over a standing figure (the classic sheet ghost), drawn
// as real cloth: the sheet rests on the crown of the head (a dome), falls over the shoulders and
// hangs in pipe folds that start at the points of support and widen toward a free hem. One arm
// is raised under the sheet: the cloth goes taut along the top of the arm, gathers into tension
// folds that radiate from the fist, and hangs from the forearm in a drape down to the hip, the
// way a sheet hangs from a raised arm. Eye holes are cut in the sheet; their cut edge shows the
// cloth's thickness where the light reaches it. The lantern is a hurricane (tubular) lantern of
// the Dietz kind: wire bail, vented top cap, bulb globe, two side air tubes from cap to tank,
// burner collar and a flat fuel fount. The fist grips the top of the bail; the lantern hangs
// from it and swings as a pendulum.
//
// LIGHT. The lantern is the only light. It sits low and to the front-left of the figure, so the
// sheet is lit from below (camp-fire light): the underside of the arm, the lower left of the
// head and the left faces of the folds catch it; the far side falls away into the board, rimmed
// only by a faint skylight from the upper right.
//
// MARKS (in the knife's order). Contour light first: a clean knife line just inside every edge
// that faces the lantern. Then the lie of the cloth: cuts that follow the fall of the sheet
// (radial from the head and the fist, along the folds), sparse everywhere the light reaches.
// Then the mass: mid tones, a crossing set at ±35°, and the lights until the cuts close up.
// Last the details: the knuckles under the cloth, the fold creases, the eye-hole rims.

import { rng, sample, type Ctx, type Env, type P } from "./core";
import { bake, type Sprite } from "./bake";
import { attentionOf, centre, clip, ease, gaze, ticksSince, type Discrete, type InputState, type Piece } from "./input";

export const W = 560, H = 560;
const LOOP = 480;                         // 8 s: every idle period divides it
export const BOARD = "#000000", CLAY = "#ece6da", FLAME = "#ffb340";
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const norm3 = (x: number, y: number, z: number): [number, number, number] => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

// ---------------------------------------------------------------- the figure (logical px)
export const HC: P = [334, 142], HR = 64;          // the crown: the sheet rests on a head here
export const CROWN: P = [338, 60];
export const SH: P = [278, 226];                    // the raised arm's shoulder, under the sheet
// head + body outline, clockwise from the crown. The left side between shoulder and hip is
// covered by the arm and its drape in every cel.
const BODY: P[] = [
  [334, 77], [362, 81], [386, 97], [398, 124], [399, 156], [393, 182], [404, 202], [424, 226], [438, 262], [445, 304], [451, 350], [458, 396], [468, 434], [482, 462],
  [500, 488], [512, 512], [498, 516], [482, 504], [466, 512], [448, 498], [430, 508], [412, 494], [394, 504], [376, 490], [358, 500], [340, 486], [322, 494], [304, 480], [288, 486], [272, 470],
  [262, 440], [258, 398], [258, 350], [262, 300], [268, 258], [274, 224], [278, 196], [272, 170], [270, 140], [278, 108], [300, 86],
];
// pipe folds: [polyline, half-width, depth]. They start at a support (head, shoulder) and widen down.
type Fold = { pts: P[]; w: number; d: number };
const FOLDS: Fold[] = [
  { pts: [[300, 246], [296, 312], [290, 392], [286, 478]], w: 15, d: 0.8 },
  { pts: [[336, 236], [334, 318], [330, 402], [324, 486]], w: 17, d: 0.9 },
  { pts: [[372, 232], [378, 310], [384, 392], [392, 492]], w: 15, d: 0.85 },
  { pts: [[408, 238], [420, 318], [432, 398], [448, 494]], w: 13, d: 0.8 },
  { pts: [[318, 330], [312, 410], [306, 484]], w: 9, d: 0.6 },
  { pts: [[356, 322], [358, 404], [358, 494]], w: 9, d: 0.6 },
  { pts: [[398, 344], [408, 422], [420, 500]], w: 8, d: 0.55 },
  { pts: [[440, 380], [458, 440], [482, 486], [500, 506]], w: 9, d: 0.6 },
].map((f) => ({ ...f, pts: sample(f.pts as P[], false, 8) }));

// ---------------------------------------------------------------- the arm, per cel
// arm space: a along the arm from the shoulder, b across it (+b = the outer, upper side)
const TOP: P[] = [[-16, 26], [12, 20], [42, 17], [70, 15], [92, 14]];
const FIST: P[] = [[99, 17], [110, 18], [121, 15], [129, 7], [131, -3], [127, -12], [117, -17], [105, -16]];
const KNUCKLES: P[] = [[106, 15], [114, 16], [121, 13], [127, 7]];
export const THETA_MIN = 120, THETA_MAX = 216, CELS = 25, THETA_REST = 128;
export const celOf = (deg: number) => Math.round(((clamp(deg, THETA_MIN, THETA_MAX) - THETA_MIN) / (THETA_MAX - THETA_MIN)) * (CELS - 1));
export const thetaOf = (cel: number) => THETA_MIN + ((THETA_MAX - THETA_MIN) * cel) / (CELS - 1);
export type ArmGeo = { th: number; u: P; v: P; at: (a: number, b: number) => P; fist: P; outline: P[]; drape: P[]; wrist: P; hip: P; lamp: P };
export const armGeo = (deg: number): ArmGeo => {
  const th = (deg * Math.PI) / 180, u: P = [Math.cos(th), Math.sin(th)], v: P = [-Math.sin(th), Math.cos(th)];
  // v must point to the outer side: for a left-pointing arm that is up-left, i.e. v.y < 0 at 180°
  const at = (a: number, b: number): P => [SH[0] + u[0] * a + v[0] * b, SH[1] + u[1] * a + v[1] * b];
  const fist = at(115, 0), wrist = at(90, -13), hip: P = [264, 446];
  // the drape: cloth falling from the underside of the forearm to the hip, sagging under its weight
  const dy = Math.max(30, hip[1] - wrist[1]), c1: P = [wrist[0] + 4, wrist[1] + 0.62 * dy], c2: P = [hip[0] - 26, hip[1] - 0.18 * dy];
  const drape: P[] = Array.from({ length: 19 }, (_, i) => { const t = i / 18, m = 1 - t; return [m * m * m * wrist[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t * t * t * hip[0], m * m * m * wrist[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t * t * t * hip[1]] as P; });
  const outline: P[] = [...sample([...TOP, ...FIST].map(([a, b]) => at(a, b)), false, 4), ...drape, [258, 398], [258, 350], [262, 300], [268, 258], at(-16, 26)];
  return { th, u, v, at, fist, outline, drape, wrist, hip, lamp: [fist[0], fist[1] + 52 * 1.32] };
};

// ---------------------------------------------------------------- geometry helpers
export const insidePoly = (poly: P[], x: number, y: number) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const nearestOn = (pts: P[], x: number, y: number) => { let best = 1e9, bi = 0; for (let i = 0; i < pts.length; i++) { const dx = pts[i][0] - x, dy = pts[i][1] - y, d = dx * dx + dy * dy; if (d < best) { best = d; bi = i; } } const a = pts[Math.max(0, bi - 1)], b = pts[Math.min(pts.length - 1, bi + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; const s = ((x - pts[bi][0]) * -ty + (y - pts[bi][1]) * tx) / l; return { d: Math.sqrt(best), s, t: [tx / l, ty / l] as P, i: bi, n: pts.length }; };

// Every expensive build is a generator that yields every few rows, so a host can spread it over
// idle frames; the plain function drains it. Both give the same value (it is cached by key).
const drain = <T,>(g: Generator<unknown, T>): T => { let r = g.next(); while (!r.done) r = g.next(); return r.value; };
const ROWS = 12;
// Geometry (fields and cuts) is in logical px and depends on the cel alone, never on env.scale, so it
// is memoised once per page and shared by every env: a rescale only re-rasterises. A pure function of
// its key (contract rule 5); it holds no pixels.
const GEO = new Map<string, unknown>();
// ---------------------------------------------------------------- the field: part, normal, flow, per cel
const G = 2, GW = W / G, GH = H / G;
const PART = { none: 0, body: 1, head: 2, arm: 3, fist: 4, drape: 5 } as const;
type Field = { part: Uint8Array; tone: Float32Array; ang: Float32Array; len: Float32Array };

// what does not depend on the arm: the body's part map, normals and flow (cached once)
type BodyField = { part: Uint8Array; nx: Float32Array; ny: Float32Array; nz: Float32Array; ang: Float32Array; len: Float32Array; occ: Float32Array; hem: Float32Array };
const FIG = { i0: Math.floor(236 / G), i1: Math.ceil(520 / G), j0: Math.floor(70 / G), j1: Math.ceil(522 / G) };   // the figure's box, in field cells
const HEM = sample(BODY.slice(13, 31), false, 4);
export function* bodyFieldGen(env: Env): Generator<unknown, BodyField> {
  void env;   // geometry is in logical px, the same for every env
  const key = "ghost:bodyField"; const hit = GEO.get(key) as BodyField | undefined; if (hit) return hit;
  const N = GW * GH, F: BodyField = { part: new Uint8Array(N), nx: new Float32Array(N), ny: new Float32Array(N), nz: new Float32Array(N), ang: new Float32Array(N), len: new Float32Array(N), occ: new Float32Array(N), hem: new Float32Array(N).fill(1) };
  const outline = sample(BODY, true, 6), axis = norm3(0.06, -1, -0.5);   // round 3: the pole tipped behind the crown, so no whorl faces the viewer
  for (let j = FIG.j0; j < FIG.j1; j++) { if ((j - FIG.j0) % ROWS === 0) yield; for (let i = FIG.i0; i < FIG.i1; i++) {
    const x = (i + 0.5) * G, y = (j + 0.5) * G, q = j * GW + i;
    if (y > 380) { const h = nearestOn(HEM, x, y); if (y > h.d && h.d < 46) F.hem[q] = 0.35 + 0.65 * smooth(0, 46, h.d); }   // the hem is lost into the board
    if (!insidePoly(outline, x, y)) continue;
    const dx = x - HC[0], dy = y - HC[1], r = Math.hypot(dx, dy);
    if (y < 200 && r < HR + 3) {                                   // the crown: a dome, cross-contour latitudes about a tilted axis
      F.part[q] = PART.head; const rr = clamp(r / (HR + 3), 0, 0.985), [nx, ny, nz] = norm3(dx / (HR + 3), dy / (HR + 3), Math.sqrt(1 - rr * rr));
      F.nx[q] = nx; F.ny[q] = ny; F.nz[q] = nz;
      // the meridian (the pole axis' tangent at n), turned a quarter: the cuts wrap the dome as cross-contours
      const pd = axis[0] * nx + axis[1] * ny + axis[2] * nz, tx = -(axis[0] - pd * nx), ty = -(axis[1] - pd * ny); F.ang[q] = Math.atan2(ty, tx) + Math.PI / 2; F.len[q] = 11 + 6 * nz;   // round-3: latitudes that wrap the dome, never strands down the face
      continue;
    }
    F.part[q] = PART.body;
    // a bell: centre line and half-width at this height; normals turn up over the shoulders and out at the hem
    const cx = 352 + (y - 240) * 0.12, hw = 58 + clamp((y - 190) / 60) * 34 + clamp((y - 260) / 240) * 26;
    const hb = 1 - smooth(HC[1] + HR - 6, HC[1] + HR + 40, y) * 1, hx = clamp((x - HC[0]) / (HR + 40), -0.95, 0.95);
    let nx = clamp((x - cx) / hw, -0.96, 0.96) * 0.95 * (1 - hb) + hx * hb, ny = -0.62 * (1 - smooth(196, 262, y)) + 0.16 * smooth(330, 500, y), occ = 0; ny = ny * (1 - hb) + 0.35 * hb;
    // the fall of the sheet: radial from the crown near the top, then along the nearest folds
    const cr = Math.hypot(x - CROWN[0], y - CROWN[1]) || 1, fx = (x - CROWN[0]) / cr, fy = (y - CROWN[1]) / cr; let ax = 0, ay = 0;
    { const a2 = Math.atan2(fy, fx) * 2; ax += Math.cos(a2) * 0.35; ay += Math.sin(a2) * 0.35; }
    for (const f of FOLDS) {
      const o = nearestOn(f.pts, x, y), w = f.w * (0.7 + 0.6 * (o.i / o.n)); if (o.d > w * 2.4) continue;
      const k = Math.exp(-(o.d * o.d) / (w * w)), a2 = Math.atan2(o.t[1], o.t[0]) * 2; ax += Math.cos(a2) * k * 2; ay += Math.sin(a2) * k * 2; 
      if (o.d < w * 1.5) { const s = clamp(o.s / w, -1.5, 1.5), px = -o.t[1], py = o.t[0], tilt = Math.sin(s * Math.PI * 0.5) * f.d * 0.75; nx += px * tilt; ny += py * tilt * 0.4; if (Math.abs(s) > 1) occ = Math.max(occ, (Math.abs(s) - 1) * 2 * f.d); }
    }
    const [mx, my, mz] = norm3(nx, ny, 1 - Math.min(0.85, nx * nx + ny * ny) * 0.6); F.nx[q] = mx; F.ny[q] = my; F.nz[q] = mz;
    { const hb = 1 - smooth(HC[1] + HR - 4, HC[1] + HR + 34, y); if (hb > 0) { const ex = x - HC[0], ey = y - HC[1], er = Math.hypot(ex, ey) || 1, a2 = Math.atan2(ey / er, ex / er) * 2; ax -= Math.cos(a2) * hb * 2.5; ay -= Math.sin(a2) * hb * 2.5; } }   // round 3: the dome's latitudes run on into the sheet (tangential, not radial strands)
    F.ang[q] = Math.atan2(ay, ax) / 2; F.len[q] = 20 + 16 * smooth(240, 460, y); F.occ[q] = clamp(occ);
    // under the crown the sheet is pinched round the neck: a soft crease
    const neck = Math.abs(r - (HR + 6)); if (y > HC[1] + 20 && y < 214 && neck < 8) F.occ[q] = Math.max(F.occ[q], 0.5 * (1 - neck / 8));
  } }
  GEO.set(key, F); return F;
}
export const bodyField = (env: Env) => drain(bodyFieldGen(env));

// the lantern's light and the sky, at a point with a normal: 0 (board) .. 1 (scraped flat)
const shade = (x: number, y: number, n: [number, number, number], lamp: P) => {
  const lx = lamp[0] - x, ly = lamp[1] - y, lz = 46, d = Math.hypot(lx, ly, lz), nd = (n[0] * lx + n[1] * ly + n[2] * lz) / d;
  const fall = 1 / (1 + Math.pow(d / 230, 2)), sky = Math.pow(Math.max(0, n[0] * 0.62 - n[1] * 0.55 + n[2] * 0.3), 1.6) * 0.42;
  return Math.max(0, nd) * fall * 1.9 + sky;
};

export function* cellFieldGen(env: Env, cel: number): Generator<unknown, Field> {
  const key = `ghost:field:${cel}`; const hit = GEO.get(key) as Field | undefined; if (hit) return hit;
  const B = yield* bodyFieldGen(env), A = armGeo(thetaOf(cel)), N = GW * GH;
  const F: Field = { part: new Uint8Array(N), tone: new Float32Array(N), ang: new Float32Array(N), len: new Float32Array(N) };
  const armPoly = sample([...TOP, ...FIST, [92, -13], [40, -16], [0, -22], [-16, -18]].map(([a, b]) => A.at(a, b)), true, 3);
  const drapePoly = [...A.drape, [258, 398], [258, 350], [262, 300], [268, 258], A.at(10, -20), A.at(60, -15)] as P[];
  const fistC = A.fist;
  const ab = [...armPoly, ...drapePoly], ai0 = Math.floor(Math.min(...ab.map((p) => p[0])) / G) - 1, ai1 = Math.ceil(Math.max(...ab.map((p) => p[0])) / G) + 1, aj0 = Math.floor(Math.min(...ab.map((p) => p[1])) / G) - 1, aj1 = Math.ceil(Math.max(...ab.map((p) => p[1])) / G) + 1;
  // tension folds: from the fist back along the arm, and down the drape toward the hip
  const tension: P[][] = [[A.at(104, 10), A.at(70, 15), A.at(30, 18)], [A.at(103, -2), A.at(66, 2), A.at(20, 4)], [A.at(100, -12), A.at(64, -10), A.at(24, -8)]].map((p) => sample(p, false, 6));
  const drapeFolds: P[][] = [0.25, 0.5, 0.75].map((f) => { const end: P = [A.hip[0] + 10 - 18 * f, A.hip[1] - 22 - 120 * f * f]; const mid: P = [(A.wrist[0] + end[0]) / 2 - 8 + 16 * f, (A.wrist[1] + end[1]) / 2 + 22]; return sample([A.at(98, -10), mid, end], false, 8); });
  const x0 = Math.max(0, Math.floor(Math.min(...A.outline.map((p) => p[0])) / G) - 2);
  const J0 = Math.min(FIG.j0, aj0), J1 = Math.max(FIG.j1, aj1), I0 = Math.max(0, Math.min(FIG.i0, ai0)), I1 = Math.min(GW, Math.max(FIG.i1, ai1));
  for (let j = Math.max(0, J0); j < Math.min(GH, J1); j++) { if ((j - J0) % ROWS === 0) yield; for (let i = I0; i < I1; i++) {
    const x = (i + 0.5) * G, y = (j + 0.5) * G, q = j * GW + i, nearArm = i >= ai0 && i <= ai1 && j >= aj0 && j <= aj1;
    let part = 0, n: [number, number, number] = [0, 0, 1], ang = 0, len = 16, occ = 0;
    const inArm = nearArm && i >= x0 && insidePoly(armPoly, x, y), dfist = Math.hypot(x - fistC[0], y - fistC[1]);
    if (inArm && dfist < 19) {                                     // the fist: a knot of cloth over knuckles
      part = PART.fist; const rr = clamp(dfist / 19, 0, 0.98); n = norm3((x - fistC[0]) / 19, (y - fistC[1]) / 19, Math.sqrt(1 - rr * rr));
      const kn = nearestOn(KNUCKLES.map(([a, b]) => A.at(a, b)), x, y); if (kn.d < 4) n = norm3(n[0] + (x - A.at(...KNUCKLES[kn.i])[0]) / 6, n[1] + (y - A.at(...KNUCKLES[kn.i])[1]) / 6, n[2]);
      { const ua = Math.atan2(A.u[1], A.u[0]), bb = ((x - fistC[0]) * A.v[0] + (y - fistC[1]) * A.v[1]) / 19; ang = ua + Math.PI / 2 + 0.5 * bb; } len = 7;
    } else if (inArm) {                                            // the arm: a cylinder along u, the cloth pulled taut along it
      part = PART.arm; const rx = x - SH[0], ry = y - SH[1], a = rx * A.u[0] + ry * A.u[1], b = rx * A.v[0] + ry * A.v[1], hw = 22 - a * 0.06, s = clamp(b / hw, -0.97, 0.97);
      n = norm3(A.v[0] * s, A.v[1] * s, Math.sqrt(1 - s * s));
      let ax = 0, ay = 0; for (const t of tension) { const o = nearestOn(t, x, y), k = Math.exp(-(o.d * o.d) / 60), a2 = Math.atan2(o.t[1], o.t[0]) * 2; ax += Math.cos(a2) * k; ay += Math.sin(a2) * k; if (o.d < 5) { const tl = Math.sin(clamp(o.s / 5, -1, 1) * Math.PI * 0.5) * 0.45; n = norm3(n[0] - o.t[1] * tl, n[1] + o.t[0] * tl, n[2]); } }
      const a2 = Math.atan2(A.u[1], A.u[0]) * 2; ax += Math.cos(a2) * 0.5; ay += Math.sin(a2) * 0.5; ang = Math.atan2(ay, ax) / 2; len = 16;
      if (a < 6) occ = 0.5 * (1 - a / 6);                         // the armpit: the sheet folds in under the shoulder
    } else if (nearArm && insidePoly(drapePoly, x, y) && !(B.part[q] === PART.head)) {   // the drape: hangs from the forearm, folds radiate from it
      part = PART.drape; const wx = x - A.wrist[0], wy = y - A.wrist[1], wl = Math.hypot(wx, wy) || 1;
      let nx = -0.42, ny = 0.1, ax = Math.cos(2 * Math.atan2(wy, wx)) * 0.4, ay = Math.sin(2 * Math.atan2(wy, wx)) * 0.4;
      for (const f of drapeFolds) { const o = nearestOn(f, x, y); const w = 7 + 8 * (o.i / o.n); if (o.d < w * 2.2) { const k = Math.exp(-(o.d * o.d) / (w * w)), a2 = Math.atan2(o.t[1], o.t[0]) * 2; ax += Math.cos(a2) * k * 2; ay += Math.sin(a2) * k * 2; } if (o.d < w * 1.5) { const s = clamp(o.s / w, -1.5, 1.5), tilt = Math.sin(s * Math.PI * 0.5) * 0.7; nx += -o.t[1] * tilt; ny += o.t[0] * tilt * 0.3; if (Math.abs(s) > 1) occ = Math.max(occ, (Math.abs(s) - 1) * 1.6); } }
      n = norm3(nx, ny, 0.9); ang = Math.atan2(ay, ax) / 2; len = 14 + 14 * clamp(wl / 200);
      // where the drape meets the body: a deep crease from the armpit to the hip
      const seam = nearestOn([[268, 258], [262, 300], [258, 350], [258, 398], [264, 446]], x, y); if (seam.d < 7) occ = Math.max(occ, 0.65 * (1 - seam.d / 7));
    } else if (B.part[q]) { part = B.part[q]; n = [B.nx[q], B.ny[q], B.nz[q]]; ang = B.ang[q]; len = B.len[q]; occ = B.occ[q]; }
    if (!part) continue;
    F.part[q] = part; F.ang[q] = ang; F.len[q] = len;
    let t = shade(x, y, n, A.lamp) * (1 - 0.85 * occ);
    if (part === PART.head) t += 0.42 * Math.pow(Math.max(0, -n[1] * 0.9 + n[2] * 0.25 - n[0] * 0.2), 1.4);   // round 3: the crown catches the sky; no dark cap over the face
    if (part === PART.body || part === PART.drape) t *= B.hem[q];
    F.tone[q] = clamp(t);
  } }
  GEO.set(key, F); return F;
}
export const cellField = (env: Env, cel: number) => drain(cellFieldGen(env, cel));

// ---------------------------------------------------------------- cuts (scratchboard.ts's knife, scaled down to one figure)
type Cut = { pts: P[]; w: number[]; alpha: number };
const ribbon = (c: Cut): P[] => {
  const n = c.pts.length, L: P[] = [], R: P[] = [];
  for (let i = 0; i < n; i++) { const a = c.pts[Math.max(0, i - 1)], b = c.pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (c.w[i] ?? 0.5) / 2; L.push([c.pts[i][0] - (dy / l) * w, c.pts[i][1] + (dx / l) * w]); R.push([c.pts[i][0] + (dy / l) * w, c.pts[i][1] - (dx / l) * w]); }
  return [...L, ...R.reverse()];
};
const trace = (path: Path2D, pts: P[]) => { path.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) path.lineTo(pts[i][0], pts[i][1]); path.closePath(); };
const taper = (n: number, w0: number, a = 0.14, b = 0.72) => Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0; return w0 * Math.sqrt(clamp(t / a)) * Math.pow(clamp((1 - t) / b), 0.8) + 0.05; });

export function* cutsGen(env: Env, cel: number): Generator<unknown, Cut[]> {
  const key = `ghost:cuts:${cel}`; const hit = GEO.get(key) as Cut[] | undefined; if (hit) return hit;
  const F = yield* cellFieldGen(env, cel), A = armGeo(thetaOf(cel)), r = rng(9100), cuts: Cut[] = [];
  const at = (x: number, y: number) => Math.max(0, Math.min(GH - 1, Math.floor(y / G))) * GW + Math.max(0, Math.min(GW - 1, Math.floor(x / G)));
  const tone = (x: number, y: number) => F.tone[at(x, y)], part = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : F.part[at(x, y)]);
  const DSEP = 3.1, MAXW = 2.55;
  const wOf = (t: number) => MAXW * Math.pow(smooth(0.06, 0.95, t), 0.85);

  // 1 CONTOUR LIGHT: a clean knife line just inside each edge that faces the lantern; a faint broken rim on the sky side
  const rim = (outline: P[], inset: number, only: (p: P) => boolean = () => true) => {
    const s = sample(outline, true, 5), n = s.length, area = s.reduce((a, p, i) => a + p[0] * s[(i + 1) % n][1] - s[(i + 1) % n][0] * p[1], 0), out = area > 0 ? 1 : -1;
    let run: P[] = [], fs: number[] = [];
    const flush = () => { if (run.length > 4) { let i = 0; while (i < run.length - 2) { const m = Math.min(run.length - i, 7 + Math.floor(r() * 10)), seg = run.slice(i, i + m), fav = fs.slice(i, i + m).reduce((a, b) => a + b, 0) / m; cuts.push({ pts: seg, w: taper(seg.length, 0.5 + 1.7 * fav, 0.25, 0.4), alpha: fav > 0.3 ? 0.97 : 0.8 }); i += m - 1 + (r() < 0.3 ? 1 : 0); } } run = []; fs = []; };
    s.forEach((p, i) => { const a = s[(i - 1 + n) % n], b = s[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = (ty / l) * out, ny = (-tx / l) * out, q: P = [p[0] - nx * inset, p[1] - ny * inset];
      const lx = A.lamp[0] - q[0], ly = A.lamp[1] - q[1], ll = Math.hypot(lx, ly), face = (nx * lx + ny * ly) / ll, lit = face * (1 / (1 + Math.pow(ll / 190, 2))) * 1.7, sky = Math.max(0, nx * 0.7 - ny * 0.5) * 0.3;
      const f = Math.max(lit, sky); if (f > 0.07 && part(q[0], q[1]) && only(q) && r() > (lit > sky ? 0.02 : 0.35)) { run.push(q); fs.push(clamp(f)); } else flush(); });
    flush();
  };
  rim(BODY, 1.8, (q) => !(q[0] < 292 && q[1] > 196 && q[1] < 452) && q[1] < 440);
  rim(A.outline, 1.8, (q) => q[1] < A.hip[1] - 2 || q[0] < A.hip[0] - 4);
  { const hem = sample(BODY.slice(14, 31), false, 6); let i = 0; while (i < hem.length - 3) { const m = 4 + Math.floor(r() * 6), seg = hem.slice(i, i + m).map(([x, y]) => [x, y - 2.5] as P); const fade = clamp(1 - (seg[0][0] - 300) / 230); if (seg.length > 3 && part(seg[1][0], seg[1][1]) && r() < 0.85) cuts.push({ pts: seg, w: taper(seg.length, 0.5 + 0.8 * fade, 0.3, 0.4), alpha: fade > 0.6 ? 0.97 : 0.8 }); i += m + (r() < 0.5 ? 1 : 2); } }

  // 2 THE CLOTH: evenly spaced streamlines along the fall of the sheet (Jobard & Lefer 1997), the
  // engraver's parallel line. Spacing is constant; tone is the width of the cut, so a line thins to
  // nothing as it runs into shadow and swells where the lantern reaches it.
  const hatch = function* (angOf: (x: number, y: number) => number, dsep: number, keep: (t: number) => number, alpha: number, segMin: number, segMax: number) {
    const cell = dsep, gw = Math.ceil(W / cell), gh = Math.ceil(H / cell), grid: number[][] = Array.from({ length: gw * gh }, () => []), px: number[] = [], py: number[] = [];
    const near = (x: number, y: number, d: number, self = -1, selfFrom = 0) => { const gx = Math.floor(x / cell), gy = Math.floor(y / cell), d2 = d * d; for (let j = Math.max(0, gy - 1); j <= Math.min(gh - 1, gy + 1); j++) for (let i = Math.max(0, gx - 1); i <= Math.min(gw - 1, gx + 1); i++) for (const q of grid[j * gw + i]) { if (q >= selfFrom && self >= 0) continue; const dx = px[q] - x, dy = py[q] - y; if (dx * dx + dy * dy < d2) return true; } return false; };
    const put = (x: number, y: number) => { const q = px.length; px.push(x); py.push(y); grid[Math.floor(y / cell) * gw + Math.floor(x / cell)].push(q); };
    const dirAt = (x: number, y: number): P => { const a = angOf(x, y); return [Math.cos(a), Math.sin(a)]; };
    const queue: P[] = [];
    const line = (x0: number, y0: number) => {
      const grp = (p: number) => p, p0 = grp(part(x0, y0)); if (!p0 || keep(tone(x0, y0)) <= 0 || near(x0, y0, dsep)) return;
      const from = px.length, halves: P[][] = [];
      for (const sg of [1, -1]) { let x = x0, y = y0, [dx, dy] = dirAt(x, y); dx *= sg; dy *= sg; const h: P[] = [];
        for (let s = 0; s < 400; s++) { let [ex, ey] = dirAt(x, y); if (ex * dx + ey * dy < 0) { ex = -ex; ey = -ey; } dx = ex; dy = ey; const nx = x + dx, ny = y + dy; if (grp(part(nx, ny)) !== p0 || near(nx, ny, dsep * 0.5, 1, from)) break; x = nx; y = ny; h.push([x, y]); }
        halves.push(h); }
      const pts: P[] = [...halves[1].reverse(), [x0, y0], ...halves[0]]; if (pts.length < 4) return;
      pts.forEach(([x, y]) => put(x, y));
      for (let i = 0; i < pts.length; i += 3) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; queue.push([pts[i][0] - (ty / l) * dsep, pts[i][1] + (tx / l) * dsep], [pts[i][0] + (ty / l) * dsep, pts[i][1] - (tx / l) * dsep]); }
      // the knife lifts and bites again: one streamline becomes several cuts, each tapered at both ends
      let i = 0; while (i < pts.length - 2) { const tl = tone(pts[i][0], pts[i][1]), m = Math.min(pts.length - i, Math.round((segMin + r() * (segMax - segMin)) * (1 + 2.5 * tl * tl))), seg = pts.slice(i, i + m); if (seg.length > 8) { const tp = taper(seg.length, 1, 0.18, 0.3), w = seg.map((p, j) => tp[j] * wOf(keep(tone(p[0], p[1])))); if (Math.max(...w) > 0.25) cuts.push({ pts: seg, w, alpha }); } i += m + (tl > 0.6 || part(pts[i][0], pts[i][1]) === PART.head ? 0 : 1 + Math.floor(r() * 2)); }
    };
    const X0 = Math.min(236, Math.min(...A.outline.map((p) => p[0])) - 4), Y0 = Math.min(70, Math.min(...A.outline.map((p) => p[1])) - 4);
    for (let y = Y0; y < 524; y += dsep * 2.2) { yield; for (let x = X0; x < 520; x += dsep * 2.2) { line(x + (r() - 0.5) * dsep, y + (r() - 0.5) * dsep); while (queue.length) { const [qx, qy] = queue.shift()!; line(qx, qy); } } }
  };
  yield* hatch((x, y) => F.ang[at(x, y)], DSEP, (t) => t, 0.95, 14, 46);
  // 3 THE CROSSING SET, lights only: across the fall at about 75°, so the lights close up into scraped areas
  yield* hatch((x, y) => F.ang[at(x, y)] + 0.62, DSEP * 1.3, (t) => clamp((t - 0.62) / 0.38), 0.8, 24, 60);
  // 4 DETAIL: the knuckles' lit edges, read through the cloth
  KNUCKLES.forEach(([a, b], k) => { const c = A.at(a, b - 3); const pts: P[] = sample([[c[0] - 3, c[1] + 1], c, [c[0] + 3, c[1] + 1.5]], false, 3); if (k < 3) cuts.push({ pts, w: taper(pts.length, 1, 0.3, 0.5), alpha: 0.97 }); });
  GEO.set(key, cuts); return cuts;
}
export const buildCuts = (env: Env, cel: number) => drain(cutsGen(env, cel));

// ---------------------------------------------------------------- sprites
// fist = true: only the fist, drawn again over the lantern's bail so the wire goes INTO the hand
export const celSprite = (env: Env, cel: number, fist = false): Sprite => bake(env, `ghost:cel:${cel}${fist ? ":fist" : ""}`, (g) => {
  const A = armGeo(thetaOf(cel)), cuts = buildCuts(env, cel), body = sample(BODY, true, 6), R = 21;
  const hi = new Path2D(), lo = new Path2D(), nearFist = (c: Cut) => c.pts.some((p) => Math.hypot(p[0] - A.fist[0], p[1] - A.fist[1]) < R + 3);
  cuts.forEach((c) => { if (!fist || nearFist(c)) trace(c.alpha > 0.9 ? hi : lo, ribbon(c)); });
  const box: P[] = fist ? [[A.fist[0] - R, A.fist[1] - R], [A.fist[0] + R, A.fist[1] + R]] : [...body, ...A.outline];
  const clipTo = (c: Ctx) => { if (!fist) return; c.beginPath(); c.arc(A.fist[0], A.fist[1], R, 0, TAU); c.clip(); };
  // the board inside the figure: it occludes whatever is behind it on the page
  g.group("plain", () => { const c = g.cur; g.mark(box, 2); c.save(); clipTo(c); c.fillStyle = BOARD; c.beginPath(); [body, A.outline].forEach((s) => { s.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }); c.fill("nonzero"); c.restore(); });
  const cutAll = (alpha: number, textures: string[]) => g.group("plain", () => { const c = g.cur; g.mark(box, 4); c.save(); clipTo(c); c.fillStyle = CLAY; c.globalAlpha = 0.97; c.fill(hi); c.globalAlpha = 0.8; c.fill(lo); c.restore(); c.globalAlpha = 1; }, { alpha, textures });
  cutAll(0.55, []);                 // the cut, clean
  cutAll(1, ["draftTooth"]);        // and the clay chipping at its edges
}, { raw: true });

// the lantern, in its own frame: (0,0) is the grip inside the fist; it hangs along +y
export const LS = 1.32;
const LANTERN = { bailR: 19, capY: [24, 34], globe: [34, 66], collarY: [66, 71], tank: [71, 84], tankW: 25, tubeX: 21 } as const;
const lanternSprite = (env: Env): Sprite => bake(env, "ghost:lantern", (g) => {
  const r = rng(77), Lz = LANTERN, F: P = [0, 52];
  g.push(W / 2, H / 2, LS);
  g.group("plain", () => {
    const c = g.cur; g.mark([[-34, -8], [34, 92]], 2);
    const line = (pts: P[], w: number, a = 0.95) => { c.fillStyle = CLAY; const s = sample(pts, false, 6); const p = new Path2D(); trace(p, ribbon({ pts: s, w: taper(s.length, w, 0.12, 0.25), alpha: a })); c.globalAlpha = a; c.fill(p); c.globalAlpha = 1; };
    const solid = (pts: P[], col: string) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
    const globe = (y: number) => { const t = (y - Lz.globe[0]) / (Lz.globe[1] - Lz.globe[0]); return 10 + 8.5 * Math.sin(Math.PI * clamp(t)) + 2 * t; };
    // knock out the board under the whole lantern
    const sil: P[] = [[-14, Lz.capY[0] - 2], [14, Lz.capY[0] - 2], [Lz.tubeX + 3, 26], [Lz.tubeX + 3, Lz.tank[0]], [Lz.tankW, Lz.tank[0] + 3], [Lz.tankW, Lz.tank[1] - 2], [Lz.tankW - 3, Lz.tank[1]], [-Lz.tankW + 3, Lz.tank[1]], [-Lz.tankW, Lz.tank[1] - 2], [-Lz.tankW, Lz.tank[0] + 3], [-Lz.tubeX - 3, Lz.tank[0]], [-Lz.tubeX - 3, 26]];
    solid(sil, BOARD);
    c.fillStyle = CLAY;
    c.fillStyle = CLAY; c.beginPath(); c.ellipse(F[0], F[1] + 1, 8, 9, 0, 0, TAU); c.globalAlpha = 0.96; c.fill(); c.globalAlpha = 1;
    // the glass: its rim catches the flame; inside, cuts radiate from the flame and close up near it
    for (let i = 0; i < 120; i++) { const a = (i / 120) * TAU + (r() - 0.5) * 0.04, rays: P[] = []; for (let d = 6; d < 26; d += 1.2) { const x = F[0] + Math.cos(a) * d, y = F[1] + Math.sin(a) * d * 1.05; if (y < Lz.globe[0] + 1 || y > Lz.globe[1] - 1 || Math.abs(x) > globe(y) - 0.8) break; rays.push([x, y]); } if (rays.length > 2) { const p = new Path2D(); trace(p, ribbon({ pts: rays, w: rays.map((_, j) => 1.5 * (1 - j / rays.length) + 0.2), alpha: 0.9 })); c.globalAlpha = 0.75 + 0.2 * r(); c.fill(p); } }
    c.globalAlpha = 1;
    for (const sg of [-1, 1]) { const pts: P[] = []; for (let y = Lz.globe[0]; y <= Lz.globe[1]; y += 2) pts.push([sg * globe(y), y]); line(pts, sg < 0 ? 1.6 : 0.9, sg < 0 ? 0.97 : 0.75); }
    // the wire guards across the globe, lit where they cross in front of the flame
    [44, 56].forEach((y) => line([[-globe(y) - 0.5, y], [0, y + 2.2], [globe(y) + 0.5, y]], 0.7, 0.8));
    // the top cap: a vented dome, lit from beneath by the flame; cross-contour bands
    for (let k = 0; k < 4; k++) { const y = Lz.capY[0] + 2 + k * 2.4, w = 9 + k * 2.4; line([[-w, y + 1], [0, y - 0.6], [w, y + 1]], 0.55 + k * 0.25, 0.7 + k * 0.07); }
    line([[-15, Lz.capY[1]], [0, Lz.capY[1] + 1.5], [15, Lz.capY[1]]], 1.6, 0.97);            // the cap's lip, right over the flame
    [-6, -2, 2, 6].forEach((x) => solid([[x - 0.9, Lz.capY[0] + 4], [x + 0.9, Lz.capY[0] + 4], [x + 0.9, Lz.capY[0] + 6], [x - 0.9, Lz.capY[0] + 6]], BOARD));
    // the side air tubes: one bright knife line on the edge that faces the glass, a fainter one outside
    for (const sg of [-1, 1]) { line([[sg * (Lz.tubeX - 1.2), 27], [sg * (Lz.tubeX - 1.2), Lz.tank[0] - 1]], sg < 0 ? 1.3 : 0.8, sg < 0 ? 0.95 : 0.7); line([[sg * (Lz.tubeX + 1.5), 29], [sg * (Lz.tubeX + 1.5), Lz.tank[0] - 2]], 0.5, 0.5); line([[sg * 13, 27], [sg * Lz.tubeX, 26], [sg * (Lz.tubeX + 1), 28]], 0.9, 0.85); }
    // burner collar and the fount: horizontal bands that follow the cylinder, the top edge lit
    line([[-14, Lz.collarY[0]], [14, Lz.collarY[0]]], 1.4, 0.97); line([[-13, Lz.collarY[1] - 1], [0, Lz.collarY[1] - 0.2], [13, Lz.collarY[1] - 1]], 0.7, 0.7);
    line([[-Lz.tankW + 1, Lz.tank[0] + 2.4], [0, Lz.tank[0] + 0.6], [Lz.tankW - 1, Lz.tank[0] + 2.4]], 1.5, 0.97);
    for (let k = 1; k < 5; k++) { const y = Lz.tank[0] + 2 + k * 2.4, fade = 1 - k / 5; line([[-Lz.tankW + 1.5, y], [-6, y + 1.1], [6, y + 1.1], [Lz.tankW - 8 - k * 2, y]], 0.4 + 0.8 * fade, 0.55 + 0.4 * fade); }
    // the bail: a wire semicircle from the cap's ears up into the fist (the top third is inside the fist)
    for (const sg of [-1, 1]) { const pts: P[] = []; for (let a = 0; a <= Math.PI / 2 + 1e-6; a += Math.PI / 24) { const y = (Lz.capY[0] + 3) * (1 - Math.sin(a)); if (y < 1) break; pts.push([sg * Lz.bailR * Math.cos(a), y]); } line(pts, sg < 0 ? 1.1 : 0.7, sg < 0 ? 0.95 : 0.75); }
    [[-Lz.bailR, Lz.capY[0] + 3], [Lz.bailR, Lz.capY[0] + 3]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 1.7, 0, TAU); c.globalAlpha = 0.9; c.fill(); c.globalAlpha = 1; });
  });
  g.pop();
}, { raw: true });

// ---------------------------------------------------------------- the eyes, live (cheap, and they carry the attention)
export type Pose = { theta: number; face: P; look: P; lean: number; float: number; sway: number; swing: number; wave: number; eyes: "open" | "happy" | "worried"; brow: number; blink: boolean; alpha: number; rise: number; squash: number; flick: number; shrug: number; wipe: number };
const EYE_DX = 21, EYE_Y = 146;
const drawEyes = (ctx: Ctx, env: Env, p: Pose, dx: (y: number) => number) => {
  const k = env.scale;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  for (const sg of [-1, 1]) {
    // the face slides over the dome as the head turns: eye holes foreshorten toward the edge
    const fx = clamp(p.face[0], -1, 1), fy = clamp(p.face[1], -1, 1), ex = HC[0] - 2 + fx * 20 + sg * EYE_DX * (1 - 0.22 * Math.max(0, sg * fx)), ey = EYE_Y + fy * 12 + p.rise, cx = ex + dx(ey);
    const wN = 8.4 * (1 - 0.35 * Math.max(0, sg * fx)), h = 11.6, tilt = p.eyes === "worried" ? -sg * 0.32 : sg * 0.08;
    ctx.save(); ctx.translate(cx, ey); ctx.rotate(tilt);
    ctx.beginPath();
    if (p.blink && p.eyes !== "happy") { ctx.moveTo(-wN, 0); ctx.quadraticCurveTo(0, 2.2, wN, 0); ctx.quadraticCurveTo(0, -1.2, -wN, 0); }
    else if (p.eyes === "happy") { ctx.moveTo(-wN - 1, 2); ctx.quadraticCurveTo(0, -h - 3, wN + 1, 2); ctx.quadraticCurveTo(0, -h + 3, -wN - 1, 2); }
    else { ctx.moveTo(0, -h); ctx.bezierCurveTo(wN * 1.25, -h, wN * 1.1, h * 0.85, 0, h); ctx.bezierCurveTo(-wN * 1.1, h * 0.85, -wN * 1.25, -h, 0, -h); }
    ctx.fillStyle = BOARD; ctx.fill();
    // the cut edge of the cloth catches the lantern on the far, upper-right inside of the hole
    ctx.strokeStyle = CLAY; ctx.lineCap = "round"; ctx.globalAlpha = 0.9; ctx.lineWidth = 1.1;
    if (p.eyes !== "happy" && !p.blink) { ctx.beginPath(); ctx.ellipse(0, 0, wN * 0.82, h * 0.86, 0, -1.45, 0.25); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(-wN * 0.7, -h * 0.42); ctx.quadraticCurveTo(0, -h + 0.6, wN * 0.7, -h * 0.42); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.restore();
    // the glint: something in there looking out at you
    if (p.eyes !== "happy" && !p.blink) { const [gx, gy] = p.look; ctx.fillStyle = CLAY; ctx.beginPath(); ctx.arc(cx + gx * 3.4, ey + gy * 4.4 + 1, 2, 0, TAU); ctx.fill(); }
    // the lid: one knife cut along the fold of cloth over the hole. Worried, its inner end rises.
    { const b = p.brow, up = p.eyes === "happy" ? 3 : 0, by = ey - h - 4.5 - up + 2 * b, rot = sg * (0.46 * b - 0.06);
      ctx.save(); ctx.translate(cx, by); ctx.rotate(rot); ctx.fillStyle = CLAY; ctx.globalAlpha = 0.95;
      ctx.beginPath(); ctx.moveTo(-wN - 2, 1.2); ctx.quadraticCurveTo(0, -2.6 - up, wN + 2, 1.2); ctx.quadraticCurveTo(0, -0.4 - up, -wN - 2, 1.2); ctx.fill();
      ctx.globalAlpha = 1; ctx.restore(); }
  }
  // the mouth: a small hole cut lower on the sheet, below and between the eyes
  { const fx = clamp(p.face[0], -1, 1), fy = clamp(p.face[1], -1, 1), my = EYE_Y + 27 + fy * 11 + p.rise, mx = HC[0] - 2 + fx * 22 + dx(my), wm = 5.2 * (1 - 0.3 * Math.abs(fx));
    ctx.fillStyle = BOARD; ctx.beginPath();
    if (p.eyes === "happy") { ctx.moveTo(mx - wm - 2, my - 1); ctx.quadraticCurveTo(mx, my + 8, mx + wm + 2, my - 1); ctx.quadraticCurveTo(mx, my + 2.5, mx - wm - 2, my - 1); }
    else if (p.eyes === "worried") { ctx.moveTo(mx - wm, my + 1.5); ctx.quadraticCurveTo(mx - wm * 0.5, my - 2.4 * (0.5 + p.brow), mx, my); ctx.quadraticCurveTo(mx + wm * 0.5, my + 2.4, mx + wm, my - 0.5); ctx.quadraticCurveTo(mx, my + 3.6, mx - wm, my + 1.5); }
    else { ctx.moveTo(mx - wm, my - 0.6); ctx.quadraticCurveTo(mx, my + 4.2, mx + wm, my - 0.6); ctx.quadraticCurveTo(mx, my + 1.6, mx - wm, my - 0.6); }
    ctx.fill();
    // its lower edge catches the lantern from below
    ctx.strokeStyle = CLAY; ctx.globalAlpha = 0.85; ctx.lineWidth = 1; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(mx - wm * 0.6, my + 3.4); ctx.quadraticCurveTo(mx, my + 5 + (p.eyes === "happy" ? 3 : 0), mx + wm * 0.6, my + 3.4); ctx.stroke(); ctx.globalAlpha = 1; }
};

// the flame and its scraped halo: the only colour in the picture
const drawFlame = (ctx: Ctx, env: Env, at: P, swing: number, flick: number, size: number) => {
  const k = env.scale, f = flick;
  ctx.setTransform(k, 0, 0, k, 0, 0); ctx.translate(at[0], at[1]); ctx.rotate(swing); ctx.scale(LS, LS);
  ctx.translate(0, 56); ctx.scale(size, size); ctx.translate(0, -56);
  const h = 11 + 1.6 * Math.sin(f * 37) + 0.9 * Math.sin(f * 91 + 1), w = 3.5 + 0.4 * Math.sin(f * 61), lean = -swing * 9 + 0.8 * Math.sin(f * 53 + 2);
  ctx.translate(0, 52 + 4);
  ctx.fillStyle = FLAME; ctx.globalAlpha = 0.28;
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.1, l = 5 + ((i * 7 + Math.floor(Math.round((f * LOOP) / TAU) / 3)) % 5) * 1.1; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 7, -4 + Math.sin(a) * 7); ctx.lineTo(Math.cos(a + 0.05) * (7 + l), -4 + Math.sin(a + 0.05) * (7 + l)); ctx.lineTo(Math.cos(a - 0.05) * (7 + l), -4 + Math.sin(a - 0.05) * (7 + l)); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.moveTo(-w, 0); ctx.bezierCurveTo(-w * 1.1, -h * 0.45, lean - 0.6, -h * 0.8, lean, -h); ctx.bezierCurveTo(lean + 0.6, -h * 0.8, w * 1.1, -h * 0.45, w, 0); ctx.bezierCurveTo(w * 0.6, 2.4, -w * 0.6, 2.4, -w, 0); ctx.fill();
  ctx.fillStyle = "#fff4dc"; ctx.beginPath(); ctx.moveTo(-w * 0.45, -0.5); ctx.bezierCurveTo(-w * 0.5, -h * 0.35, lean * 0.5, -h * 0.55, lean * 0.5, -h * 0.62); ctx.bezierCurveTo(lean * 0.5 + 0.4, -h * 0.45, w * 0.5, -h * 0.3, w * 0.45, -0.5); ctx.closePath(); ctx.fill();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
};

// ---------------------------------------------------------------- the frame
export const drawGhost = (ctx: Ctx, env: Env, p: Pose) => {
  const k = env.scale, DW = Math.round(W * k), DH = Math.round(H * k), uc = ((clamp(p.theta, THETA_MIN, THETA_MAX) - THETA_MIN) / (THETA_MAX - THETA_MIN)) * (CELS - 1);
  const c0 = Math.floor(uc), c1 = Math.min(CELS - 1, c0 + 1), fr = Math.round((uc - c0) * 8) / 8, cel = fr >= 0.5 ? c1 : c0, S = celSprite(env, c0), A = armGeo(thetaOf(cel)), Ac = armGeo(p.theta);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, DW, DH);
  if (p.alpha <= 0) return;
  // the sheet moves as cloth: the top leans, the hem lags and a slow wave runs down it
  const pivotY = 330, dx = (y: number) => p.lean * (pivotY - y) / 250 + p.sway * Math.pow(smooth(280, 520, y), 1.4) * Math.sin(p.wave - y / 46) * 4;
  const oy = p.float + p.rise, STRIP = 6;
  // the shrug: the shoulders and everything they carry lift; the hem stays where it hangs
  const lift = (ly: number) => p.shrug * (4 * (1 - smooth(176, 212, ly)) - 12 * smooth(176, 216, ly) * (1 - smooth(262, 440, ly)));
  const Y = (ly: number) => ((ly - 520) * p.squash + 520 + oy + lift(ly)) * k;
  // the exit: the ink floods back over the clay from the hem up, a ragged front, flame last
  if (p.wipe > 0) { const front = (x: number) => 548 - 600 * p.wipe + 9 * Math.sin(x * 0.083 + 1.3) + 5 * Math.sin(x * 0.217) + 3 * Math.sin(x * 0.61 + 2); ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= W; x += 6) ctx.lineTo(x * k, front(x) * k); ctx.lineTo(W * k, 0); ctx.closePath(); ctx.clip(); }
  ctx.globalAlpha = p.alpha;
  const sheet = (Sp: Sprite, a: number) => { ctx.globalAlpha = a; for (let y = 0; y < Sp.h; y += STRIP) { const h = Math.min(STRIP, Sp.h - y), ly = (Sp.y + y) / k, y0 = Y(ly); ctx.drawImage(Sp.c, 0, y, Sp.w, h, Sp.x + dx(ly) * k, y0, Sp.w, Y(ly + h / k) - y0 + 0.5); } };
  sheet(S, p.alpha); if (fr > 0 && c1 !== c0) sheet(celSprite(env, c1), p.alpha * fr);   /* between two drawn poses: the next one dissolves over, so the arm never steps */
  ctx.globalAlpha = 1;
  const pose = { ...p, rise: oy + lift(EYE_Y) } as Pose;
  if (p.alpha > 0) { ctx.globalAlpha = p.alpha; drawEyes(ctx, env, pose, dx); ctx.globalAlpha = 1; }
  // the lantern hangs from the fist and swings about the grip
  const L = lanternSprite(env), fl = lift(Ac.fist[1]), grip: P = [Ac.fist[0] + dx(Ac.fist[1]), Ac.fist[1] + oy + fl], sw = p.swing;
  const c = Math.cos(sw), s = Math.sin(sw);
  ctx.globalAlpha = p.alpha;
  ctx.setTransform(c, s, -s, c, grip[0] * k, grip[1] * k); ctx.drawImage(L.c, L.x - (W / 2) * k, L.y - (H / 2) * k);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (p.wipe <= 0) drawFlame(ctx, env, grip, sw, p.flick, 1);
  { const Fs = celSprite(env, cel, true), fy = (Fs.y / k - 520) * p.squash + 520, ox = Ac.fist[0] - A.fist[0], oy2 = Ac.fist[1] - A.fist[1]; ctx.drawImage(Fs.c, Math.round(Fs.x + (dx(A.fist[1]) + ox) * k), Math.round((fy + oy + oy2 + fl) * k)); }
  ctx.globalAlpha = 1;
  if (p.wipe > 0) { ctx.restore(); const fs = 1 - smooth(0.82, 1, p.wipe); if (fs > 0) drawFlame(ctx, env, grip, sw, p.flick, fs); }   // the flame goes out last, unclipped
  ctx.setTransform(1, 0, 0, 1, 0, 0);
};

// ---------------------------------------------------------------- input → pose
const FACE_C: P = [HC[0], EYE_Y];
const searchAngle = (d: Discrete): number => {
  const r = d.rects.search; if (!r) return 168; const c = centre(r), dx = c[0] - SH[0], dy = c[1] - SH[1];
  const a = (Math.atan2(dy, dx) * 180) / Math.PI; return clamp(a < 0 ? a + 360 : a, 122, 196);
};
const wants = (d: Discrete): number => {
  if (d.state === "found" || d.state === "searching") return 206;
  if (d.state === "busy" || attentionOf(d) === "search") return searchAngle(d);
  return THETA_REST;
};
const lookAt = (d: Discrete): P => { const a = attentionOf(d); if (a && d.rects[a]) return centre(d.rects[a]); return d.pointer ?? [FACE_C[0] - 60, FACE_C[1] + 160]; };
export const ghostGuide: Piece = {
  meta: { title: "Ghost guide", W, H, loop: LOOP, alt: "A scratchboard ghost holding a lantern toward the address field." },
  input: {
    springs: {
      look: { omega: 0.3, target: (d) => lookAt(d) },              // the glint: quick
      head: { omega: 0.1, target: (d) => lookAt(d) },              // the face on the dome: a beat behind
      arm: { omega: 0.09, zeta: 0.86, target: (d) => wants(d) },   // the arm: heavy, one faint overshoot
      lean: { omega: 0.07, target: (d) => (d.state === "error" ? 7 : attentionOf(d) === "search" || d.state === "busy" ? -12 : d.state === "found" ? 0 : -2) },
      busy: { omega: 0.08, target: (d) => (d.state === "busy" ? 1 : 0) },
    },
  },
  bake: function* (env) {
    const one = function* (c: number) { yield* cutsGen(env, c); yield; celSprite(env, c); celSprite(env, c, true); yield; };
    const r = celOf(THETA_REST); yield* one(r); lanternSprite(env);
    yield "ready";   // the host may show the piece now and keep baking in idle time
    const order = Array.from({ length: CELS }, (_, i) => i).filter((i) => i !== r).sort((a, b) => Math.abs(a - r) - Math.abs(b - r));
    for (const c of order) yield* one(c);
  },
  draw: (ctx, t, env, s) => drawGhost(ctx, env, poseAt(t, s)),
};

export const poseAt = (t: number, s: InputState): Pose => {
  const R = s.reduced, lt = ((t % LOOP) + LOOP) % LOOP, ph = (TAU * lt) / LOOP;   /* the loop phase from the tick mod the loop: t and t + LOOP are the same float */
  const look = s.spring.look as P, head = s.spring.head as P;
  const g = gaze(FACE_C, look, 1, 140), hd = gaze(FACE_C, head, 1, 260);
  const p: Pose = { theta: s.spring.arm as number, face: [hd[0] * 0.7, hd[1] * 0.55], look: g, lean: s.spring.lean as number, float: 0, sway: 1, swing: 0, wave: ph * 2, eyes: "open", brow: 0, blink: false, alpha: 1, rise: 0, squash: 1, flick: ph, shrug: 0, wipe: 0 };
  // IDLE, three cycles that never line up: the float (4 s), the cloth wave (2.7 s) and the lantern's
  // pendulum (1.6 s, lagging the float), so the silhouette is never the same twice in a second
  if (!R) { p.float = 9 * Math.sin(ph * 2) + 2 * Math.sin(ph * 5 + 1); p.sway = 2.3; p.wave = ph * 3; p.swing = 0.09 * Math.sin(ph * 5 + 0.6) + 0.03 * Math.sin(ph * 2 - 1.2); }
  else { p.theta = wants(s); p.face = [-0.35, 0.5]; p.look = [-0.6, 0.7]; p.lean = 0; p.sway = 0; p.flick = 0; }
  if (!R) { p.blink = (lt >= 150 && lt < 157) || (lt >= 382 && lt < 388) || (lt >= 396 && lt < 402); }
  // LOADING: the lantern swings wider and faster as it searches, easing in and out with the state
  // a pendulum of about ±10° and a 1.14 s period (480/7 ticks), its amplitude riding the busy spring;
  // each keystroke kicks it (the kick starts at zero angle, so it adds speed, never a jump)
  const busy = R ? 0 : (s.spring.busy as number); if (busy > 0.001) { p.swing += busy * 0.175 * Math.sin((TAU * 7 * t) / LOOP); p.sway += busy * 1.2; }
  if (!R) { const ks = ticksSince(s, "key:search"); if (ks < 160) p.swing += 0.07 * Math.exp(-ks / 50) * Math.sin((TAU * 7 * ks) / LOOP); }
  // LEAVE: a quick lift that accelerates up and out; the hem trails and the lantern swings back
  // round 3: it all happens inside the canvas. A 44 px lift that accelerates, while the ink floods back
  // over the clay from the hem up; the flame goes out last.
  const go = clip(s, "state:leaving", 44); if (go || s.state === "leaving") { const u = go ? go.u : 1, a = u * u; p.blink = false; if (R) p.alpha = 1 - u; else { p.rise = -44 * a; p.sway += 3 * u; p.swing -= 0.35 * Math.sin(Math.PI * u); p.wipe = smooth(0.08, 1, u) * 1.02; if (u >= 1) p.alpha = 0; } }
  // NOT FOUND: a shrug. A small dip, the shoulders rise, a hold, the settle; eyes slant worried throughout
  // round 3: a dip (6 ticks), both shoulders up 12 px (10), a 0.4 s hold (24), a settle that overshoots (40)
  const shrug = clip(s, "state:error", 80); if (shrug || s.state === "error") { p.eyes = "worried"; p.blink = false; p.brow = 1;
    if (shrug && !R) { const f = shrug.f, dip = f < 6 ? Math.sin((Math.PI * f) / 6) : 0, v = (f - 40) / 40;
      p.shrug = f < 6 ? 0 : f < 16 ? ease((f - 6) / 10) : f < 40 ? 1 : Math.exp(-2.2 * v) * Math.cos(Math.PI * 1.5 * v) * (1 - v * v * v);   // dips about 2.5 px below rest, then lands
      p.brow = f < 6 ? f / 6 : 1; p.rise += 4 * dip; p.squash = 1 - 0.03 * dip; p.swing += 0.1 * Math.sin((Math.PI * f) / 20) * Math.exp(-f / 40); } }
  if (s.state === "found") p.eyes = "happy";
  return p;
};
