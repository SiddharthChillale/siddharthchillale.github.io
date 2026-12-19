// The two ASCII scenes that frame every page: a band of fronds and blossoms
// that hangs from the top edge, and a low range of blue mountains with a thin
// treeline for the foot. Both are built once per size as a field of values and
// pigments, then drawn as characters by <AsciiBand>.


export interface FieldT {
  cols: number;
  rows: number;
  val: Float32Array;
  pig: Uint8Array;
  stamp(x: number, y: number, v: number, pg: number, force?: boolean): void;
  line(x0: number, y0: number, x1: number, y1: number, v0: number, v1: number, pg: number, force?: boolean): void;
}

export var CW = 8, CH = 12, RAMP = ' .:-=+*oxO0#%@';
export function hash(i: number, j: number, s: number) { var h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
export function vnoise(x: number, y: number, s: number) {
  var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u), lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v);
}
function fbm(x: number, y: number, s: number) { return vnoise(x, y, s) * 0.5 + vnoise(x * 2, y * 2, s + 1) * 0.3 + vnoise(x * 4, y * 4, s + 2) * 0.2; }
export function smooth(a: number, b: number, x: number) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function rng(seed: number) { var a = seed; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function Field(this: any, cols: number, rows: number) { this.cols = cols; this.rows = rows; this.val = new Float32Array(cols * rows); this.pig = new Uint8Array(cols * rows); }
Field.prototype.stamp = function (this: any, x: number, y: number, v: number, pg: number, force?: boolean) {
  var c = Math.floor(x / CW), r = Math.floor(y / CH);
  if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return;
  var i = r * this.cols + c;
  if (force || v > this.val[i]) { this.val[i] = v; this.pig[i] = pg; }
};
Field.prototype.line = function (this: any, x0: number, y0: number, x1: number, y1: number, v0: number, v1: number, pg: number, force?: boolean) {
  var n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3));
  for (var i = 0; i <= n; i++) { var t = i / n; this.stamp(lerp(x0, x1, t), lerp(y0, y1, t), lerp(v0, v1, t), pg, force); }
};
Field.prototype.at = function (this: any, x: number, y: number) { var c = Math.floor(x / CW), r = Math.floor(y / CH); if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return -1; return r * this.cols + c; };

/* banner: ferns, leaves and blossoms hanging from the top edge */
export function buildBanner(cols: number, rows: number): FieldT {
  var F: FieldT = new (Field as any)(cols, rows), W = cols * CW, H = rows * CH, R = rng(42);
  // mottled sage wash, paper showing through
  for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
    var n = fbm(c * 0.06, r * 0.1, 5), tone = vnoise(c * 0.035, r * 0.06, 17), top = 1 - (r / rows) * 0.4;
    if (n > 0.37) { var i = r * cols + c; F.val[i] = Math.min(0.2, ((n - 0.37) * 0.9 + 0.07) * top); F.pig[i] = tone < 0.28 ? 5 : (tone < 0.7 ? 1 : (tone < 0.84 ? 2 : 6)); }
  }
  function frond(x: number, y: number, ang: number, len: number, curl: number, size: number, pg: number) {
    var steps = Math.ceil(len / 5), a = ang, px = x, py = y;
    for (var i = 0; i < steps; i++) {
      var t = i / steps;
      px += Math.cos(a) * 5; py += Math.sin(a) * 5; a += curl * (0.3 + t) / steps * 3.2;
      F.stamp(px, py, 0.8, 4, false);
      if (i % 2 === 0) {
        var l = size * Math.pow(Math.sin(Math.PI * (0.1 + 0.9 * t)), 0.8) * (1 - t * 0.45);
        for (var s = -1; s <= 1; s += 2) {
          var pa = a + s * (1.05 + 0.25 * t);
          var q = (R() < 0.18 ? 5 : pg), ex = px + Math.cos(pa) * l, ey = py + Math.sin(pa) * l, vv = 0.75 + R() * 0.25;
          F.line(px, py, ex, ey, vv, 0.3, q, false);
          F.line(px, py + 5, ex, ey + 5, vv * 0.8, 0.25, q, false);
        }
      }
    }
    return { x: px, y: py };
  }
  function leaf(x: number, y: number, ang: number, len: number, wid: number, pg: number) {
    var ax = Math.cos(ang), ay = Math.sin(ang), px = -ay, py = ax;
    for (var u = 0; u <= 1; u += 0.04) for (var s = -1; s <= 1; s += 0.2) {
      var w = wid * Math.pow(Math.sin(Math.PI * u), 0.8) * s;
      F.stamp(x + ax * len * u + px * w, y + ay * len * u + py * w, 0.3 + 0.3 * (1 - Math.abs(s)) + 0.15 * R(), pg, false);
    }
    F.line(x, y, x + ax * len, y + ay * len, 0.9, 0.7, 4, true);
    for (var k = 1; k < 7; k++) {
      var u0 = k / 7, bx = x + ax * len * u0, by = y + ay * len * u0, w2 = wid * Math.sin(Math.PI * u0) * 0.95;
      [-1, 1].forEach(function (s: number) { F.line(bx, by, bx + ax * len * 0.1 + px * w2 * s, by + ay * len * 0.1 + py * w2 * s, 0.7, 0.35, 3, false); });
    }
  }
  function blossom(x: number, y: number, rad: number) {
    var rot = R() * 6.28, rose = R() < 0.55;
    for (var yy = -rad; yy <= rad; yy += 3) for (var xx = -rad; xx <= rad; xx += 3) {
      var d = Math.hypot(xx, yy), th = Math.atan2(yy, xx);
      if (d > rad) continue;
      var pf = 0.5 + 0.5 * Math.cos(5 * (th + rot));
      if (d > rad * (0.45 + 0.55 * pf)) continue;
      var v = (1 - d / rad * 0.6) * (0.5 + 0.5 * pf);
      F.stamp(x + xx, y + yy, 0.35 + v * 0.6, (d < 4) ? 8 : (rose ? (pf > 0.6 ? 7 : 6) : (pf > 0.6 ? 6 : 7)), true);
    }
  }
  // fronds along the top edge, two layers
  var x = -10, k = 0;
  while (x < W + 20) {
    var centre = Math.abs(x - W / 2) < 300, sc = centre ? 0.62 : 1;
    var len = (110 + R() * 130) * sc, ang = Math.PI / 2 + (R() - 0.5) * 0.9;
    var tip = frond(x, -4, ang, len, (R() - 0.5) * 2.4, (28 + R() * 18) * (centre ? 0.8 : 1), [2, 3, 2, 5][k % 4]);
    if (R() < 0.3 && !centre) blossom(tip.x, tip.y, 10 + R() * 8);
    x += 26 + R() * 40; k++;
  }
  x = 30;
  while (x < W) {
    var cen = Math.abs(x - W / 2) < 280;
    if (!cen || R() < 0.3) leaf(x, -6, Math.PI / 2 + (R() - 0.5) * 0.9, (45 + R() * 70) * (cen ? 0.7 : 1), 11 + R() * 10, R() < 0.5 ? 1 : 2);
    x += 60 + R() * 80;
  }
  for (var b = 0; b < W / 100; b++) {
    var bx = R() * W, cen2 = Math.abs(bx - W / 2) < 260;
    blossom(bx, 22 + R() * (cen2 ? 40 : 110), 13 + R() * 10);
  }
  return F;
}

/* footer: a forest skyline in front of blue mountains */
export function buildFooter(cols: number, rows: number): FieldT {
  var F: FieldT = new (Field as any)(cols, rows), W = cols * CW, H = rows * CH, R = rng(11);
  // ridged noise gives peaks; two ranges, the far one paler
  function ridge(x: number, base: number, amp: number, sc: number, seed: number) {
    var n = vnoise(x * sc, 0.5, seed) * 0.62 + vnoise(x * sc * 2.3, 1.5, seed + 1) * 0.28 + vnoise(x * sc * 5.1, 2.5, seed + 2) * 0.1;
    var r = 1 - Math.abs(2 * n - 1);
    return base - amp * Math.pow(r, 0.85);
  }
  var farY = function (x: number) { return ridge(x, H * 0.56, H * 0.46, 0.0046, 31); };
  var nearY = function (x: number) { return ridge(x, H * 0.62, H * 0.3, 0.0066, 47); };
  for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
    var x = c * CW + CW / 2, y = r * CH + CH / 2, i = r * cols + c;
    var fy = farY(x), ny = nearY(x), v = 0, pg = 0;
    if (y >= ny) {
      // near range: deeper blue, strata hatched by noise
      var t = fbm(c * 0.07, r * 0.2, 61), sl = Math.max(-1, Math.min(1, (nearY(x + 10) - nearY(x - 10)) / 22));
      v = 0.36 + 0.2 * t + sl * 0.1 + Math.min(0.2, Math.max(0, (14 - (y - ny)) / 14) * 0.26);
      pg = (t - sl * 0.12) < 0.38 ? 2 : 3;
    } else if (y >= fy) {
      // far range: pale haze blue
      var t2 = fbm(c * 0.06, r * 0.18, 71), sl2 = Math.max(-1, Math.min(1, (farY(x + 10) - farY(x - 10)) / 22));
      v = 0.3 + 0.18 * t2 + sl2 * 0.1 + Math.min(0.22, Math.max(0, (12 - (y - fy)) / 12) * 0.3);
      pg = (t2 - sl2 * 0.1) < 0.42 ? 4 : 1;
      // snow on the tallest peaks
      if (y - fy < 22 && fy < H * 0.28 && hash(c, r, 5) > 0.35) { v = 0.55; pg = 10; }
    }
    if (v > 0) { F.val[i] = Math.min(1, v); F.pig[i] = pg; }
  }
  // trees: stacked tiers for conifers, soft blobs for broadleaf
  function conifer(x: number, base: number, h: number, pg: number, vbase: number, force?: boolean) {
    var top = base - h, w = h * (0.1 + R() * 0.035);
    for (var y = top; y <= base; y += 4) {
      var t = (y - top) / h, tier = (t * 5) % 1;
      var half = Math.max(1.5, w * t * (0.55 + 0.45 * tier));
      F.line(x - half, y, x + half, y, vbase * (0.8 + R() * 0.25), vbase * (0.75 + R() * 0.25), pg, force);
    }
    F.line(x, base, x, base + 8, 0.8, 0.8, 8, true);
  }
  // one low, quiet treeline: small sage conifers, sparse, no dense mass
  for (var x1 = 0; x1 < W; x1 += 16 + R() * 26) {
    var h1 = 30 + R() * 34;
    conifer(x1, H - 6, h1, 5, 0.5, true);
  }
  // soft ground line
  for (var gc = 0; gc < cols; gc++) { var gi = (rows - 1) * cols + gc; F.val[gi] = 0.34 + 0.14 * hash(gc, 3, 9); F.pig[gi] = 5; }
  return F;
}

export var PAL: Record<"banner" | "footer", Record<"light" | "dark", string[]>> = {
  banner: { light: ['#000','#b7cbbd','#8fb09f','#6f9c90','#3f6a60','#8d9a62','#e2b5aa','#c98f82','#d9bf86'],
            dark: ['#000','#6e8a7c','#86a898','#7fb0a3','#5d9588','#a2ae74','#c99487','#d9a095','#d9bf86'] },
  footer: { light: ['#000','#8fb2d6','#709ac6','#4f7fb0','#b3cbe4','#4f8466','#27503c','#6f9060','#8a6a4c','#c9a45e','#fbfaf4'],
            dark: ['#000','#5d7ea0','#6f93b8','#8fb2d6','#47617c','#5b8a6c','#9ac4a6','#8da878','#a8836a','#c9a45e','#e8e6dc'] }
};
