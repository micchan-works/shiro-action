'use strict';
/* ============================================================
   調整パラメータ — 試遊で触るのはこの CONFIG だけです
   長さ=ユニット(シロの身長が約1.9)、時間=秒、角度=度、割合=0〜1。変更後はページを再読み込み。
   ジャンプや速さを下げて届かなくなった星は、自動で地面の近くへ移ります(必ず全部集められます)。
   変えたあとは node tests/stage_check.js で確かめられます。
   ============================================================ */
const CONFIG = {
  shareUrl: 'https://micchan-works.github.io/shiro-action/', // X投稿文に入れるゲームのURL。空文字 '' にすると、URLの行ごと入らない。変えたら node tools/publish.mjs を実行
  move: {
    speed: 8,                   // いちばん速く走るときの速さ(1秒に進む長さ)
    accel: 0.24,                // 止まった状態から最高速度になるまでの秒数。小さいほどキビキビ、大きいほどふんわり
    stop: 0.17,                 // 手を離してから止まるまでの秒数
    turn: 0.12,                 // 真後ろへ切り返すとき、前の勢いを消すのにかかる秒数
    grip: 13,                   // 曲がるときの横すべりの消えやすさ。大きいほどキュッと曲がる
    face: 15,                   // 体の向きが変わる速さ
    air: 0.6,                   // 空中での操作の効き
    water: 0.62,                // 池の中での速さの割合
  },
  jump: {
    height: 2.6,                // 長押ししたときの高さ
    rise: 0.33, fall: 0.45,     // 頂点まで上がる秒数 / 頂点から同じ高さまで下りる秒数(上がるより長いので、ふわっと下りる)
    tap: 2,                     // ボタンを早く離したとき、上がる勢いが消える速さの倍率。1にすると、いつでも同じ高さ
    buffer: 0.13, coyote: 0.1,  // 着地の少し前に押しても跳べる秒数 / 足場から出た直後でも跳べる秒数
  },
  camera: {
    distance: 7.6,              // シロとの距離
    portrait: 1.18,             // 縦画面での距離の倍率
    pitch: 17,                  // 見下ろす角度(最初)
    pitchMin: -5, pitchMax: 70, // 動かせる角度の範囲
    fov: 46, fovPortrait: 58,   // 画角(横画面 / 縦画面)
    mouse: 0.3, touch: 0.42,    // ドラッグ1pxで回る角度(PC / スマホ)
    follow: 1.15,               // 走っているとき、カメラが後ろへ回り込む強さ。0で回り込まない
    wait: 1.4,                  // 自分で回したあと、回り込みを休む秒数
  },
  star: {
    count: 20,                  // 星の数
    reach: 1.05,                // どれくらい近づけば取れるか
    beacon: 3,                  // 残りがこの数以下になったら、光の柱で場所を教える(0で出さない)
  },
  anim: {                       // 歩き・走りの動き。1つずつ0にすると、何が効いているか分かる
    stride: 1,                  // 歩幅の倍率。大きいほど足の回転がゆっくり
    bob: 0.13,                  // 体の上下(ユニット)
    lean: 15,                   // 走るときの前傾(度)
    push: 8,                    // 走り出し・急停止での前後の傾き(度)
    bank: 11,                   // 曲がるとき、内側への傾き(度)
    sway: 4.5,                  // 体の左右の揺れ(度)
    twist: 8,                   // 腰と肩のひねり(度)
    arm: 42,                    // 腕の振り(度)
    kick: 70,                   // 足を後ろへ蹴り上げる角度(度)。後ろ姿でも、走っているのが分かる
    ear: 1,                     // 耳の揺れの倍率
    breath: 1,                  // 止まっているときの呼吸の倍率
    squash: 0.15,               // 着地の沈み込み(身長に対する割合)
    blink: 3.7,                 // まばたきの間隔(秒)
  },
  face: { star: 0.9, run: 0.55 }, // 星を取ったときの「にっこり」の秒数 / 最高速度の何割から「わくわく」になるか
  goal: { wait: 2.6 },          // 全部集めてから結果画面が出るまでの秒数
  sound: {
    bgm: 0.4, tempo: 116,       // BGMの音量 / テンポ
    bgmFadeIn: 1.2,             // 開始に間に合わなかったBGMが入ってくる秒数
    step: 0.5,                  // 足音の大きさ(0で鳴らさない)
  },
  model: { file: 'shiro_lite.min', scale: 2 }, // 読み込むモデル(assets/ の .glb と、ダブルクリック起動用の .js) / 大きさ(見た目だけ。当たり判定は変わりません)
  render: {
    maxPixelRatio: 2, maxPixelRatioMobile: 1.5,  // 描画解像度の上限(PC / スマホ)
    grass: 17000, grassMobile: 9000,             // 草の束の数
    lightBelow: 42,                              // 平均がこのfps以下になったら、自動で1段ずつ軽くする
  },
};

/* ============================================================
   広場のデータ。x=東(+)/西(-)、z=南(+)/北(-)、中心が0。スタートは南側で、北を向いて始まる。
   見た目・当たり判定・カメラの避け方・検証は、全部ここから作る
   ============================================================ */
const STAGE = {
  fence: 23,                                               // 外周の柵の半径
  spawn: { x: 0, z: 15 },
  hill: { x: -10.5, z: -11.5, r: 9, h: 2.6 },
  pond: { x: 10, z: -11, r: 5, depth: 0.55, level: -0.16 },
  tops: {                                                  // 乗れる物。[見た目, x, z, 半径(ブロックは幅), 高さ, 向き]
    C1: ['plaza', 0, -1, 4.4, 0.28], C2: ['altar', 0, -1, 2.1, 1.5],
    W1: ['block', -11.2, 6.2, 3.4, 1.4, 0.12], W2: ['block', -15, 5, 3.4, 2.8, 0.2], W3: ['block', -16, 1.1, 3.4, 4.2, 0.08], W4: ['block', -15.2, -4.2, 3.4, 2.8, -0.1],
    E1: ['rock', 13.2, 4.4, 1.75, 1.4], E2: ['rock', 16.6, 2.6, 1.6, 2.7], E3: ['rock', 17.4, -1.3, 1.7, 4],
    T1: ['stump', 7.6, 11.6, 0.95, 1], T2: ['stump', 10.6, 13.4, 0.95, 1.9], T3: ['stump', 13.9, 12.2, 1, 2.8], T4: ['stump', 16.4, 9.2, 0.95, 1.9],
    P1: ['stone', 7.1, -8.2, 0.8, 0.3], P2: ['stone', 13.5, -8.9, 0.8, 0.3], P3: ['islet', 10, -11, 1.5, 0.85],
    L1: ['log', 7.4, 3.4, 4.2, 0.85, 0.5],
  },
  trees: [[-14.8, -14.2, 1.1, 'pink'], [-3.4, -18.8, 1, 'green'], [3.8, -18.4, 0.92, 'lime'], [12.6, -17, 1, 'green'], [5.4, 19.4, 0.95, 'lime'], [-18.4, 9.9, 1, 'green']],
  pen: { x: -9.2, z: 14.6, w: 5, rot: 0.3, h: 1.05 },       // 跳び越えて入る囲い
  bushes: [[26.2, 0.35], [25.8, 0.95], [27, 1.5], [26, 2.35], [26.6, 3], [25.9, 3.7], [27, 4.35], [26.2, 5.05], [26.6, 5.8]],   // 柵の外の茂み [中心からの距離, 方角]
  // 星を置く場所。up=足場から星までの高さ、on=足場、via=そこまでの道順、over=囲いの中、low=ジャンプで届かない設定になったときの置き場所
  spots: [
    { at: [0, 9.6] }, { at: [-3.6, 6.4] }, { at: [3.6, 6.4] }, { on: 'C2', via: ['C1'], low: [3.6, -5.8] },
    { at: [-6.6, 1.2] }, { on: 'W3', via: ['W1', 'W2'], low: [-11.5, 1.6] }, { on: 'W4', via: ['W1', 'W2', 'W3'], low: [-11.6, -3.6] },
    { at: [6.4, -2.8] }, { on: 'E3', via: ['E1', 'E2'], low: [13.6, -1.4] }, { at: [19.6, 6.6] },
    { on: 'T3', via: ['T1', 'T2'], low: [13, 9.4] }, { at: [6.2, 16.2] }, { at: [-9.2, 14.6], over: true, low: [-5, 13.4] },
    { at: [-20.3, 3.4] }, { at: [-19.2, -6.6] }, { at: [-10.5, -11.5], up: 3.5, low: [-10.5, -11.5] },
    { at: [-4.6, -8.6] }, { at: [0.3, -16.4] }, { at: [11.6, -14.1] }, { on: 'P3', via: ['P1'], low: [7.4, -13.6] },
  ],
};

/* ============================================================
   計算の部分(描画に依存しない。tests/ からも同じものを使う)
   ============================================================ */
const DT = 1 / 120, PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
// CONFIG に 0 や小さすぎる数を入れても、計算が壊れたり終わらなくなったりしないように、下限だけ守る(ここに無い項目は 0 でもよい)
const FLOOR = { move: { speed: 1, water: 0.2 }, jump: { height: 0.3, rise: 0.1, fall: 0.1, tap: 1 }, camera: { distance: 3, portrait: 0.5, fov: 20, fovPortrait: 20 }, star: { count: 1, reach: 0.4 }, anim: { stride: 0.6 }, sound: { tempo: 40 }, model: { scale: 0.5 }, render: { maxPixelRatio: 0.5, maxPixelRatioMobile: 0.5 } };
const guard = () => { for (const a in FLOOR) for (const k in FLOOR[a]) CONFIG[a][k] = Math.max(FLOOR[a][k], +CONFIG[a][k] || 0); };
guard();
const BODY = { r: 0.55, foot: 0.32, h: 1.9, head: 1.35, step: 0.32 };   // シロの太さ / 足場に乗れる幅 / 背 / 頭の中心の高さ / 跳ばずに上がれる段差
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = u => (u = clamp(u), u * u * (3 - 2 * u));
const wrap = a => a - TAU * Math.round(a / TAU), ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// 地面の高さ。ゆるい起伏 + 丘 + 池のくぼみ + 柵のずっと外の山
function ground(x, z) {
  const h = STAGE.hill, p = STAGE.pond, r = Math.hypot(x, z), dh = Math.hypot(x - h.x, z - h.z), dp = Math.hypot(x - p.x, z - p.z);
  let y = 0.14 * (Math.sin(x * 0.31 + 1.3) * Math.cos(z * 0.27 - 0.4) + 0.6 * Math.sin(x * 0.17 - z * 0.21)) * smooth((r - 5) / 4) * smooth((dp - p.r) / 3) * smooth((24.5 - r) / 4);
  if (dh < h.r) { const t = 1 - (dh / h.r) ** 2; y += h.h * t * t; }
  if (dp < p.r) y -= p.depth * smooth((p.r - dp) / 1.6);
  if (r > 31) { const a = Math.atan2(x, z); y += smooth((r - 31) / 60) * (9 + 3.2 * Math.sin(a * 3 + 0.7) + 2.2 * Math.sin(a * 7 + 2) + 1.2 * Math.sin(a * 13)); }
  return y;
}

// ジャンプの計算。CONFIG の「高さ・上がる秒数・下りる秒数」から、初速と重力を逆算する
function jumpSpec() { const j = CONFIG.jump; return { v0: 2 * j.height / j.rise, up: 2 * j.height / j.rise ** 2, down: 2 * j.height / j.fall ** 2 }; }
// 高さの差 dh の足場へ、すき間 gap を越えて届くか(余裕を2〜3割見る)
function canHop(dh, gap) {
  const j = CONFIG.jump, top = j.height + BODY.step * 0.5 - 0.15; if (dh > top) return false;
  return gap <= CONFIG.move.speed * 0.72 * (j.rise + Math.sqrt(2 * Math.max(0, j.height - dh) / jumpSpec().down));
}

function createStage() {
  guard(); const S = STAGE, solids = [], byId = {}, crowns = [], cams = [];
  const reg = q => { q.c = Math.cos(q.rot || 0); q.s = Math.sin(q.rot || 0); q.R = q.k === 'cyl' ? q.r : Math.hypot(q.hw, q.hd); solids.push(q); cams.push(q); if (q.id) byId[q.id] = q; return q; };
  for (const id in S.tops) {
    const [kind, x, z, size, h, rot = 0] = S.tops[id], inPond = kind === 'stone' || kind === 'islet', base = inPond || id[0] === 'C' ? 0 : ground(x, z), o = { id, kind, x, z, rot, h, y0: base - 1, y1: base + h };
    if (kind === 'block') reg({ ...o, k: 'box', hw: size / 2, hd: size / 2 }); else if (kind === 'log') reg({ ...o, k: 'box', hw: size / 2, hd: h / 2 }); else reg({ ...o, k: 'cyl', r: size });
  }
  const penH = Math.min(S.pen.h, CONFIG.jump.height * 0.6);  // 囲いの柵。ジャンプを低くした設定では柵も低くして、中から出られなくならないようにする
  { const p = S.pen, half = p.w / 2; for (const [lx, lz, hw, hd] of [[0, -half, half, 0.12], [0, half, half, 0.12], [-half, 0, 0.12, half], [half, 0, 0.12, half]]) {
    const c = Math.cos(p.rot), s = Math.sin(p.rot), x = p.x + lx * c + lz * s, z = p.z - lx * s + lz * c, base = ground(p.x, p.z); reg({ kind: 'pen', k: 'box', x, z, hw, hd, rot: p.rot, h: penH, y0: base - 1, y1: base + penH, open: true }); } }
  for (const [x, z, s, look] of S.trees) {                  // 木: 幹は柱、葉は球の集まり。葉にもぐれないよう、葉にも当たりを付ける
    const y = ground(x, z), rnd = rng(Math.round(x * 97 + z * 31 + 5000)), tree = { x, y, z, s, look, puffs: [] };
    reg({ kind: 'tree', k: 'cyl', x, z, r: 0.42 * s, h: 5 * s, y0: y - 1, y1: y + 5.4 * s, thin: true, tree });
    for (const [px, py, pz, pr] of [[0, 7.2, 0, 2.15], [1.45, 6.3, 0.5, 1.45], [-1.35, 6.4, 0.75, 1.5], [0.1, 6.2, -1.5, 1.45], [0.35, 6.25, 1.55, 1.35], [-0.5, 8.5, -0.2, 1.4]]) {
      const a = rnd() * 0.5, c = { k: 'ball', kind: 'crown', x: x + (px * Math.cos(a) - pz * Math.sin(a)) * s, y: y + py * s, z: z + (px * Math.sin(a) + pz * Math.cos(a)) * s, r: pr * s }; crowns.push(c); cams.push(c); tree.puffs.push(c);
    }
  }
  for (const [r, a] of S.bushes) { const x = Math.sin(a) * r, z = Math.cos(a) * r; cams.push({ k: 'ball', kind: 'bush', x, y: ground(x, z) + 0.35, z, r: 1.05 }); }
  cams.push({ k: 'ring', kind: 'fence', r: S.fence, open: true });

  // 近くの物だけを調べるためのマス目(1マス4ユニット)
  const CELL = 4, cells = new Map(), key = (x, z) => Math.floor(x / CELL) * 1000 + Math.floor(z / CELL), none = [];
  for (const q of solids) { const m = q.R + BODY.r + 0.4; for (let i = Math.floor((q.x - m) / CELL); i <= Math.floor((q.x + m) / CELL); i++) for (let j = Math.floor((q.z - m) / CELL); j <= Math.floor((q.z + m) / CELL); j++) { const n = i * 1000 + j; if (!cells.has(n)) cells.set(n, []); cells.get(n).push(q); } }
  const near = (x, z) => cells.get(key(x, z)) || none;
  // 点から物の横の面までの距離(中なら負)。n に外向きの向きを入れる
  const n = { x: 0, z: 0 };
  function side(q, x, z) {
    const dx = x - q.x, dz = z - q.z;
    if (q.k === 'cyl') { const d = Math.hypot(dx, dz) || 1e-6; n.x = dx / d; n.z = dz / d; return d - q.r; }
    const lx = dx * q.c - dz * q.s, lz = dx * q.s + dz * q.c, ax = Math.abs(lx) - q.hw, az = Math.abs(lz) - q.hd; let nx, nz, d;
    if (ax > 0 && az > 0) { d = Math.hypot(ax, az); nx = ax / d * Math.sign(lx); nz = az / d * Math.sign(lz); } else if (ax > az) { d = ax; nx = Math.sign(lx) || 1; nz = 0; } else { d = az; nx = 0; nz = Math.sign(lz) || 1; }
    n.x = nx * q.c + nz * q.s; n.z = -nx * q.s + nz * q.c; return d;
  }
  // 足もとの高さ。足場の上、なければ地面
  function support(x, z, y) { let t = ground(x, z); for (const q of near(x, z)) if (q.y1 <= y + BODY.step && q.y1 > t && side(q, x, z) < BODY.foot) t = q.y1; return t; }

  /* --- カメラ用: 頭 o から向き d へ、何にも当たらずに伸ばせる長さ。MARGIN だけ離れて止まる ---
     幹のような細い物(thin)はシロのすぐ後ろにあるときだけ、柵(open)はいつでも、向こう側から見てよい。ただし、その中で止まることはない */
  const MARGIN = 0.34;
  function hit(q, ox, oy, oz, dx, dy, dz) {                 // 当たる区間 [入る長さ, 出る長さ]。当たらなければ null
    let a = -1e9, b = 1e9; const cut = (o, d, lo, hi) => { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) b = -1e9; return; } let u = (lo - o) / d, v = (hi - o) / d; if (u > v) [u, v] = [v, u]; if (u > a) a = u; if (v < b) b = v; };
    const round = (px, py, pz, ex, ey, ez, r) => { const A = ex * ex + ey * ey + ez * ez, B = px * ex + py * ey + pz * ez, D = B * B - A * (px * px + py * py + pz * pz - r * r); if (A < 1e-9) { if (px * px + py * py + pz * pz > r * r) b = -1e9; return; } if (D < 0) { b = -1e9; return; } const w = Math.sqrt(D); a = Math.max(a, (-B - w) / A); b = Math.min(b, (-B + w) / A); };
    if (q.k === 'ball') round(ox - q.x, oy - q.y, oz - q.z, dx, dy, dz, q.r + MARGIN);
    else if (q.k === 'ring') {                              // 外周の柵: 内側から外へ1回だけまたぐ
      const A = dx * dx + dz * dz, B = ox * dx + oz * dz, cc = ox * ox + oz * oz, far = r => A < 1e-9 ? 1e9 : (-B + Math.sqrt(Math.max(0, B * B - A * (cc - r * r)))) / A; a = far(q.r - 0.15 - MARGIN); b = far(q.r + 0.15 + MARGIN); const m = far(q.r); cut(oy, dy, -9, (m < 1e3 ? ground(ox + dx * m, oz + dz * m) : 0) + 1.3 + MARGIN);
    } else {
      cut(oy, dy, q.y0, q.y1 + MARGIN);
      if (q.k === 'cyl') round(ox - q.x, 0, oz - q.z, dx, 0, dz, q.r + MARGIN);
      else { const px = ox - q.x, pz = oz - q.z; cut(px * q.c - pz * q.s, dx * q.c - dz * q.s, -q.hw - MARGIN, q.hw + MARGIN); cut(px * q.s + pz * q.c, dx * q.s + dz * q.c, -q.hd - MARGIN, q.hd + MARGIN); }
    }
    return a < b && b > 0 ? [Math.max(0, a), b] : null;
  }
  function clear(ox, oy, oz, dx, dy, dz, len) {
    let t = len; const past = [];
    for (const q of cams) { const h = hit(q, ox, oy, oz, dx, dy, dz); if (!h || h[0] >= len) continue; if (q.open || (q.thin && h[0] < 2.6)) past.push(h); else if (h[0] < t) t = h[0]; }
    const low = a => oy + dy * a < ground(ox + dx * a, oz + dz * a) + MARGIN;
    for (let a = 0.3; a < t + 0.3; a += 0.3) { const e = Math.min(a, t); if (low(e)) { let lo = Math.max(0, a - 0.3), hi = e; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (low(m)) hi = m; else lo = m; } t = lo; break; } if (e === t) break; }
    for (let again = true; again;) { again = false; for (const h of past) if (t > h[0] + 1e-6 && t < h[1]) { t = h[0]; again = true; } }
    clear.past = past; return Math.max(0, t);
  }
  // 途中の長さ len が、直前の clear() で「向こう側から見てよい」とした物の中なら、出た所まで進める(t より遠くへは行かない)
  const skip = (len, t) => { for (let again = true; again;) { again = false; for (const h of clear.past) if (len > h[0] + 1e-6 && len < h[1] - 1e-6) { if (h[1] <= t) { len = h[1]; again = true; } else return h[0]; } } return len; };

  /* --- 星。跳んでも届かない設定なら、地面の近く(low)へ移す --- */
  const topOf = id => byId[id];
  const between = (p, q) => { const d = Math.hypot(p.x - q.x, p.z - q.z), w = o => o.k === 'cyl' ? o.r : Math.min(o.hw, o.hd); return Math.max(0, d - w(p) - w(q)); };
  function reachable(w) {
    if (w.on) { let y = topOf((w.via || [])[0] || w.on).y1 - topOf((w.via || [])[0] || w.on).h, prev = null; if (w.on === 'P3') y = -STAGE.pond.depth; for (const id of [...(w.via || []), w.on]) { const q = topOf(id); if (!canHop(q.y1 - y, prev ? between(prev, q) : 0.5)) return false; y = q.y1; prev = q; } }
    if (w.over && !canHop(penH, 0.5)) return false;
    return (w.up || 1) - 1.4 - CONFIG.star.reach * 0.75 <= CONFIG.jump.height * 0.9;
  }
  const place = w => {
    const ok = reachable(w), q = ok && w.on ? topOf(w.on) : null, [x, z] = q ? [q.x, q.z] : ok ? w.at : w.low, p = S.pond, base = q ? q.y1 : Math.max(ground(x, z), Math.hypot(x - p.x, z - p.z) < p.r ? p.level - 0.1 : -9);
    return { x, z, y: base + (ok && w.up || 1), base, high: ok && !!(w.on || w.over || (w.up || 1) > 2.5), moved: !ok };
  };
  const count = Math.max(1, Math.round(CONFIG.star.count)), hard = S.spots.filter(w => w.on || w.over || w.up), easy = S.spots.filter(w => !hard.includes(w));
  const nHard = count >= S.spots.length ? hard.length : Math.min(hard.length, Math.max(count > 2 ? 1 : 0, Math.round(count * hard.length / S.spots.length))), pick = new Set([...hard.slice(0, nHard), ...easy.slice(0, count - nHard)]);
  const stars = S.spots.filter(w => pick.has(w)).map(place);
  for (let rnd = rng(77), i = 0; stars.length < count && i < 20000; i++) {   // 用意した場所より多くするときは、空いている地面へ
    const a = rnd() * TAU, r = Math.sqrt(rnd()) * (S.fence - 2.2), x = Math.sin(a) * r, z = Math.cos(a) * r, gap = i < 6000 ? 3 : i < 12000 ? 2 : 1.2;
    if (Math.hypot(x - S.pond.x, z - S.pond.z) < S.pond.r + 0.6 || stars.some(q => Math.hypot(q.x - x, q.z - z) < gap) || solids.some(q => side(q, x, z) < 0.9)) continue; stars.push({ x, z, y: ground(x, z) + 1, base: ground(x, z), high: false, moved: false });
  }
  return { solids, byId, crowns, cams, near, side, n, support, clear, skip, stars, penH, limit: S.fence - 0.1 - BODY.r, MARGIN };
}

/* --- 1回の遊び。1秒を120回に刻んで進める。入力は in(世界の向き、長さ0〜1) と press/release --- */
function createSim(stage) {
  const M = CONFIG.move, J = CONFIG.jump, A = jumpSpec(), sp = STAGE.spawn, P = STAGE.pond;
  const s = {
    stage, x: sp.x, y: stage.support(sp.x, sp.z, 9), z: sp.z, vx: 0, vy: 0, vz: 0, face: 0, aim: 0, grounded: true, held: false, jumping: false, air: 0, coy: 0, buf: 0, wet: false, skid: 0,
    in: { x: 0, z: 0 }, running: false, t: 0, time: 0, got: 0, goal: false, jumps: 0, dist: 0, stars: stage.stars.map(q => ({ ...q, got: false })), ev: [],
  };
  const emit = (type, d) => s.ev.push({ type, ...d });
  s.press = () => { if (s.goal || !s.running) return; s.held = true; s.buf = J.buffer; };
  s.release = () => { s.held = false; };
  s.begin = () => { s.running = true; s.aim = PI; };          // 開始: 北(広場の奥)へ向き直る

  function steer() {
    const live = s.running && !s.goal, ix = live ? s.in.x : 0, iz = live ? s.in.z : 0, mag = Math.min(1, Math.hypot(ix, iz)), k = s.grounded ? 1 : M.air;
    if (mag > 0.05) {
      const dx = ix / Math.hypot(ix, iz), dz = iz / Math.hypot(ix, iz), want = M.speed * mag * (s.wet ? M.water : 1); let v = s.vx * dx + s.vz * dz;
      const keep = Math.exp(-M.grip * k * DT), sx = (s.vx - v * dx) * keep, sz = (s.vz - v * dz) * keep;   // 進みたい向きと直角の勢い(横すべり)は、すばやく消す
      if (s.grounded && v < -M.speed * 0.4 && s.skid <= 0) { s.skid = 0.35; emit('skid'); }
      const rate = M.speed / (v < 0 ? M.turn : v > want ? M.stop : M.accel) * k * DT; v += clamp(want - v, -rate, rate); s.vx = dx * v + sx; s.vz = dz * v + sz; s.aim = Math.atan2(dx, dz);
      const all = Math.hypot(s.vx, s.vz); if (all > M.speed) { s.vx *= M.speed / all; s.vz *= M.speed / all; }
    } else { const v = Math.hypot(s.vx, s.vz), w = Math.max(0, v - M.speed / M.stop * (s.grounded ? 1 : 0.45) * DT); if (v > 0) { s.vx *= w / v; s.vz *= w / v; } }
    s.skid = Math.max(0, s.skid - DT); s.face = wrap(s.face + wrap(s.aim - s.face) * ease(M.face * (s.grounded ? 1 : 0.7), DT));
  }
  const slide = (nx, nz) => { const v = s.vx * nx + s.vz * nz; if (v < 0) { s.vx -= nx * v; s.vz -= nz * v; } };
  function collide() {
    for (let pass = 0; pass < 2; pass++) for (const q of stage.near(s.x, s.z)) {
      if (s.y > q.y1 - BODY.step || s.y + BODY.h < q.y0) continue; const d = stage.side(q, s.x, s.z) - BODY.r; if (d >= 0) continue;
      const m = d < -0.35 ? -d : Math.min(-d, 0.07); s.x += stage.n.x * m; s.z += stage.n.z * m; slide(stage.n.x, stage.n.z);
    }
    for (const c of stage.crowns) {                          // 葉: 丸く押し返す。下から頭をぶつけたら、上がるのをやめる
      const dx = s.x - c.x, dz = s.z - c.z, r = c.r + 0.5; if (dx * dx + dz * dz > r * r) continue; const cy = clamp(c.y, s.y + 0.5, s.y + BODY.head), dy = cy - c.y, d = Math.hypot(dx, dy, dz); if (d >= r) continue;
      const u = Math.max(d, 1e-6), p = Math.min(r - d, 0.12), flat = Math.hypot(dx, dz); if (dy < 0 && s.vy > 0) { s.vy = 0; emit('leaf', { x: s.x, y: cy + 0.5, z: s.z }); }
      if (!s.grounded) s.y += dy / u * p * 0.6; if (flat > 1e-3) { s.x += dx / flat * p; s.z += dz / flat * p; slide(dx / flat, dz / flat); }
    }
    const r = Math.hypot(s.x, s.z); if (r > stage.limit) { const nx = s.x / r, nz = s.z / r; s.x = nx * stage.limit; s.z = nz * stage.limit; slide(-nx, -nz); }   // 広場の外へは出られない(高さに関係なく)
  }
  s.step = () => {
    const x0 = s.x, z0 = s.z; s.t += DT; if (s.running && !s.goal) s.time += DT;
    steer(); s.x += s.vx * DT; s.z += s.vz * DT; collide(); if (s.grounded) s.dist += Math.hypot(s.x - x0, s.z - z0);
    if (s.buf > 0 && (s.grounded || s.coy > 0)) { s.vy = A.v0; s.grounded = false; s.jumping = true; s.air = s.coy = s.buf = 0; s.jumps++; emit('jump'); }
    s.buf = Math.max(0, s.buf - DT); s.coy = Math.max(0, s.coy - DT);
    const top = stage.support(s.x, s.z, s.y);
    if (s.grounded) { if (top >= s.y - 0.3) s.y = top; else { s.grounded = false; s.jumping = false; s.vy = 0; s.air = 0; s.coy = J.coyote; } }
    else {
      const v0 = s.vy; s.air += DT; s.vy = Math.max(-16, v0 - (v0 > 0 ? A.up * (s.held || !s.jumping ? 1 : J.tap) : A.down) * DT); s.y += (v0 + s.vy) / 2 * DT;   // 前後の速さの平均で進める(高さが設定どおりになる)
      if (s.vy <= 0 && s.y <= top) { const v = -s.vy; s.y = top; s.vy = 0; s.grounded = true; s.jumping = false; emit('land', { v, air: s.air }); }
    }
    const wet = s.y < P.level - 0.1 && Math.hypot(s.x - P.x, s.z - P.z) < P.r; if (wet && !s.wet) emit('splash'); s.wet = wet;
    if (s.running && !s.goal) for (const q of s.stars) {
      if (q.got) continue; const dx = q.x - s.x, dz = q.z - s.z; if (dx * dx + dz * dz > 4) continue; const dy = q.y - clamp(q.y, s.y + 0.5, s.y + 1.4);
      if (Math.hypot(dx, dy, dz) < CONFIG.star.reach) { q.got = true; s.got++; emit('star', { q }); if (s.got === s.stars.length) { s.goal = true; s.held = false; emit('goal'); } }
    }
  };
  return s;
}

/* --- カメラ。シロの後ろから追い、地面や物に当たる前で止まる。見えにくいときは、少し上げ下げするか、横へよける --- */
function createCamera(stage) {
  const K = CONFIG.camera;
  const c = { yaw: 0, pitch: K.pitch * RAD, goalPitch: null, dist: K.distance, want: K.distance, side: 0, lift: 0, len: K.distance, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, base: 0, rest: 9, hide: false };
  const ray = { x: 0, y: 0, z: 0, len: 0 }, next = { x: 0, y: 0, z: 0, on: false };
  const aim = (p, yaw, pitch, ox = 0, oz = 0) => {           // 頭から、カメラを置きたい所への向きと長さ
    const h = Math.cos(pitch) * c.dist; ray.x = c.fx + ox + Math.sin(yaw) * h - p.x; ray.y = c.fy + Math.sin(pitch) * c.dist - p.y; ray.z = c.fz + oz + Math.cos(yaw) * h - p.z; ray.len = Math.hypot(ray.x, ray.y, ray.z) || 1e-6; ray.x /= ray.len; ray.y /= ray.len; ray.z /= ray.len; return ray;
  };
  const seen = (p, yaw, pitch, ox, oz) => { const r = aim(p, yaw, pitch, ox, oz); return stage.clear(p.x, p.y + BODY.head, p.z, r.x, r.y, r.z, r.len) / r.len; };
  const open = (p, yaw, pitch) => { const a = seen(p, yaw, pitch); return next.on && a > 0.3 ? Math.min(a, seen(next, yaw, pitch, next.x - p.x, next.z - p.z)) : a; };   // 見通し0〜1。今の位置と、少し先の位置の悪いほう
  function ahead(p) {                                        // 走っていく少し先(0.25秒後)の位置。途中に物があれば、その手前まで
    next.on = false; next.y = p.y; const s = Math.sin(p.face), k = Math.cos(p.face), L = p.speed * CONFIG.move.speed * 0.25; if (L < 0.4) return;
    for (let d = 0.4; ; d += 0.4) { const e = Math.min(d, L), x = p.x + s * e, z = p.z + k * e; if (Math.hypot(x, z) > stage.limit || stage.near(x, z).some(q => q.y1 > p.y + BODY.step && q.y0 < p.y + BODY.h && stage.side(q, x, z) < 0.3)) break; next.x = x; next.z = z; next.on = true; if (e === L) break; }
  }
  c.drag = (yaw, pitch) => { c.goalPitch = null; c.yaw = wrap(c.yaw + yaw); c.pitch = clamp(c.pitch + pitch, K.pitchMin * RAD, K.pitchMax * RAD); c.rest = 0; };
  function dodge(p) {                                        // 見通しのよい角度を、今の角度に近い順に探す
    const now = open(p, c.yaw, c.pitch), ok = c.side || c.lift ? 0.8 : 0.62; if (now >= ok) return [0, 0];
    let best = [0, 0], cost = 1e9;
    for (let i = 0; i < 15; i++) for (let a = 0; a <= 104; a += 13) for (const s of a ? [a, -a] : [0]) {
      const l = Math.ceil(i / 2) * (i % 2 ? 8 : -8), pitch = clamp(c.pitch + l * RAD, Math.min(c.pitch, K.pitchMin * RAD), 76 * RAD), base = Math.abs(s) * 1.1 + Math.abs(l) * (l < 0 ? 1.15 : 1) + 0.3 * (Math.abs(s * RAD - c.side) + Math.abs(l * RAD - c.lift)) / RAD; if (base >= cost) continue;
      const v = open(p, c.yaw + s * RAD, pitch), q = base + Math.max(0, 0.8 - v) * 260; if (q < cost) { cost = q; best = [s * RAD, pitch - c.pitch]; }
    }
    return best;
  }
  // p: { x, y, z, face, speed(0〜1), grounded }
  c.update = (dt, p) => {
    c.rest += dt; const follow = ease(14, dt); c.fx += (p.x - c.fx) * follow; c.fz += (p.z - c.fz) * follow; if (p.grounded) c.base = p.y; const fy = clamp(c.base, p.y - 1.9, p.y + 0.2); c.fy = clamp(c.fy + (fy - c.fy) * ease(fy < c.fy ? 10 : 6.5, dt), p.y - 2.6, p.y + 1.2);   // 跳んでいる間は、踏み切った高さを見つづける(着地点が画面の中で動かない)
    if (c.rest > K.wait && p.speed > 0.15) c.yaw = wrap(c.yaw + Math.sin(wrap(p.face + PI - c.yaw)) * K.follow * p.speed * Math.min(1, c.rest - K.wait) * dt);   // 走る向きの後ろへ、ゆっくり回り込む(手前へ走るときは回らない)
    if (c.goalPitch !== null) c.pitch += (c.goalPitch - c.pitch) * ease(3.5, dt); c.dist += (c.want - c.dist) * ease(3.5, dt);
    ahead(p); const [side, lift] = dodge(p), k = ease(8 + 14 * clamp(1 - c.len / c.dist / 0.62), dt); /* 近づきすぎているときほど、急いでよける */ c.side += (side - c.side) * k; c.lift += (lift - c.lift) * k; if (Math.abs(c.side) < 1e-3 && !side) c.side = 0; if (Math.abs(c.lift) < 1e-3 && !lift) c.lift = 0;
    place(p, dt);
  };
  function place(p, dt) {
    const r = aim(p, c.yaw + c.side, Math.min(c.pitch + c.lift, 76 * RAD)), t = stage.clear(p.x, p.y + BODY.head, p.z, r.x, r.y, r.z, r.len);
    c.len = t < c.len ? t : stage.skip(Math.min(t, c.len + (t - c.len) * ease(4, dt)), t);   // 近づくのは一瞬で(めり込まない)、離れるのはゆっくり
    c.x = p.x + r.x * c.len; c.y = p.y + BODY.head + r.y * c.len; c.z = p.z + r.z * c.len; c.hide = c.len < 1.15;
  }
  c.snap = (p, yaw = c.yaw) => { c.yaw = yaw; c.fx = p.x; c.fy = c.base = p.y; c.fz = p.z; c.side = c.lift = 0; c.dist = c.want; if (c.goalPitch !== null) c.pitch = c.goalPitch; next.on = false; [c.side, c.lift] = dodge(p); c.len = 1e9; place(p, 1); };
  return c;
}

/* --- 歩き・走りの1周期。足先を地面に固定したまま体が前へ進むように、足の位置から逆算する ---
   ph=0〜1で左右2歩、k=0で歩き/1で走り。長さはモデルの単位(身長0.95)。戻り値: 骨の角度(度)、脚の付け根のずれ、体の高さ */
const LEG = 0.15;                                            // 脚の付け根から足の裏まで
const gaitOf = k => { const L = mix(0.105, 0.155, k), d = mix(0.5, 0.25, k) / CONFIG.anim.stride; return { L, d, stride: 2 * L / d }; };   // 足を前後に出す幅 / 足が地面に着いている割合 / 1周期で進む長さ
function gait(ph, k) {
  const a = CONFIG.anim, S = CONFIG.model.scale, { L, d } = gaitOf(k), lift = mix(0.04, 0.05, k), bob = a.bob / S * mix(0.3, 1, k), up = mix(0.006, 0.022, k);
  const y = up + bob * (0.5 - 0.5 * Math.cos(4 * PI * (ph - d / 2))), rot = {}, mv = {}, foot = {};
  for (const [n, o, s] of [['L', 0, 1], ['R', 0.5, -1]]) {
    const u = (ph + o) % 1, down = u < d, w = down ? u / d : (u - d) / (1 - d), f = down ? L * (1 - 2 * w) : L * (2 * smooth(w) - 1), h = down ? 0 : (lift + bob * 0.6) * Math.sin(PI * w), t = Math.atan2(f * 0.8, LEG);   // f=足の前後の位置、h=地面からの高さ
    rot['UpperLeg_' + n] = [-t / RAD, 0, 0]; rot['LowerLeg_' + n] = [down ? 0 : a.kick * mix(0.35, 1, k) * Math.sin(PI * w ** 0.75), 0, 0];   // 足を上げすぎるとスカートに隠れるので、ひざを曲げて後ろへ蹴る
    rot['Foot_' + n] = [t / RAD * 0.7 + (down ? 0 : 20 * Math.sin(PI * w)), 0, 0]; mv['UpperLeg_' + n] = [0, h - y - LEG * (1 - Math.cos(t)), f - LEG * Math.sin(t)]; foot[n] = { down, f, h };
    const back = Math.cos(TAU * (u - 0.03)), sw = a.arm * mix(0.38, 1, k); rot['UpperArm_' + n] = [back * sw * (back > 0 ? 1 : 0.68), 0, s * mix(4, 14, k)]; rot['LowerArm_' + n] = [-mix(6, 20, k), 0, s * 4 * k];   // 腕は脚と逆に振る。前へは控えめ(袖口の中が見えるため)
  }
  const tw = a.twist * mix(0.5, 1, k) * Math.cos(TAU * ph), ro = a.sway * mix(1.1, 0.9, k) * Math.cos(TAU * (ph - d / 2)), le = a.lean * mix(0.15, 1, k), nod = 2.2 * k * Math.sin(4 * PI * (ph - d / 2) - 0.9);
  rot.Hips = [0, -tw, -ro]; rot.Spine = [le * 0.6, tw * 0.9, ro * 0.6]; rot.Chest = [le * 0.4 + nod, tw * 1.1, ro * 0.3]; rot.Head = [-le * 0.72 - nod * 0.6, -tw, ro * 0.7];
  return { rot, mv, y, foot };
}

/* 場面 → 表情の番号(モデルに入っている30表情)。docs/表情の対応表.md と対応 */
const FACE = { idle: '01', run: '03', jump: '05', star: '02', goal: '02' };
const pad2 = n => String(n).padStart(2, '0');
const clockText = (t, digits = 2) => { const c = Math.floor(t * 100 + 1e-6), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60; return `${m}:${pad2(s)}.${digits === 1 ? Math.floor(c % 100 / 10) : pad2(c % 100)}`; };
const wordTime = t => { const c = Math.floor(t * 100 + 1e-6), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60; return (m ? `${m}分${pad2(s)}秒` : `${s}秒`) + pad2(c % 100); };
const TITLE = 'シロの星あつめ広場';
const shareText = q => `『${TITLE}』で 星${q.stars}個を ぜんぶ集めた！（タイム ${wordTime(q.time)}）\n自己ベスト ${wordTime(q.best)}／ジャンプ ${q.jumps} 回／走ったきょり ${q.dist} m\n#${TITLE}${CONFIG.shareUrl ? '\n' + CONFIG.shareUrl : ''}`;

if (typeof document === 'undefined') module.exports = { CONFIG, STAGE, BODY, DT, FACE, LEG, ground, jumpSpec, canHop, createStage, createSim, createCamera, gait, gaitOf, clockText, wordTime, shareText, wrap, rng };
else (() => {
const T0 = performance.now();
/* ============================================================
   表示の道具
   ============================================================ */
const T = THREE, $ = q => document.querySelector(q), mobile = matchMedia('(pointer:coarse)').matches;
const store = { get(k) { try { return localStorage.getItem('shiro-action-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('shiro-action-' + k, v); } catch {} } };
let r; try { r = new T.WebGLRenderer({ canvas: $('#cv'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { LOAD.say('この端末では表示できません'); console.error(e); return; }
let pr = Math.min(devicePixelRatio, mobile ? CONFIG.render.maxPixelRatioMobile : CONFIG.render.maxPixelRatio);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(CONFIG.camera.fov, 1, 0.1, 420), stage = createStage();
const C = h => new T.Color(h), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M4 = new T.Matrix4(), Q1 = new T.Quaternion(), V1 = V(), V2 = V(), V3 = V(), E1 = new T.Euler();
const at = (x, y, z, s = 1, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(E1.set(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s));
const SUN = V(0.46, 0.8, 0.4).normalize();

/* --- 光と影。動かない物の影は最初に1回だけ描き、シロの影は真下の丸い影で見せる(跳んだときの着地点の目印) --- */
scene.fog = new T.Fog(0xd9eef2, 48, 200);
scene.add(new T.HemisphereLight(0xeaf6ff, 0xa9c47e, 2.05), cam);
const sun = new T.DirectionalLight(0xfff1d6, 2.5); sun.position.copy(SUN).multiplyScalar(70); scene.add(sun);
r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 2048 : 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = mobile ? 2 : 3.5;
Object.assign(sun.shadow.camera, { left: -29, right: 29, top: 29, bottom: -29, near: 25, far: 115 });

/* 広場の物に使う材質。どれにも「シロの丸い影」を落とし、草や葉は風と体でゆらす */
const U = { uTime: { value: 0 }, uBlob: { value: new T.Vector4(0, 0, -99, 0.7) } };   // uBlob: 影の中心x, z, 足の高さ, 半径
const SWAY = {
  '': '',
  grass: `float gh=transformed.y*3.4,gw=sin(uTime*1.7+wp.x*.45+wp.z*.35)+.5*sin(uTime*2.9+wp.x*1.3);wp.xz+=vec2(.06,.035)*gw*gh*gh;
vec2 aw=wp.xz-uBlob.xy;float ad=length(aw),an=(1.-smoothstep(.3,1.15,ad))*step(abs(uBlob.z-wp.y),.8);wp.xz+=aw/max(ad,.05)*an*.3*gh;wp.y-=an*gh*.13;`,
  leaf: `wp.xyz+=vec3(.05,.03,.045)*sin(uTime*1.5+wp.x*1.3+wp.z*1.1+wp.y*.8);`,
};
function world(mat, sway = '') {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;uniform float uTime;uniform vec4 uBlob;').replace('#include <project_vertex>', `vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
wp=modelMatrix*wp;${SWAY[sway]}vWP=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`);
    if (sway) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');   // 草と葉は、裏から見ても暗くしない
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;uniform vec4 uBlob;').replace('#include <opaque_fragment>', `{float bh=uBlob.z-vWP.y,bd=distance(vWP.xz,uBlob.xy);
outgoingLight*=1.-.5*(1.-smoothstep(uBlob.w*.3,uBlob.w,bd))*step(-.3,bh)*(1.-smoothstep(3.,14.,bh));}
#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'world:' + sway; return mat;
}
const lam = o => world(new T.MeshLambertMaterial({ vertexColors: true, ...o }));

/* 形を1つのメッシュにまとめる道具。col は色、または (元の形での位置, 向き, 入れ物) → 色 */
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  add(g, m, col) {
    const P = g.attributes.position, N = g.attributes.normal, base = this.p.length / 3, nm = new T.Matrix3().getNormalMatrix(m), out = C('#fff');
    for (let i = 0; i < P.count; i++) { V1.fromBufferAttribute(P, i); V2.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); const q = typeof col === 'function' ? col(V1, V2, out) : col; V1.applyMatrix4(m); this.p.push(V1.x, V1.y, V1.z); this.n.push(V2.x, V2.y, V2.z); this.c.push(q.r, q.g, q.b); }
    if (g.index) for (const k of g.index.array) this.i.push(base + k); else for (let i = 0; i < P.count; i++) this.i.push(base + i);
    return this;
  }
  tri(a, b, c, n, col) { const k = this.p.length / 3; for (const v of [a, b, c]) { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b); } this.i.push(k, k + 1, k + 2); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
  mesh(mat, shade = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = shade; scene.add(m); return m; }
}
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, z) => (noise(x, z) * 4 + noise(x * 2.1 + 7, z * 2.1) * 2 + noise(x * 4.3, z * 4.3 + 3)) / 7;
const rnd = rng(20261225), pickOne = a => a[Math.floor(rnd() * a.length)];

/* ============================================================
   広場を作る
   ============================================================ */
/* --- 空: 色の移り変わりと、丸い雲 --- */
const sky = new T.Mesh(new T.SphereGeometry(300, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SUN } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 s;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(vec3(.90,.965,.965),vec3(.62,.85,.96),smoothstep(0.,.22,h));c=mix(c,vec3(.33,.64,.92),smoothstep(.15,.85,h));float g=max(dot(n,s),0.);c+=vec3(1.,.88,.6)*(pow(g,14.)*.22+pow(g,400.)*.8);gl_FragColor=vec4(c,1.);}` }));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
const clouds = new T.Group(); scene.add(clouds);
{ const g = new T.IcosahedronGeometry(1, 3), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = clamp(p.getY(i) * 0.6 + 0.55); c.push(mix(0.68, 1, k), mix(0.79, 1, k), mix(0.9, 1, k)); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.deleteAttribute('normal');
  const list = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + rnd() * 0.3, R = mix(120, 175, rnd()), y = mix(34, 74, rnd()), w = mix(7, 13, rnd()); for (let k = 0; k < 7; k++) { const u = (k - 3) / 3, s = w * (0.62 - 0.36 * u * u) * mix(0.8, 1.15, rnd()); list.push(at(Math.sin(a) * R + Math.cos(a) * u * w * 1.5, y + s * 0.35, Math.cos(a) * R - Math.sin(a) * u * w * 1.5, [s, s * 0.72, s])); } }
  const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false }), list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.frustumCulled = false; clouds.add(m); }

/* --- 地面の色。草むらの濃淡、小道、池のふち、物の根もとの陰。草の色にも同じ関数を使う --- */
const PATHS = [[[0, 21], [0.7, 12.5], [0, 3.6]], [[-0.6, 8], [-5, 8], [-9.2, 6.8]], [[4.2, -0.6], [8.8, 1], [11.6, 4]], [[1.6, 10.4], [6.4, 11.4]], [[2.9, -4.2], [6.6, -7.6]], [[-3.2, -4], [-6.4, -7.6], [-10.2, -11]]];
function albedo(x, z, o) {                                   // o に [赤, 緑, 青, 小道らしさ] を入れる(画面の色そのまま、0〜1)
  const a = clamp(fbm(x * 0.09 + 9, z * 0.09 + 4) * 1.7 - 0.35), b = noise(x * 0.55, z * 0.55 + 30), c = noise(x * 2.3, z * 2.3);
  let R = mix(0.44, 0.63, a) + (b - 0.5) * 0.07, G = mix(0.67, 0.81, a) + (b - 0.5) * 0.06, B = mix(0.33, 0.40, a) + (b - 0.5) * 0.02; const d = Math.hypot(x - STAGE.pond.x, z - STAGE.pond.z), rr = Math.hypot(x, z); let way = 0;
  if (rr < 24) for (const line of PATHS) for (let i = 1; i < line.length; i++) { const [x0, z0] = line[i - 1], [x1, z1] = line[i], u = clamp(((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2)); way = Math.max(way, 1 - Math.hypot(x - mix(x0, x1, u), z - mix(z0, z1, u)) / (0.95 + (b - 0.5) * 0.9 + (c - 0.5) * 0.35)); }
  way = smooth(way * 3.2); const sand = Math.max(way, smooth((STAGE.pond.r + 0.55 + (b - 0.5) * 0.8 - d) / 0.7)), q = 0.93 + c * 0.12; R = mix(R, 0.87 * q, sand); G = mix(G, 0.76 * q, sand); B = mix(B, 0.56 * q, sand);
  let ao = 1; for (const s of stage.near(x, z)) if (s.kind !== 'plaza') ao = Math.min(ao, 1 - 0.34 * Math.exp(-Math.max(0, stage.side(s, x, z)) * 2.6)); if (rr > 22.4 && rr < 23.6) ao *= 0.93; const e = c * 0.06 + 0.96; o[0] = R * ao * e; o[1] = G * ao * e; o[2] = B * ao * e; o[3] = sand; return o;
}
{ const N = mobile ? 512 : 768, W = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), im = c.createImageData(N, N), o = [0, 0, 0, 0];
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k += 4) { albedo((i + 0.5) / N * W - W / 2, (j + 0.5) / N * W - W / 2, o); im.data[k] = o[0] * 255; im.data[k + 1] = o[1] * 255; im.data[k + 2] = o[2] * 255; im.data[k + 3] = 255; } c.putImageData(im, 0, 0);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; tex.flipY = false;
  const disc = (radii, seg, colored) => { const p = [], uv = [], col = [], ix = [], nn = [], q = C('#fff'), o = []; for (const R of radii) for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, x = Math.sin(a) * R, z = Math.cos(a) * R, e = 0.05; p.push(x, ground(x, z), z); V1.set(ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)).normalize(); nn.push(V1.x, V1.y, V1.z); uv.push(x / W + 0.5, z / W + 0.5); if (colored) { albedo(x, z, o); q.setRGB(o[0], o[1], o[2], T.SRGBColorSpace); } col.push(q.r, q.g, q.b); }
    for (let j = 1; j < radii.length; j++) for (let i = 0; i < seg; i++) { const a = (j - 1) * (seg + 1) + i, b = a + seg + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
  const near = [], far = [31]; for (let R = 0; R <= 31; R += 0.5) near.push(R); for (let R = 31, d = 1.2; R < 150; d *= 1.17) far.push(R += d);
  const a = new T.Mesh(disc(near, 168), lam({ map: tex })), b = new T.Mesh(disc(far, 168, true), lam()); a.name = 'ground'; a.receiveShadow = true; scene.add(a, b); a.frustumCulled = b.frustumCulled = false; }

/* --- 形いろいろ --- */
function starShape(R, q = 0.5, tip = 0.16) { const s = new T.Shape(), P = []; for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, l = i % 2 ? R * q : R; P.push([Math.cos(a) * l, Math.sin(a) * l]); } P.forEach(([x, y], i) => { const [a, b] = P[(i + 9) % 10], [c, d] = P[(i + 1) % 10], k = i % 2 ? tip * 0.6 : tip; s[i ? 'lineTo' : 'moveTo'](mix(x, a, k), mix(y, b, k)); s.quadraticCurveTo(x, y, mix(x, c, k), mix(y, d, k)); }); s.closePath(); return s; }   // 角の丸い星
// 上が平らで角の丸い柱(岩・切り株・石・幹)。上の面はちょうど高さ h
function pillar(R, h, { deep = 1, seg = 24, bevel = 0.2, wob = 0, seed = 1, flare = 0, rings = [0.35, 0.7], flat = false, ridge = 0 } = {}) {
  const rows = [[0, h, 0], ...rings.map(f => [(R - bevel) * f, h, 0]), [R - bevel, h, 0.4]]; for (let i = 1; i <= 4; i++) { const a = i / 4 * PI / 2; rows.push([R - bevel + bevel * Math.sin(a), h - bevel + bevel * Math.cos(a), 1]); } const base = h - bevel; for (const u of [0.35, 0.7, 1]) { const y = mix(base, 0, u); rows.push([R * (1 + flare * u ** 3), y, 1]); } rows.push([R * (1 + flare), -deep, 1]);
  const p = [], ix = []; for (const [q, y, w] of rows) for (let i = 0; i < seg; i++) { const a = i / seg * TAU, k = 1 + w * (wob * (Math.sin(a * 3 + seed) + 0.6 * Math.sin(a * 5 + seed * 2.3 + y * 0.8) + 0.4 * Math.sin(a * 8 + seed * 3.1 - y)) / 2 + ridge * Math.sin(a * Math.round(seg / 3))); p.push(Math.sin(a) * q * k, y, Math.cos(a) * q * k); }
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < seg; i++) { const a = (j - 1) * seg + i, b = (j - 1) * seg + (i + 1) % seg, c = a + seg, d = b + seg; if (j > 1) ix.push(a, d, b); ix.push(a, c, d); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); if (flat) g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
function roundBox(w, h, d, b, n = 3) {                       // 角の丸い箱
  const p = [], nn = [], ix = [], ax = L => { const a = []; for (let i = 0; i <= n; i++) a.push(-L / 2 + b * (1 - Math.cos(i / n * PI / 2))); return [...a, ...a.slice().reverse().map(v => -v)]; }, X = ax(w), Y = ax(h), Z = ax(d), c = V(), q = V();
  const face = (U, W2, f) => { const o = p.length / 3, m = U.length; for (const u of U) for (const v of W2) { q.copy(f(u, v)); c.set(clamp(q.x, -w / 2 + b, w / 2 - b), clamp(q.y, -h / 2 + b, h / 2 - b), clamp(q.z, -d / 2 + b, d / 2 - b)); q.sub(c).normalize(); nn.push(q.x, q.y, q.z); p.push(c.x + q.x * b, c.y + q.y * b, c.z + q.z * b); } for (let i = 1; i < m; i++) for (let j = 1; j < W2.length; j++) { const a = o + (i - 1) * W2.length + j - 1, e = a + W2.length; ix.push(a, e, e + 1, a, e + 1, a + 1); } };
  face(X, Y, (u, v) => V(u, v, d / 2)); face(X, Y, (u, v) => V(-u, v, -d / 2)); face(Z, Y, (u, v) => V(w / 2, v, -u)); face(Z, Y, (u, v) => V(-w / 2, v, u)); face(X, Z, (u, v) => V(u, h / 2, -v)); face(X, Z, (u, v) => V(u, -h / 2, v));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setIndex(ix); return g;
}
const starGeo = (R, depth, bevel, q = 0.52) => { const g = new T.ExtrudeGeometry(starShape(R - bevel, q), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 3 }); g.center(); return g; };
const props = new Build(), leaves = new Build(), tint = (hex, k = 1) => C(hex).multiplyScalar(k), blend = (a, b, k, o) => o.copy(a).lerp(b, clamp(k));

/* --- 乗れる物 --- */
const PAINT = ['#e8736b', '#f2bf52', '#6db3d6', '#8cc47a', '#c79ad8'], WOOD = C('#e5bd85'), CREAM = C('#fff4dc'), GOLD = C('#ffc94d');
{ const stoneA = C('#d9d0c0'), stoneB = C('#b9ad9a'), stoneD = C('#8f8474'), moss = C('#93c566'), mossD = C('#79ad55'), bark = C('#9a6a45'), barkD = C('#6f4a32'), ringA = C('#f0cf9b'), ringB = C('#d9a96c'); let paint = 0;
  const heart = new T.Shape(); heart.moveTo(0, -0.42); heart.bezierCurveTo(-0.75, 0.05, -0.42, 0.55, 0, 0.22); heart.bezierCurveTo(0.42, 0.55, 0.75, 0.05, 0, -0.42);
  const marks = [starGeo(0.46, 0.03, 0.05), new T.ExtrudeGeometry(heart, { depth: 0.05, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }).center(), new T.CylinderGeometry(0.36, 0.4, 0.12, 24).rotateX(PI / 2)];
  const wedge = (r0, r1, a0, a1, y, col, m) => { const g = new T.BufferGeometry(), p = [], ix = [], n = []; for (let i = 0; i <= 4; i++) { const a = mix(a0, a1, i / 4); for (const q of [r0, r1]) { p.push(Math.sin(a) * q, y, Math.cos(a) * q); n.push(0, 1, 0); } } for (let i = 0; i < 4; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); props.add(g, m, col); };
  for (const id in stage.byId) {
    const q = stage.byId[id], base = q.y1 - q.h, m = at(q.x, base, q.z, 1, 0, q.rot, 0);
    if (q.kind === 'block') {                                // 積み木: 高さ1.4の箱を重ねる。1つごとに色と模様を変える
      const n = Math.max(1, Math.round(q.h / 1.4)), hh = q.h / n, w = q.hw * 2, f = 0.24; for (let k = 0; k < n; k++) { const low = k ? 0 : 1, cy = hh * (k + 0.5) - low / 2, col = C(PAINT[(paint + k) % 5]); props.add(roundBox(w, hh + low, w, 0.13), m.clone().multiply(at(0, cy, 0)), (v, nn, o) => blend(WOOD, tint('#c99a62'), 0.5 - v.y / hh * 0.5 + (Math.sin(v.y * 40) * 0.05), o));
        const plate = roundBox(w - f * 2, hh - f * 2, 0.09, 0.04, 1), mark = marks[(paint + k) % 3]; for (let s = 0; s < 4; s++) { const t = m.clone().multiply(at(0, hh * (k + 0.5), 0, 1, 0, s * PI / 2, 0)); props.add(plate, t.clone().multiply(at(0, 0, w / 2)), col); props.add(mark, t.clone().multiply(at(0, 0, w / 2 + 0.05, 0.92)), CREAM); } }
      props.add(roundBox(w - f * 2, 0.03, w - f * 2, 0.012, 1), m.clone().multiply(at(0, q.h, 0)), C(PAINT[(paint + n) % 5]).lerp(WOOD, 0.35)); paint += n;
    } else if (q.kind === 'rock' || q.kind === 'stone' || q.kind === 'islet') {
      const big = q.kind === 'rock'; props.add(pillar(q.r, q.h, { seg: big ? 17 : 14, bevel: big ? 0.34 : 0.12, wob: 0.1, seed: q.x, flat: true, flare: big ? 0.07 : 0.05 }), m, (v, nn, o) => { blend(stoneD, stoneB, v.y / q.h + 0.25 + hash(v.x * 9, v.z * 9) * 0.25, o); if (q.kind !== 'stone' && nn.y > 0.55) blend(mossD, moss, hash(v.x * 5, v.z * 7), o); return o; });
    } else if (q.kind === 'stump') {
      props.add(pillar(q.r, q.h, { seg: 30, bevel: 0.07, ridge: 0.022, wob: 0.05, seed: q.z, flare: 0.16, rings: [0.12, 0.2, 0.34, 0.42, 0.56, 0.64, 0.78, 0.86, 0.95] }), m, (v, nn, o) => { const d = Math.hypot(v.x, v.z) / q.r; return nn.y > 0.8 && d < 0.93 ? blend(ringA, ringB, [0.16, 0.38, 0.6, 0.82].some(k => Math.abs(d - k) < 0.05) ? 1 : 0.12, o) : blend(barkD, bark, v.y / q.h + 0.1 + 0.3 * Math.sin(Math.atan2(v.x, v.z) * 10), o); });
    } else if (q.kind === 'log') {
      const R = q.h * 0.56, L = q.hw * 2, t = m.clone().multiply(at(0, q.h - R, 0, 1, 0, 0, PI / 2)); props.add(new T.CylinderGeometry(R, R * 1.04, L, 22, 6), t, (v, nn, o) => blend(barkD, bark, 0.6 + 0.4 * Math.sin(Math.atan2(v.x, v.z) * 9 + v.y), o)); for (const s of [1, -1]) for (let k = 0; k < 4; k++) props.add(new T.CircleGeometry(R * (1 - k * 0.23), 22), t.clone().multiply(at(0, s * (L / 2 + 0.005 + k * 0.004), 0, 1, -s * PI / 2, 0, 0)), k % 2 ? ringB : ringA);
    } else {                                                 // まん中の石だたみと、石の台
      const alt = q.kind === 'altar'; props.add(pillar(q.r, q.h, { seg: 48, bevel: alt ? 0.1 : 0.07, rings: [0.5] }), m, (v, nn, o) => blend(stoneD, stoneB, alt ? 0.35 + v.y / q.h * 0.5 : 0.55, o)); if (alt) for (const [y, w] of [[0.32, 0.05], [q.h - 0.3, 0.06]]) props.add(new T.TorusGeometry(q.r + 0.01, w, 6, 48).rotateX(PI / 2), m.clone().multiply(at(0, y, 0)), stoneA);
      for (const [r0, r1, n] of alt ? [[0.95, q.r - 0.2, 12]] : [[2.25, 3.2, 20], [3.28, q.r - 0.16, 26]]) for (let i = 0; i < n; i++) wedge(r0, r1, (i + 0.035) / n * TAU, (i + 0.965) / n * TAU, q.h + 0.012, C(stoneB).lerp(stoneA, 0.35 + rnd() * 0.65), m);
      if (alt) { props.add(new T.CylinderGeometry(0.88, 0.88, 0.02, 32), m.clone().multiply(at(0, q.h, 0)), stoneB); props.add(starGeo(0.74, 0.01, 0.01), m.clone().multiply(at(0, q.h + 0.012, 0, 1, -PI / 2, 0, 0)), GOLD); }
    }
  } }

/* --- 柵: 外周の輪と、跳び越えて入る囲い --- */
{ const wood = (v, nn, o) => blend(C('#c08f5e'), C('#e9c79a'), v.y * 0.7 + 0.35, o), rail = C('#d9b080'), post = pillar(0.13, 1.22, { seg: 9, bevel: 0.06, deep: 0.3, rings: [] }), bar = (x0, y0, z0, x1, y1, z1, h) => { const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0); V3.set(x1 - x0, y1 - y0, z1 - z0).divideScalar(L); Q1.setFromUnitVectors(V2.set(1, 0, 0), V3); props.add(roundBox(L + 0.06, h, 0.07, 0.02, 1), new T.Matrix4().compose(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Q1, V(1, 1, 1)), rail); };
  const N = 72, P = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, x = Math.sin(a) * STAGE.fence, z = Math.cos(a) * STAGE.fence; P.push([x, ground(x, z), z]); props.add(post, at(x, ground(x, z), z, [1, 1 + (hash(i, 3) - 0.5) * 0.06, 1], 0, a, 0), wood); }
  P.forEach(([x, y, z], i) => { const [a, b, c] = P[(i + 1) % N]; for (const h of [0.45, 0.9]) bar(x, y + h, z, a, b + h, c, 0.15); });
  const p = STAGE.pen, h = p.w / 2, by = ground(p.x, p.z), w = (lx, lz) => [p.x + lx * Math.cos(p.rot) + lz * Math.sin(p.rot), p.z - lx * Math.sin(p.rot) + lz * Math.cos(p.rot)], K = [[-h, -h], [h, -h], [h, h], [-h, h]];
  K.forEach(([x0, z0], i) => { const [x1, z1] = K[(i + 1) % 4]; for (let k = 0; k < 3; k++) { const [x, z] = w(mix(x0, x1, k / 3), mix(z0, z1, k / 3)); props.add(post, at(x, by, z, [1, stage.penH / 1.22, 1], 0, p.rot, 0), wood); } const [a, b] = w(x0, z0), [c, d] = w(x1, z1); for (const y of [0.4, 0.84]) bar(a, by + y * stage.penH / p.h, b, c, by + y * stage.penH / p.h, d, 0.15 * stage.penH / p.h); }); }

/* --- 木と茂み。葉は丸いかたまりに小さな葉をたくさん貼って、ふわふわに見せる --- */
const LEAF = { green: ['#4f9447', '#a4d163'], lime: ['#6fa844', '#d3e274'], pink: ['#d97f98', '#ffd3da'] };
function puffs(list, look, n) {                              // list: [{x,y,z,r}]
  const [a, b] = LEAF[look].map(C), lo = Math.min(...list.map(p => p.y - p.r)), hi = Math.max(...list.map(p => p.y + p.r)), ico = new T.IcosahedronGeometry(1, 3), col = C('#fff'), d = V(), c = V(), u = V(), w = V(), up = V(0, 1, 0);
  for (const p of list) { props.add(ico, at(p.x, p.y, p.z, p.r * 0.93), (v, nn, o) => blend(a, b, (p.y + v.y * p.r - lo) / (hi - lo) * 0.75 + v.y * 0.16, o));
    for (let i = 0; i < n * p.r * p.r; i++) { d.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); c.set(p.x, p.y, p.z).addScaledVector(d, p.r * mix(0.92, 1, rnd())); if (list.some(q => q !== p && Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z) < q.r * 0.93)) continue; const s = mix(0.13, 0.24, rnd()), t = rnd() * TAU; u.crossVectors(d, up).normalize(); w.crossVectors(d, u); u.multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)).normalize(); w.crossVectors(d, u).multiplyScalar(s * 0.55); u.addScaledVector(d, 0.45).multiplyScalar(s); blend(a, b, (c.y - lo) / (hi - lo) * 0.8 + d.y * 0.18 + (rnd() - 0.5) * 0.3, col);
      const A = c.clone().sub(u), B = c.clone().add(u); leaves.tri(A, c.clone().add(w), B, d, col); leaves.tri(A, B, c.clone().sub(w), d, col); } }
}
{ const a = C('#7a5238'), b = C('#a97b52'); for (const q of stage.solids) if (q.tree) { const t = q.tree; props.add(pillar(0.4 * t.s, 6 * t.s, { seg: 12, bevel: 0.1, wob: 0.1, ridge: 0.03, seed: t.x, flare: 0.3, rings: [] }), at(t.x, t.y, t.z), (v, nn, o) => blend(a, b, 0.5 + 0.4 * Math.sin(Math.atan2(v.x, v.z) * 4 + v.y), o)); puffs(t.puffs, t.look, mobile ? 55 : 85); }
  STAGE.bushes.forEach(([R, an], i) => { const x = Math.sin(an) * R, z = Math.cos(an) * R, y = ground(x, z); puffs([[0, 0.38, 0, 0.72], [0.48, 0.24, 0.16, 0.5], [-0.46, 0.26, -0.1, 0.52]].map(([a, b, c, s]) => ({ x: x + a, y: y + b, z: z + c, r: s })), i % 3 ? 'green' : 'lime', 90); }); }
props.mesh(lam()).name = 'props'; { const m = new T.Mesh(leaves.geo(), world(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'leaf')); m.receiveShadow = false; m.name = 'leaves'; scene.add(m); }
{ // 柵の外の林
  const g = new Build(), ico = new T.IcosahedronGeometry(1, 2), a = C('#5c9a4e'), b = C('#aed06c'); g.add(new T.CylinderGeometry(0.22, 0.34, 3, 6), at(0, 1, 0), C('#8a6244')); for (const [x, y, z, s] of [[0, 3.9, 0, 1.75], [0.9, 3.2, 0.5, 1.15], [-0.8, 3.3, -0.5, 1.2]]) g.add(ico, at(x, y, z, s), (v, nn, o) => blend(a, b, (y + v.y * s - 2) / 3.6, o));
  const n = 130, m = new T.InstancedMesh(g.geo(), lam(), n), spots = []; for (let i = 0, t = 0; i < n && t < 6000; t++) { const an = rnd() * TAU, R = 36 + rnd() ** 1.6 * 46, x = Math.sin(an) * R, z = Math.cos(an) * R; if (spots.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.2)) continue; spots.push([x, z]); const s = mix(0.85, 1.75, rnd()); m.setMatrixAt(i, at(x, ground(x, z), z, [s, s * mix(0.9, 1.25, rnd()), s], 0, rnd() * TAU, 0)); m.setColorAt(i, C('#fff').setHSL(mix(0.2, 0.33, rnd()), 0.3, mix(0.72, 0.95, rnd()))); i++; } m.frustumCulled = false; scene.add(m); }

/* --- 草と花 --- */
const grass = (() => {
  const g = new Build(), n = 5, col = C('#fff'), up = V(0, 1, 0); for (let i = 0; i < n; i++) { const a = i / n * TAU, h = 0.17 + 0.08 * hash(i, 1), o = 0.08, b = 0.032, c = Math.cos(a), s = Math.sin(a), k = g.p.length / 3; for (const [x, y, z, t] of [[c * o - s * b, 0, s * o + c * b, 0.8], [c * o + s * b, 0, s * o - c * b, 0.8], [c * (o + 0.09), h, s * (o + 0.09), 1.26]]) { g.p.push(x, y, z); g.n.push(0, 1, 0); g.c.push(t, t, t); } g.i.push(k, k + 1, k + 2); }
  const N = mobile ? CONFIG.render.grassMobile : CONFIG.render.grass, m = new T.InstancedMesh(g.geo(), world(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'grass'), N), o = []; let k = 0;
  for (let t = 0; k < N && t < N * 3; t++) { const a = rnd() * TAU, R = rnd() < 0.8 ? Math.sqrt(rnd()) * 22.8 : mix(23.2, 32, rnd()), x = Math.sin(a) * R, z = Math.cos(a) * R, dp = Math.hypot(x - STAGE.pond.x, z - STAGE.pond.z); if (dp < STAGE.pond.r - 0.1 || stage.near(x, z).some(q => !q.open && stage.side(q, x, z) < 0.05)) continue; albedo(x, z, o); if (o[3] > 0.35 + rnd() * 0.4) continue; const s = mix(0.7, 1.25, rnd()), y = mix(0.7, 1.3, rnd()) * (dp < STAGE.pond.r + 0.9 && rnd() < 0.5 ? 2.1 : 1); m.setMatrixAt(k, at(x, ground(x, z) - 0.02, z, [s, y, s], 0, rnd() * TAU, 0)); const q = mix(0.94, 1.1, rnd()); m.setColorAt(k++, col.setRGB(o[0] * q * 1.02, o[1] * q * 1.02, o[2] * q * 0.95, T.SRGBColorSpace)); }
  m.count = k; m.receiveShadow = true; m.frustumCulled = false; m.name = 'grass'; scene.add(m); return { mesh: m, full: k };
})();
{ const stem = new Build(), head = new Build(), gr = C('#6da84c'), up = V(0, 1, 0); for (const a of [0, 2.1, 4.2]) stem.tri(V(Math.cos(a) * 0.018, 0, Math.sin(a) * 0.018), V(Math.cos(a + 1.6) * 0.018, 0, Math.sin(a + 1.6) * 0.018), V(0, 0.42, 0), up, gr); stem.tri(V(0, 0.08, 0), V(0.13, 0.22, 0.03), V(0.02, 0.15, 0.05), up, gr); stem.add(new T.IcosahedronGeometry(0.05, 1), at(0, 0.44, 0, [1, 0.7, 1]), C('#ffd65a'));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, q = (r, d, y) => V(Math.cos(a + d) * r, 0.42 + y, Math.sin(a + d) * r), A = q(0.03, 0, 0.01), B = q(0.13, 0.42, 0.035), D = q(0.185, 0, 0.03), E = q(0.13, -0.42, 0.035), c = C('#fff'), e = C('#eee'); head.tri(A, B, D, up, e); head.tri(A, D, E, up, c); }
  const list = [], COL = ['#ffffff', '#fff2b0', '#ffb7c8', '#d9c2f5', '#ff9f8f', '#ffd97a'].map(C); for (let c = 0; c < 62; c++) { const a = rnd() * TAU, R = c < 46 ? Math.sqrt(rnd()) * 22 : mix(24, 30, rnd()), cx = Math.sin(a) * R, cz = Math.cos(a) * R, col = pickOne(COL); for (let k = 0; k < 9; k++) { const x = cx + (rnd() - 0.5) * 2.2, z = cz + (rnd() - 0.5) * 2.2, rr = Math.hypot(x, z); if (Math.abs(rr - 23) < 0.3 || Math.hypot(x - STAGE.pond.x, z - STAGE.pond.z) < STAGE.pond.r + 0.3 || stage.near(x, z).some(q => stage.side(q, x, z) < 0.2) || albedo(x, z, [])[3] > 0.3) continue; list.push([at(x, ground(x, z), z, mix(0.8, 1.25, rnd()), (rnd() - 0.5) * 0.35, rnd() * TAU, (rnd() - 0.5) * 0.35), rnd() < 0.8 ? col : pickOne(COL)]); } }
  for (const b of [stem, head]) { const m = new T.InstancedMesh(b.geo(), world(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'grass'), list.length); list.forEach(([q, c], i) => { m.setMatrixAt(i, q); if (b === head) m.setColorAt(i, c); }); m.receiveShadow = true; m.frustumCulled = false; m.name = 'flower'; scene.add(m); } }

/* --- 池 --- */
{ const p = STAGE.pond, g = new Build(), ico = new T.IcosahedronGeometry(1, 1); ico.computeVertexNormals(); for (let i = 0; i < 54; i++) { const a = i / 54 * TAU + rnd() * 0.08, R = p.r + 0.12 + (rnd() - 0.5) * 0.35, x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R, s = mix(0.14, 0.32, rnd()); g.add(ico, at(x, ground(x, z) + s * 0.2, z, [s, s * 0.62, s * mix(0.8, 1.2, rnd())], 0, rnd() * 6, 0), C('#cfc5b3').multiplyScalar(mix(0.78, 1.05, rnd()))); }
  const pad = new T.CircleGeometry(1, 22, 0.25, TAU - 0.5).rotateX(-PI / 2); for (const [a, R, s, fl] of [[0.6, 3.3, 0.55, 1], [0.95, 3.75, 0.36], [2.5, 3.1, 0.5], [2.75, 3.7, 0.4, 1], [4.4, 3.4, 0.5], [5.2, 3, 0.42]]) { const x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R; g.add(pad, at(x, p.level + 0.035, z, s, 0, a * 3, 0), (v, nn, o) => blend(C('#5d9f4c'), C('#93c763'), Math.hypot(v.x, v.z), o)); if (fl) for (let k = 0; k < 14; k++) { const b = k / 7 * TAU + (k > 6 ? 0.45 : 0), t = k > 6 ? 0.5 : 1; g.add(new T.ConeGeometry(0.075, 0.26, 5), at(x + Math.sin(b) * 0.1 * t, p.level + 0.14, z + Math.cos(b) * 0.1 * t, [1, 1, 0.5], Math.cos(b) * 0.75 * t, 0, -Math.sin(b) * 0.75 * t), C('#ffc6d6').lerp(C('#fff'), t * 0.35)); } }
  g.mesh(lam()).name = 'pondside';
  const pos = [], dep = [], ix = [], seg = 72, RR = [0, 1, 2, 2.8, 3.3, 3.7, 4, 4.3, 4.55, 4.8, 5, 5.2]; for (const R of RR) for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R; pos.push(x, p.level, z); dep.push(p.level - ground(x, z)); } for (let j = 1; j < RR.length; j++) for (let i = 0; i < seg; i++) { const a = (j - 1) * (seg + 1) + i, b = a + seg + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); }
  const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); w.setAttribute('dep', new T.Float32BufferAttribute(dep, 1)); w.setIndex(ix);
  U.uWade = { value: 0 }; const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'attribute float dep;varying float d;varying vec3 w;void main(){d=dep;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float d;varying vec3 w;uniform float uTime,uWade;uniform vec4 uBlob;
float n(vec2 p){return sin(p.x*1.7+uTime*.8)*sin(p.y*1.9-uTime*.6)+.6*sin(p.x*3.1-p.y*2.3+uTime*1.1);}
void main(){vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(v.y,0.),3.),k=smoothstep(0.,.4,d);vec3 c=mix(vec3(.56,.86,.84),vec3(.25,.64,.76),k);c=mix(c,vec3(.80,.94,.98),f*.6);
float s=n(w.xz*1.6)+n(w.zx*2.7+4.);c+=smoothstep(1.15,1.5,s)*.4;float e=distance(w.xz,uBlob.xy);c+=uWade*smoothstep(.35,1.,sin(e*8.-uTime*7.))*exp(-e*1.5)*.6;
float foam=smoothstep(.09,.02,d+.022*sin(uTime*1.6+w.x*3.+w.z*2.));gl_FragColor=vec4(mix(c,vec3(1.),foam*.75),smoothstep(-.01,.03,d)*mix(.62,.86,k));}` });
  const m = new T.Mesh(w, mat); m.renderOrder = 1; m.name = 'water'; scene.add(m); }
r.shadowMap.needsUpdate = true;
$('#cv').addEventListener('webglcontextrestored', () => { r.shadowMap.needsUpdate = true; });   // スマホで描画の装置が一度切れて戻ったとき、影も描き直す

/* ============================================================
   星と、光の粒
   ============================================================ */
const starMesh = new T.InstancedMesh(starGeo(0.56, 0.1, 0.12, 0.54), new T.ShaderMaterial({ uniforms: { uTime: U.uTime, s: { value: SUN } }, vertexShader: 'varying vec3 n,w;void main(){vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;n=mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 n,w;uniform vec3 s;uniform float uTime;void main(){vec3 N=normalize(n),v=normalize(cameraPosition-w);float d=.5+.5*dot(N,s);vec3 c=mix(vec3(.94,.56,.10),vec3(1.,.83,.26),smoothstep(.1,.8,d));c=mix(c,vec3(1.,.95,.62),smoothstep(.72,1.,d)*.65);
c+=vec3(1.,.97,.8)*(pow(max(dot(reflect(-v,N),s),0.),16.)*.8+smoothstep(.92,1.,sin(dot(w,vec3(.8,1.3,.5))*1.5-uTime*2.4))*.3)+vec3(1.,.72,.2)*pow(1.-max(dot(N,v),0.),2.2)*.32;gl_FragColor=vec4(min(c,1.),1.);}` }), stage.stars.length);
starMesh.frustumCulled = false; scene.add(starMesh);
const softDot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 31); q.addColorStop(0, '#fff'); q.addColorStop(0.45, '#fffb'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const starSpot = new T.InstancedMesh(new T.PlaneGeometry(1.5, 1.5).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0x2c3a12, map: softDot, transparent: true, opacity: 0.38, depthWrite: false }), stage.stars.length); starSpot.frustumCulled = false; starSpot.renderOrder = 2; scene.add(starSpot);
const beams = Array.from({ length: Math.max(0, CONFIG.star.beacon) }, () => { const m = new T.Mesh(new T.CylinderGeometry(0.42, 0.62, 13, 20, 1, true).translate(0, 6.5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float h;varying vec3 n,w;void main(){h=uv.y;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying float h;varying vec3 n,w;uniform float k;void main(){float e=abs(dot(normalize(n.xz),normalize((cameraPosition-w).xz)));gl_FragColor=vec4(vec3(1.,.86,.42),pow(1.-h,1.6)*e*e*.42*k);}' })); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return m; });

/* いつもカメラを向く小さな板を、まとめて1回で描く。形: 0けむり 1星 2輪 3紙ふぶき 4にじみ 5きらめき 6しずく 7星の後ろの光。毎コマ put() で並べ直す */
const SP = (() => {
  const MAX = 480, g = new T.InstancedBufferGeometry(), P = new Float32Array(MAX * 4), K = new Float32Array(MAX * 4), O = new Float32Array(MAX * 3); let n = 0; g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at3 = [['aP', P, 4], ['aK', K, 4], ['aO', O, 3]].map(([k, a, s]) => { const b = new T.InstancedBufferAttribute(a, s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 aP,aK;attribute vec3 aO;varying vec2 q;varying vec4 k;varying vec2 o;void main(){q=position.xy;k=aK;o=aO.yz;vec2 p=q;if(aO.y==3.)p*=vec2(cos(aO.x*2.3),.62);float c=cos(aO.x),s=sin(aO.x);p=mat2(c,s,-s,c)*p*aP.w;vec4 m=viewMatrix*vec4(aP.xyz,1.);float z=length(m.xyz);if(aO.y!=0.&&aO.y!=3.&&aO.y!=7.){float f=1.-min(aP.w*.9,z*.5)/z;m.xyz*=f;p*=f;}m.xy+=p;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec2 q;varying vec4 k;varying vec2 o;
float star(vec2 p,float r,float f){const vec2 a=vec2(.809016994,-.587785252),b=vec2(-.809016994,-.587785252);p.x=abs(p.x);p-=2.*max(dot(a,p),0.)*a;p-=2.*max(dot(b,p),0.)*b;p.x=abs(p.x);p.y-=r;vec2 e=f*vec2(-a.y,a.x)-vec2(0.,1.);float h=clamp(dot(p,e)/dot(e,e),0.,r);return length(p-e*h)*sign(p.y*e.x-p.x*e.y);}
void main(){float a,l=length(q);int t=int(o.x+.5);if(t==0)a=smoothstep(1.,.3,l);else if(t==1)a=smoothstep(.05,-.05,star(q,.92,.52));else if(t==2)a=smoothstep(.17,.02,abs(l-.8));else if(t==3)a=1.;else if(t==4||t==7)a=exp(-l*l*4.5)*smoothstep(1.,.7,l);
else if(t==5){vec2 b=abs(q);a=min(1.,(exp(-b.x*17.)*exp(-b.y*3.)+exp(-b.y*17.)*exp(-b.x*3.))*smoothstep(1.,.6,max(b.x,b.y)));}else a=smoothstep(1.,.8,l);
a*=k.a;if(a<.004)discard;gl_FragColor=vec4(k.rgb*a,a*(1.-o.y));}` });
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
  return { begin() { n = 0; }, put(x, y, z, size, col, alpha, shape, rot = 0, add = 0) { if (n >= MAX || alpha <= 0) return; P.set([x, y, z, size], n * 4); K.set([col[0], col[1], col[2], alpha], n * 4); O.set([rot, shape, add], n * 3); n++; }, end() { g.instanceCount = n; for (const b of at3) b.needsUpdate = true; } };
})();
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), GLOW = hex('#ffd76a'), SPARK = hex('#fff3c2'), DUST = hex('#f3ead2'), WATER = hex('#d8f4f8'), CONFETTI = ['#e8736b', '#ffd15c', '#6db3d6', '#8cc47a', '#c79ad8', '#ffffff'].map(hex), LEAFY = ['#8cc05e', '#b9da76', '#5c9f4c'].map(hex);
/* 粒: k=形 v=速さ g=落ちる強さ d=空気の抵抗 life=寿命 s=大きさ gr=広がり a=濃さ w=回る速さ */
const bits = []; const spray = q => { if (bits.length > 260) bits.shift(); bits.push({ t: 0, vx: 0, vy: 0, vz: 0, g: 0, d: 0, gr: 0, a: 1, rot: 0, w: 0, add: 0, ...q }); };
function drawBits(dt) { for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t >= b.life) { bits.splice(i, 1); continue; } if (b.t < 0) continue; const f = Math.exp(-b.d * dt); b.vx *= f; b.vz *= f; b.vy = b.vy * f - b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.w * dt; const u = b.t / b.life; SP.put(b.x, b.y, b.z, b.s * (1 + b.gr * u), b.c, b.a * (b.k === 0 ? (1 - u) * smooth(u * 8) : smooth((1 - u) * 2.5)), b.k, b.rot, b.add); } }
const R = (a, b) => a + Math.random() * (b - a);
const FX = {
  dust(x, y, z, n, v, s = 0.2) { for (let i = 0; i < n; i++) { const a = R(0, TAU), q = R(0.4, 1) * v; spray({ k: 0, x: x + Math.sin(a) * 0.15, y: y + 0.08, z: z + Math.cos(a) * 0.15, vx: Math.sin(a) * q, vy: R(0.3, 1.1), vz: Math.cos(a) * q, d: 3.5, life: R(0.35, 0.6), s: R(0.7, 1.2) * s, gr: 1.3, c: DUST, a: 0.55 }); } },
  ring(x, y, z, n) { for (let i = 0; i < n; i++) { const a = i / n * TAU; spray({ k: 0, x: x + Math.sin(a) * 0.4, y: y + 0.1, z: z + Math.cos(a) * 0.4, vx: Math.sin(a) * 3.2, vy: 0.5, vz: Math.cos(a) * 3.2, d: 5, life: R(0.4, 0.55), s: 0.2, gr: 1.4, c: DUST, a: 0.6 }); } },
  star(q) { spray({ k: 4, x: q.x, y: q.y, z: q.z, life: 0.4, s: 1, gr: 0.9, c: GLOW, a: 0.5, add: 1 }); spray({ k: 2, x: q.x, y: q.y, z: q.z, life: 0.45, s: 0.5, gr: 2.4, c: GLOW, a: 0.75, add: 0.5 }); spray({ k: 5, x: q.x, y: q.y, z: q.z, life: 0.35, s: 1.5, gr: 0.2, c: SPARK, a: 0.8, add: 1 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, v = R(3, 5.5); spray({ k: i % 3 ? 1 : 5, x: q.x, y: q.y, z: q.z, vx: Math.sin(a) * v, vy: R(1.5, 5), vz: Math.cos(a) * v, g: 9, d: 1.8, life: R(0.5, 0.85), s: R(0.13, 0.24), c: i % 2 ? GLOW : SPARK, w: R(-8, 8), rot: R(0, 6), add: 0.35 }); } },
  splash(x, z, n, v = 1) { const y = STAGE.pond.level; for (let i = 0; i < n; i++) { const a = R(0, TAU), q = R(0.8, 2.6) * v; spray({ k: 6, x: x + Math.sin(a) * 0.35, y: y + 0.05, z: z + Math.cos(a) * 0.35, vx: Math.sin(a) * q, vy: R(1.8, 4.6) * v, vz: Math.cos(a) * q, g: 13, life: R(0.4, 0.7), s: R(0.045, 0.1), c: WATER, a: 0.9 }); } },
  leaf(x, y, z) { for (let i = 0; i < 9; i++) spray({ k: 1, x: x + R(-0.6, 0.6), y: y + R(0, 0.5), z: z + R(-0.6, 0.6), vx: R(-1.4, 1.4), vy: R(-0.5, 1.4), vz: R(-1.4, 1.4), g: 2.2, d: 1.5, life: R(0.8, 1.5), s: R(0.08, 0.14), c: LEAFY[i % 3], w: R(-5, 5) }); },
  party(x, y, z, n) { for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(1, 4.6); spray({ k: i % 4 ? 3 : 1, x: x + Math.sin(a) * 0.4, y: y + 1.6, z: z + Math.cos(a) * 0.4, vx: Math.sin(a) * v, vy: R(5, 10.5), vz: Math.cos(a) * v, g: 8.5, d: 1.1, life: R(1.6, 2.9), s: R(0.09, 0.17), c: CONFETTI[i % 6], w: R(-9, 9), rot: R(0, 6) }); } },
};

/* --- ちょうちょ --- */
const flies = (() => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.06, 0.2, 0.26, 0.24, 0.25, 0.1); s.bezierCurveTo(0.24, 0.02, 0.1, 0, 0.05, 0); s.bezierCurveTo(0.2, -0.02, 0.2, -0.16, 0.11, -0.17); s.bezierCurveTo(0.03, -0.17, 0, -0.06, 0, 0); const g = new T.ShapeGeometry(s, 5).rotateX(-PI / 2), N = 6, m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }), N * 2); m.frustumCulled = false; scene.add(m);
  const home = [[3, 9], [-7, 4], [-5, -12], [7, -5], [9, 8], [-4, 15]]; for (let i = 0; i < N * 2; i++) m.setColorAt(i, C(['#ffffff', '#ffe27a', '#ffc4d4'][(i >> 1) % 3]));
  return t => { for (let i = 0; i < N; i++) { const [hx, hz] = home[i], a = t * 0.42 + i * 2, x = hx + Math.sin(a) * 2.6 + Math.sin(a * 2.3 + i) * 1.1, z = hz + Math.cos(a * 0.8) * 2.4 + Math.cos(a * 1.9 + i) * 1.2, y = ground(x, z) + 1.15 + Math.sin(a * 3.1) * 0.35 + Math.sin(t * 11 + i) * 0.05, yaw = Math.atan2(Math.cos(a) * 2.6 + Math.cos(a * 2.3 + i) * 2.5, -Math.sin(a * 0.8) * 1.9 - Math.sin(a * 1.9 + i) * 2.3) + PI, f = 0.35 + Math.sin(t * 19 + i * 3) * 0.95; for (const s of [0, 1]) m.setMatrixAt(i * 2 + s, M4.compose(V1.set(x, y, z), Q1.setFromEuler(E1.set(0, yaw, s ? f : -f, 'YXZ')), V2.set(s ? 0.62 : -0.62, 0.62, 0.62))); } m.instanceMatrix.needsUpdate = true; }; })();
E1.order = 'XYZ';

/* ============================================================
   シロ
   ============================================================ */
/* 表情: トロッコ版の表情ウィンドウと同じ仕組み(モーフの重みを120msで混ぜる。まばたき・視線も同じ式)を、本体の顔に使う */
const EYES = /^(blink|joy|squeeze|eye)/, BLEND = 0.12;
class Shiro {
  constructor(root) { this.root = root; this.M = []; this.B = {}; this.home = {}; this.w = {}; this.gx = this.gy = this.tgx = this.tgy = 0; this.k = 1; this.cur = ''; this.shut = 0; this.next = 1.6;
    root.traverse(o => { o.frustumCulled = false; if (o.morphTargetDictionary) this.M.push(o); if (o.isBone) { this.B[o.name] = o; this.home[o.name] = o.position.clone(); } if (o.userData.expressions) this.X = o.userData.expressions; }); this.set(FACE.idle); }
  set(id) { if (id === this.cur) return; this.cur = id; this.from = { ...this.w }; this.to = this.X.find(x => x.name.startsWith(id)).weights; this.k = 0; }
  face(dt) {
    this.k = Math.min(1, this.k + dt / BLEND); const w = {}, k = this.k; let eyes = 0;
    for (const n of new Set([...Object.keys(this.from), ...Object.keys(this.to)])) { const v = mix(this.from[n] || 0, this.to[n] || 0, k); if (v) { w[n] = v; if (EYES.test(n)) eyes = Math.max(eyes, v); } }
    this.w = { ...w };
    this.shut += dt; if (this.shut > this.next + 0.26) { this.shut = 0; this.next = CONFIG.anim.blink > 0 ? (Math.random() < 0.18 ? 0.12 : CONFIG.anim.blink * R(0.65, 1.3)) : 1e9; }   // まばたき。ときどき2回つづけて
    const p = (this.shut - this.next) / 0.26, a = (p > 0 && p < 1 ? Math.sin(p * PI) : 0) * (1 - eyes); this.lid = a;   // 目の形を変える表情では、まばたきしない
    for (const e of 'LR') { const q = Math.max(w['blink_' + e] || 0, a); w['blink_' + e] = q; w['blinkMid_' + e] = 4 * q * (1 - q); }
    const g = Math.min(1, dt * 9); this.gx += (this.tgx - this.gx) * g; this.gy += (this.tgy - this.gy) * g; const c = (1 - eyes) * (1 - Math.max(w.blink_L, w.blink_R));
    w.lookLeft = Math.max(0, this.gx) * c; w.lookRight = Math.max(0, -this.gx) * c; w.lookUp = Math.max(0, this.gy) * c; w.lookDown = Math.max(0, -this.gy) * c;
    for (const m of this.M) for (const n in m.morphTargetDictionary) m.morphTargetInfluences[m.morphTargetDictionary[n]] = w[n] || 0;
  }
  pose(rot, mv) { for (const n in this.B) { const q = rot[n], d = mv[n], b = this.B[n], h = this.home[n]; b.rotation.set(...(q ? q.map(v => v * RAD) : [0, 0, 0])); b.position.set(h.x + (d ? d[0] : 0), h.y + (d ? d[1] : 0), h.z + (d ? d[2] : 0)); } }
}
/* 体の動き。止まる・走る・空中 の3つの姿勢を重みで混ぜ、傾き・沈み込み・耳はバネで遅れてついてくる */
const spring = () => ({ x: 0, v: 0 }), pull = (o, to, hz, damp, dt) => { const w = TAU * hz, n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n; for (let i = 0; i < n; i++) { o.v += ((to - o.x) * w * w - 2 * damp * w * o.v) * h; o.x += o.v * h; } return o.x; };
const rig = new T.Group(), tilt = new T.Group(); rig.add(tilt); scene.add(rig);
class Motion {
  constructor() { this.reset(); }
  reset() { Object.assign(this, { t: 0, ph: 0, mov: 0, run: 0, air: 0, up: 0, lead: 1, k0: 0, idle: 0, vf: 0, vb: 0, hopY: 0, look: 0, lookTo: 0, glance: 3, party: -1, joy: 0, wave: 0, spin: 0, sf: 0, sl: 0, steps: [], pitch: spring(), roll: spring(), sq: spring(), ear: spring(), twitch: spring() }); }
  jumped() { this.sq.v += 34 * CONFIG.anim.squash; this.lead = Math.cos(TAU * this.ph) >= 0 ? 1 : -1; this.k0 = this.run; }
  landed(v) { this.sq.v -= 48 * CONFIG.anim.squash * clamp(v / 11.5, 0.35, 1.3); this.ear.v += 250 * clamp(v / 11.5, 0.2, 1.4) * CONFIG.anim.ear; }
  // v: { turn(向きの変わる速さ), move(このコマで進んだ長さ), speed, slip(進む向きと体の向きの差), grounded, vy, star(近くの星), up/left(前と左への坂), mode }
  update(dt, v, shiro) {
    if (dt <= 0) return; const A = CONFIG.anim, S = CONFIG.model.scale, t = this.t += dt, k01 = clamp(v.speed / CONFIG.move.speed, 0, 1.1), gr = v.grounded;
    this.run += (smooth((k01 - 0.22) / 0.6) - this.run) * ease(10, dt); this.mov += ((gr ? clamp(v.speed / 1.2) : 0) - this.mov) * ease(16, dt); this.air += ((gr ? 0 : 1) - this.air) * ease(gr ? 26 : 18, dt); this.up += (clamp(v.vy / 9, -1, 1) - this.up) * ease(13, dt);
    const G0 = gaitOf(this.run), was = this.ph; if (gr) this.ph += v.move / (G0.stride * S);       // 進んだ距離のぶんだけ足が回る(だから滑らない)
    if (gr && this.mov > 0.5) for (const [n, o] of [['L', 0], ['R', 0.5]]) if (Math.floor(this.ph + o) > Math.floor(was + o)) { this.steps.push(n); this.ear.v += 34 * this.run * A.ear; }
    const g = gait(this.ph % 1, this.run), wa = this.air, wm = this.mov * (1 - wa), wi = (1 - this.mov) * (1 - wa), rot = {}, mv = {};
    const add = (src, w, out) => { if (w < 1e-4) return; for (const n in src) { const a = out[n] || (out[n] = [0, 0, 0]), b = src[n]; for (let i = 0; i < 3; i++) a[i] += b[i] * w; } }, over = (n, q, w) => { const a = rot[n] || (rot[n] = [0, 0, 0]); for (let i = 0; i < 3; i++) a[i] = mix(a[i], q[i], w); };
    // 1. 止まっているとき: 呼吸と、ゆっくりした重心の移動
    this.idle = gr && v.speed < 0.4 ? this.idle + dt : 0; const br = Math.sin(t * TAU / 3.1) * A.breath, bl = Math.sin(t * TAU / 3.1 - 0.8) * A.breath, sw = Math.sin(t * 0.85) * A.breath;
    add({ Spine: [0.4 * br, 0, 0.9 * sw], Chest: [1.6 * br, 0, 0.3 * sw], Head: [-1.4 * bl, 0, 1.4 * Math.sin(t * 0.85 - 0.6) * A.breath], UpperArm_L: [0, 0, 3 + 2.4 * bl], UpperArm_R: [0, 0, -3 - 2.4 * bl] }, wi, rot);
    // 2. 歩き・走り
    add(g.rot, wm, rot); add(g.mv, wm, mv); this.hopY = g.y * wm; mv.Hips = [0, this.hopY, 0];
    // 坂では、前後左右の足を地面の高さに合わせる
    this.sf += (v.up - this.sf) * ease(14, dt); this.sl += (v.left - this.sl) * ease(14, dt); for (const [n, s] of [['L', 1], ['R', -1]]) { const f = g.foot[n].f * wm; add({ ['UpperLeg_' + n]: [0, f * this.sf + s * 0.122 * this.sl, 0] }, 1 - wa, mv); add({ ['Foot_' + n]: [-Math.atan(this.sf) / RAD, 0, Math.atan(this.sl) / RAD] }, 1 - wa, rot); }
    // 3. 空中: 上がる間は腕を上げて足を前後に開き、下りる間は腕をぱたぱたさせる
    if (wa > 1e-4) { const up = Math.max(0, this.up), dn = Math.max(0, -this.up), z = 62 + 14 * up - 6 * dn + Math.sin(t * 44) * 8 * dn, air = { UpperArm_L: [5 * dn - 8 * up, 0, z], UpperArm_R: [5 * dn - 8 * up, 0, -z], LowerArm_L: [0, 0, 20 - 8 * dn], LowerArm_R: [0, 0, 8 * dn - 20], Spine: [3 * this.k0, 0, 0], Chest: [4 * dn - 4 * up, 0, 0], Head: [6 * dn - 6 * up, 0, 0] }, am = {};
      for (const [n, s] of [['L', 1], ['R', -1]]) { const f = this.lead * s * 0.105 * mix(0.35, 1, this.k0) * (0.55 + 0.45 * up) + 0.02 * dn, a = Math.atan2(f * 0.8, LEG); air['UpperLeg_' + n] = [-a / RAD, 0, 0]; air['Foot_' + n] = [a / RAD * 0.4 + 16 * up, 0, 0]; air['LowerLeg_' + n] = [CONFIG.anim.kick * (f < 0 ? 0.3 + 0.35 * up : 0.12) * mix(0.4, 1, this.k0), 0, 0]; am['UpperLeg_' + n] = [0, -0.02 - LEG * (1 - Math.cos(a)) + (f > 0 ? 0.02 : 0), f - LEG * Math.sin(a)]; } add(air, wa, rot); add(am, wa, mv); }
    // 4. 加速・減速・曲がりの傾き(足もとを軸に全身を傾ける)
    const vf = v.speed * Math.cos(v.slip || 0), acc = (vf - this.vf) / dt; this.vf = vf; const unit = CONFIG.move.speed / CONFIG.move.accel;
    tilt.rotation.x = pull(this.pitch, gr ? clamp(acc / unit, -1.3, 1) * A.push : 0, 2.8, 0.55, dt) * RAD; tilt.rotation.z = pull(this.roll, -clamp(v.speed * v.turn / 42, -1, 1) * A.bank, 3, 0.55, dt) * RAD;
    // 5. 沈み込みと伸び。体の太さは逆に少し変える(ぷにっとした感じ)
    const q = clamp(pull(this.sq, wa * clamp(v.vy * 0.006, -0.02, 0.08), 4.6, 0.42, dt), -0.26, 0.17), sc = 1 + q + 0.012 * br * wi; tilt.scale.set(S * (1 - q * 0.5 - 0.005 * br * wi), S * sc, S * (1 - q * 0.5 - 0.005 * br * wi)); add({ Chest: [-q * 38, 0, 0], Head: [q * 26, 0, 0], UpperArm_L: [0, 0, -q * 60], UpperArm_R: [0, 0, q * 60] }, Math.max(0, -q) * 6 * (1 - wa), rot);
    // 6. 耳: 上下の勢いが変わると、遅れて揺れる
    const vb = v.vy + (this.hopY - (this.lastHop || 0)) * S / dt; this.lastHop = this.hopY; this.ear.v -= clamp(vb - this.vb, -3, 3) * 7 * A.ear; this.vb = vb; const e = clamp(pull(this.ear, (8 * this.run * wm + (v.vy > 0 ? 9 : -9) * wa) * A.ear, 3.6, 0.3, dt), -20, 30); if (this.idle > 1 && Math.random() < dt * 0.22) this.twitch.v = 420 * A.ear; const tw = pull(this.twitch, 0, 7, 0.4, dt); add({ Ear_L: [-e * 0.85, 0, -e * 0.6 - tw], Ear_R: [-e * 0.85, 0, e * 0.6] }, 1, rot);
    // 7. 首と目: 近くの星を見る。止まっているときは、ときどき見回す
    if (v.mode === 'play' && v.star) this.lookTo = clamp(v.star.a / RAD * 0.55, -32, 32); else if (this.idle > 2.5 && v.mode !== 'party') { this.glance -= dt; if (this.glance < 0) { this.glance = R(1.2, 2.8); this.lookTo = Math.random() < 0.45 ? 0 : R(-26, 26); } } else this.lookTo = clamp(v.turn * 5, -18, 18) * k01;
    if (v.mode === 'title' && this.wave > 0.2) this.lookTo = 0; this.look += (this.lookTo - this.look) * ease(6, dt); add({ Head: [0, this.look * 0.7, 0], Chest: [0, this.look * 0.22, 0] }, 1, rot); shiro.tgx = clamp(this.look / 20, -0.9, 0.9); shiro.tgy = !gr ? (v.vy > 0 ? 0.6 : -0.5) : v.mode === 'play' && v.star ? clamp((v.star.y - 1.3) / 2.5, -0.5, 0.7) : 0;
    // 8. タイトルで手をふる / 全部集めたよろこび(ばんざいで3回はねて、1回まわる)
    const wv = v.mode === 'title' && t % 7 > 1.4 && t % 7 < 3.6 ? 1 : 0; this.wave += (wv - this.wave) * ease(9, dt); if (this.wave > 0.002) { over('UpperArm_L', [0, 0, 92], this.wave); over('LowerArm_L', [0, 0, 30 + 22 * Math.sin(t * 10)], this.wave); add({ Head: [0, 0, -5], Spine: [0, 0, 2.5] }, this.wave, rot); }
    this.spin = 0; let hop = 0; if (v.mode === 'party' && gr) { if (this.party < 0) this.party = 0; const p0 = this.party, p = this.party += dt; this.joy += (1 - this.joy) * ease(10, dt); const n = 0.46, beat = p < n * 3 ? p / n : (p - n * 3) / 0.62, big = p < n * 3; hop = Math.abs(Math.sin(PI * beat)) * (big ? 0.62 : 0.1); if (big && Math.floor(p / n) !== Math.floor(p0 / n)) { this.landed(8); this.steps.push('party'); } if (p > n && p < n * 2) this.spin = smooth((p - n) / n) * TAU;
      const s = Math.sin(PI * beat), w = big ? 0 : Math.sin(PI * beat) * 9; for (const [n2, k] of [['L', 1], ['R', -1]]) { over('UpperArm_' + n2, [0, 0, k * (big ? 96 : 80) + w], this.joy); over('LowerArm_' + n2, [0, 0, k * 24 + w], this.joy); } add({ Spine: [0, 0, big ? 0 : s * 3], Head: [-4, 0, big ? 0 : s * 4] }, this.joy, rot); } else if (v.mode !== 'party') { this.party = -1; this.joy = 0; }
    tilt.position.y = hop; shiro.pose(rot, mv); shiro.face(dt); this.foot = g.foot;
  }
}
const motion = new Motion(); let hero = null;

/* ============================================================
   音(BGMも効果音もWebAudioで合成。音声ファイルは使わない)
   ============================================================ */
const Snd = (() => {
  let ac, out, bgm, muted = store.get('mute') === '1', on = false, song = null, src = null, recorded = 0;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12), SR = 44100, N = CONFIG.sound;
  function tone(f, t, d, { type = 'triangle', v = 0.2, to = 0, dst } = {}) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(dst || out); o.start(t); o.stop(t + d + 0.02); }
  const nb = {};                                 // 雑音の波形は長さごとに1回だけ作って使い回す
  function noiseBuf(d) { if (nb[d]) return nb[d]; const n = Math.floor(SR * d), b = ac.createBuffer(1, n, SR), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); return nb[d] = b; }
  function noise(t, d, v, fq, dst, type = 'bandpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf(d); f.type = type; f.frequency.value = fq; g.gain.value = v; s.connect(f).connect(g).connect(dst || out); s.start(t); }
  const bell = (n, t, d, v) => { const f = hz(n); tone(f, t, d, { type: 'sine', v }); tone(f * 2.76, t, d * 0.5, { type: 'sine', v: v * 0.32 }); tone(f * 5.4, t, d * 0.22, { type: 'sine', v: v * 0.14 }); };
  const horn = (n, t, d, v) => { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(2800, t + 0.05); f.frequency.setTargetAtTime(1500, t + 0.06, 0.12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.025); g.gain.setTargetAtTime(v * 0.7, t + 0.04, 0.1); g.gain.setTargetAtTime(0, t + d, 0.05); f.connect(g).connect(out); for (const c of [-5, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + d + 0.35); } };

  /* BGM: このゲームのために作った24小節(ハ長調)。音名と拍数(省略=1、r=休み)の譜面を、木琴・はじく弦・低音・シェイカーで鳴らす。
     準備中に1周ぶんを録っておき、そのままくり返す。遊んでいる間は合成しないので、動きが重くなっても曲は乱れない */
  const SCORE = [                                // [メロディ, 1小節ごとの和音(/ は半小節ずつ)]。A → A' → B
    ['G4:.5 C5:.5 E5:.5 G5 E5:.5 C5 D5:.5 E5:.5 D5:.5 C5 A4:.5 G4 A4:.5 C5:.5 F5:.5 A5 F5:.5 C5 E5:.5 G5:.5 E5:.5 D5:.5 C5 r A4:.5 C5:.5 E5:.5 A5 G5:.5 E5 F5:.5 E5:.5 D5 B4:.5 D5:.5 G5 E5:1.5 D5:.5 C5 r r G4:.5 A4:.5 B4:.5 D5:.5 r', 'C C F C Am Dm/G C G'],
    ['G4:.5 C5:.5 E5:.5 G5 E5:.5 C5 D5:.5 E5:.5 D5:.5 C5 A4:.5 G4 A4:.5 C5:.5 F5:.5 A5 C6:.5 A5 G5:.5 E5:.5 C5 D5:.5 E5:.5 G5 A5 G5:.5 F5:.5 E5 C5 D5:.5 E5:.5 F5:.5 D5:.5 B4 G4 C5:1.5 E5:.5 C5 r r:4', 'C C F C F/C G C C'],
    ['A5:1.5 G5:.5 F5 A5 G5:1.5 E5:.5 B4:2 F5:1.5 E5:.5 D5 F5 E5:3 r A5 C6 A5:.5 G5:.5 F5 G5 B5 G5:.5 F5:.5 E5 D5:.5 F5:.5 A5 G5:.5 F5:.5 D5 G5:2 r:.5 G4:.5 A4:.5 B4:.5', 'F Em Dm C F Em Dm G'],
  ], CHORD = { C: [48, 43, 60, 64, 67], F: [41, 48, 60, 65, 69], G: [43, 50, 59, 62, 67], Am: [45, 52, 60, 64, 69], Dm: [50, 45, 62, 65, 69], Em: [52, 47, 59, 64, 67] }, NAME = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };   // 和音: [低音, もう1つの低音, 上3つ]
  const notes = (str, b) => str.split(' ').flatMap(q => { const [n, d = 1] = q.split(':'), at = b; b += +d; return n === 'r' ? [] : [{ n: 12 * (+n[1] + 1) + NAME[n[0]], b: at, d: +d }]; });
  async function record() {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, q = 60 / N.tempo, lead = [], bars = [], PART = 2;
    for (const [tune, chords] of SCORE) { lead.push(...notes(tune, bars.length * 4)); bars.push(...chords.split(' ')); }
    const len = Math.round(bars.length * 4 * q * SR), d = new Float32Array(len); let buf, peak = 0;
    for (let s = 0; s < bars.length; s += PART) {   // 2小節ずつ録って貼り合わせる。一度に全部を録るより、ずっと早く終わる
      const from = Math.floor(s * 4 * q * SR), T0 = from / SR, c = new OC(1, Math.round((PART * 4 * q + 1) * SR), SR), live = ac;
      const mixer = c.createGain(), soft = c.createBiquadFilter(), echo = c.createDelay(1), back = c.createGain(); soft.type = 'lowpass'; soft.frequency.value = 6500; echo.delayTime.value = q * 0.75; back.gain.value = 0.16; mixer.connect(soft).connect(c.destination); echo.connect(back).connect(mixer);
      const ring = (f, t, v, tau, type = 'sine', to = 0) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.setTargetAtTime(0, t + 0.004, tau); o.connect(g).connect(mixer); if (to) g.connect(to); o.start(t); o.stop(t + tau * 6 + 0.02); };
      const mallet = (n, t, dur, v) => { const f = hz(n); ring(f, t, v, 0.13 + Math.min(1, dur * q) * 0.24, 'sine', echo); ring(f * 2, t, v * 0.13, 0.1); ring(f * 4, t, v * 0.3, 0.035); ring(f * 9.9, t, v * 0.07, 0.012); };   // 木琴: 基音と、その4倍の短い響き
      ac = c;                                    // noise() を録音先でも使うため、いったん差し替える
      try {
        for (const e of lead) if (e.b >= s * 4 && e.b < (s + PART) * 4) mallet(e.n, e.b * q - T0, e.d, 0.34);
        bars.slice(s, s + PART).forEach((name, i) => { const bar = s + i, t0 = bar * 4 * q - T0, sec = Math.floor(bar / 8), last = bar % 8 === 7;
          for (let b = 0; b < 4; b++) { const t = t0 + b * q, two = name.split('/'), h = CHORD[two[b > 1 ? two.length - 1 : 0]];
            if (b % 2 === 0) { ring(hz(h[b && two.length < 2 ? 1 : 0]), t, 0.4, 0.17, 'triangle'); tone(125, t, 0.13, { type: 'sine', to: 48, v: 0.3, dst: mixer }); } else { noise(t, 0.07, 0.17, 1900, mixer); if (b === 3 && !last) ring(hz(h[1]), t + q * 0.5, 0.24, 0.1, 'triangle'); }
            h.slice(2).forEach((n, k) => ring(hz(n), t + q * 0.5 + k * 0.009, 0.075, 0.075, 'triangle')); if (sec === 2) ring(hz(h[2 + (b * 2) % 3] + 24), t + q * 0.5, 0.045, 0.16, 'sine', echo);   // 裏拍の弦 / Bだけ、高いオルゴールを足す
            for (const [u, v] of [[0, 0.045], [0.25, 0.02], [0.5, 0.075], [0.75, 0.02]]) noise(t + u * q, 0.05, v, 7800, mixer, 'highpass'); }
          if (last) [[2, 79], [2.5, 76], [3, 72], [3.25, 74], [3.5, 67]].forEach(([b, n]) => ring(hz(n) * (sec === 1 ? 1 : 0.5), t0 + b * q, sec === 2 ? 0 : 0.2, 0.05)); });   // 区切りの小節の、木をたたく合いの手
      } finally { ac = live; }
      const done = c.startRendering(), a = (done && done.then ? await done : await new Promise(ok => c.oncomplete = e => ok(e.renderedBuffer))).getChannelData(0); buf ||= c.createBuffer(1, len, SR);
      recorded = (s + PART) / bars.length; for (let i = 0; i < a.length; i++) d[(from + i) % len] += a[i];   // 余韻は次の小節へ、曲の終わりの余韻は頭へ重ねる(つなぎ目が切れない)
    }
    for (const v of d) peak = Math.max(peak, Math.abs(v)); const w = buf.getChannelData(0); for (let i = 0; i < len; i++) w[i] = d[i] * 0.9 / peak;
    song = buf; if (on && !src) startSong(N.bgmFadeIn);   // 開始に間に合わなかったとき: 用意ができ次第フェードイン
  }
  function startSong(fade) { stopSong(); if (!ac || !song) return; const t = ac.currentTime, g = ac.createGain(), n = ac.createBufferSource(); n.buffer = song; n.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); n.connect(g).connect(bgm); n.start(t); src = { n, g }; }
  function stopSong() { if (!src) return; const { n, g } = src, t = ac.currentTime; src = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.05); n.stop(t + 0.35); }
  const UP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const S = {                                    // 効果音。星の音はBGMと同じハ長調で、集めるほど高くなる
    jump: t => { tone(300, t, 0.2, { to: 700, v: 0.17 }); tone(600, t + 0.015, 0.15, { type: 'sine', to: 1400, v: 0.05 }); },
    land: (t, k = 1) => { tone(150, t, 0.13, { type: 'sine', to: 60, v: 0.3 * k }); noise(t, 0.1, 0.32 * k, 420); },
    step: (t, on = 'grass') => { const v = N.step * R(0.8, 1.1); if (on === 'grass') { noise(t, 0.06, 0.2 * v, 1300); tone(120, t, 0.05, { type: 'sine', to: 70, v: 0.09 * v }); } else if (on === 'wood') { tone(270, t, 0.055, { type: 'sine', to: 190, v: 0.17 * v }); noise(t, 0.04, 0.1 * v, 900); } else if (on === 'stone') { tone(520, t, 0.035, { type: 'sine', to: 330, v: 0.09 * v }); noise(t, 0.04, 0.17 * v, 2400); } else { noise(t, 0.13, 0.32 * v, 1000); tone(420, t, 0.09, { type: 'sine', to: 760, v: 0.06 * v }); } },
    star: (t, u = 0) => { const b = 72 + UP[Math.round(clamp(u) * 10)]; [0, 7, 12].forEach((k, i) => bell(b + k, t + i * 0.065, 0.65, 0.14)); noise(t + 0.02, 0.18, 0.12, 8000, 0, 'highpass'); },
    splash: t => { noise(t, 0.34, 0.42, 800); noise(t + 0.03, 0.26, 0.2, 2600); tone(520, t, 0.16, { type: 'sine', to: 190, v: 0.1 }); },
    skid: t => noise(t, 0.2, 0.22, 1500), leaf: t => { noise(t, 0.22, 0.22, 4200); noise(t + 0.06, 0.16, 0.14, 2600); },
    goal: t => { const h = 0.145, a = t + 0.22; [[67, 64, 0, 0.8], [72, 67, 1, 0.8], [76, 72, 2, 0.8], [79, 76, 3, 2.1], [76, 72, 5.4, 0.7], [79, 76, 6.3, 0.7], [84, 79, 7.2, 6]].forEach(([n, m, b, d]) => { horn(n, a + b * h, d * h, 0.13); horn(m, a + b * h, d * h, 0.08); }); for (const [n, b, d] of [[48, 0, 2.6], [48, 3, 2], [43, 5.4, 1.5], [48, 7.2, 6]]) tone(hz(n), a + b * h, d * h, { v: 0.24 }); [84, 88, 91, 96, 100, 103].forEach((n, i) => bell(n, a + 7.2 * h + i * 0.07, 0.9, 0.08)); noise(a + 7.2 * h, 0.5, 0.12, 6500, 0, 'highpass'); },
  };
  return {
    record: () => record().catch(e => { console.warn('BGMなしで続けます', e); recorded = 1; }), get recorded() { return recorded; },   // 録音がどこまで進んだか(0〜1)
    unlock() { try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); bgm = ac.createGain(); bgm.gain.value = N.bgm; out.gain.value = muted ? 0 : 0.8; bgm.connect(out); out.connect(c).connect(ac.destination); } if (ac.state !== 'running' && !document.hidden) ac.resume(); } catch {} },
    play(n, a) { if (ac && ac.state === 'running' && !muted) S[n](ac.currentTime, a); },
    warm(names = Object.keys(S), a) { if (ac || !window.OfflineAudioContext) return; const c = ac = new OfflineAudioContext(1, SR * 3, SR); try { out = bgm = ac.createGain(); out.connect(ac.destination); for (const n of names) S[n](0.01, a); return c.startRendering().catch(() => {}); } catch {} finally { ac = out = bgm = undefined; } },
    music(v) { on = v; if (v) startSong(0.02); else stopSong(); }, get bgm() { return { ready: !!song, playing: !!src, sec: song ? song.duration : 0, wave: song }; }, suspend() { ac && ac.suspend(); },
    toggle() { muted = !muted; store.set('mute', muted ? '1' : '0'); if (out) out.gain.value = muted ? 0 : 0.8; return muted; }, get muted() { return muted; }, get state() { return ac ? ac.state : 'none'; }, get level() { return out ? out.gain.value : 0; }, S,
  };
})();
const muteUI = () => { $('#mute').innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/>' + (Snd.muted ? '<path d="M16 9l5 6M21 9l-5 6"/>' : '<path fill="none" d="M15.5 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>') + '</svg>'; $('#mute').setAttribute('aria-pressed', Snd.muted); $('#mute').setAttribute('aria-label', Snd.muted ? '音を出す' : '音を消す'); };
muteUI(); $('#mute').onclick = () => { wake(); Snd.toggle(); muteUI(); $('#mute').blur(); };

/* ============================================================
   進行と画面。mode: loading → title → play → goal(よろこび) → result
   ============================================================ */
const K = CONFIG.camera, eye = createCamera(stage), ALL = stage.stars.length, BEST = 'best' + ALL;   // 自己ベストは、星の数ごとに分けて残す
const dbg = { turbo: 1, bot: null, each: null };             // 検証用: 早回しの倍率 / 計算1回ごと・1コマごとに呼ぶ関数
let sim = createSim(stage), mode = 'loading', paused = false, best = +store.get(BEST) || 0, acc = 0, clock = 0, resT = 0, goalT = 0, feelT = -9, W = 1, H = 1, turn = 0;
const me = { x: sim.x, y: sim.y, z: sim.z, face: 0 }, was = { ...me };   // 描画用の位置(計算と計算の間をならす) / 1つ前の計算の位置
const tall = () => H > W, scenic = { x: 0, y: 0 };           // scenic: 画面の中でシロをずらす割合(タイトルや結果の文字とゆずり合う)
const range = () => mode === 'play' ? K.distance * (tall() ? K.portrait : 1) : mode === 'title' || mode === 'loading' ? (tall() ? 7 : 4.8) : tall() ? 6.6 : 5.6;
const layout = () => mode === 'play' ? [0, -0.05] : mode === 'title' || mode === 'loading' ? (tall() ? [0, -0.01] : [0.21, -0.05]) : mode === 'goal' ? [0, 0] : tall() ? [0, 0.2] : [0.25, 0];
const go = m => { mode = m; document.body.dataset.mode = m; eye.want = range(); };
const bestUI = () => { $('#tbest').textContent = best ? '自己ベスト ' + clockText(best) : ''; }; bestUI();
function resize() { const was = tall(); W = innerWidth; H = innerHeight; r.setPixelRatio(pr); r.setSize(W, H, false); cam.aspect = W / H; cam.fov = tall() ? K.fovPortrait : K.fov; eye.want = range(); [scenic.x, scenic.y] = layout(); if (tall() !== was) letGo(); else if (stick.id !== null) { stickHome(); stickUI(); } }   // アドレスバーの出入りくらいでは、走っている指を離さない
const screenOf = (x, y, z) => { V1.set(x, y, z).project(cam); return [(V1.x + 1) / 2 * W, (1 - V1.y) / 2 * H]; };
function pop(text, cls, a, b) { const e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = text; e.onanimationend = () => e.remove(); e.style.left = a + 'px'; e.style.top = b + 'px'; $('#pops').append(e); }
let hudG = -1, hudT = '';
function hud() { if (sim.got !== hudG) { hudG = sim.got; $('#got').textContent = sim.got; $('#left').textContent = ALL - sim.got; } const t = clockText(sim.time, 1); if (t !== hudT) $('#time').textContent = hudT = t; }

function start() {
  const again = mode !== 'title'; sim = createSim(stage); bits.length = 0; $('#pops').textContent = ''; acc = 0; feelT = -9; go('play'); sim.begin(); Object.assign(was, { x: sim.x, y: sim.y, z: sim.z, face: sim.face }); Object.assign(me, was);
  eye.rest = 9; eye.goalPitch = K.pitch * RAD; if (again) { motion.reset(); eye.snap(me, 0); [scenic.x, scenic.y] = layout(); $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], 420); }
  $('#title').hidden = $('#result').hidden = true; document.activeElement?.blur?.(); hud(); pop(`星を ${ALL}こ あつめよう！`, 'big', W / 2, H * 0.2); Snd.unlock(); Snd.music(true);
}
function finish() {
  go('result'); resT = clock; const c = q => Math.floor(q * 100 + 1e-6), t = sim.time, nb = !best || c(t) < c(best); if (nb) { best = t; store.set(BEST, t.toFixed(4)); bestUI(); }
  const m = Math.round(sim.dist / CONFIG.model.scale);       // モデルの身長0.95mに合わせて、mに直す
  $('#rtime').textContent = clockText(t); $('#rbest').textContent = nb ? '自己ベスト更新！' : '自己ベスト ' + clockText(best); $('#rbest').classList.toggle('new', nb); $('#rstar').textContent = `${sim.got} / ${ALL}`; $('#rjump').textContent = sim.jumps + ' 回'; $('#rdist').textContent = m.toLocaleString() + ' m';
  $('#post').href = 'https://x.com/intent/post?text=' + encodeURIComponent(shareText({ stars: ALL, time: t, best, jumps: sim.jumps, dist: m.toLocaleString() })); $('#result').hidden = false; if (!mobile) $('#again').focus({ preventScroll: true });   // PCではスペースやEnterでも、もう一度
}
$('#start').onclick = () => { if (mode === 'title') start(); };
$('#again').onclick = () => { if (mode === 'result' && clock - resT > 0.5) start(); };

/* --- 入力。PC: WASD / 矢印 + スペース + マウスのドラッグ。スマホ: 左下をさわった所がスティックの中心 + ジャンプボタン + 空いている所のスワイプ --- */
const KEY = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }, keys = new Set(), stick = { id: null, x: 0, y: 0, cx: 0, cy: 0 }, look = { id: null, x: 0, y: 0 }, STICK = 54;
let jumpId = null, bend = 0, held = null;                    // bend: 操作の基準に入れる「カメラが物をよけた角度」 / held: 入力している向き
const heading = () => eye.yaw + bend;
function steer(dt) {                                         // 画面の上下左右 → 世界の向き(カメラ基準)
  let x = stick.x, y = stick.y; for (const k of keys) { x += KEY[k][0]; y += KEY[k][1]; } const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  // カメラが物をよけて急に回っても、同じ向きに押しているあいだは走る向きを変えない。押し直したら、いま見えている画面が基準
  const w = Math.atan2(x, -y); if (m < 0.1) { bend = eye.side; held = null; } else if (held === null || Math.abs(wrap(w - held)) > 0.5) { bend = eye.side; held = w; } else { bend += (eye.side - bend) * ease(1.2, dt); held = wrap(held + wrap(w - held) * ease(3, dt)); }
  const a = heading(), s = Math.sin(a), c = Math.cos(a); sim.in.x = c * x + s * y; sim.in.z = c * y - s * x;
}
function stickUI() { const e = $('#stick'); e.classList.toggle('on', stick.id !== null); e.style.transform = stick.id === null ? '' : `translate(${stick.cx - stick.hx}px,${stick.cy - stick.hy}px)`; $('#knob').style.transform = `translate(${stick.x * STICK}px,${stick.y * STICK}px)`; }
function stickTo(x, y) { let dx = x - stick.cx, dy = y - stick.cy; const d = Math.hypot(dx, dy) || 1, over = d - STICK * 1.3; if (over > 0) { stick.cx += dx / d * over; stick.cy += dy / d * over; dx -= dx / d * over; dy -= dy / d * over; } const l = Math.hypot(dx, dy) || 1, m = clamp((l / STICK - 0.14) / 0.7); stick.x = dx / l * m; stick.y = dy / l * m; stickUI(); }   // 指が遠くへ行ったら、中心も付いてくる(切り返しが重くならない)
const stickHome = () => { const b = $('#stick'); stick.hx = b.offsetLeft + b.offsetWidth / 2; stick.hy = b.offsetTop + b.offsetHeight / 2; };
// 入力を全部はなす。again: まだ画面にある指が動いたら、続きから操作できるようにおぼえておく
function letGo(again = false) { keys.clear(); stick.was = again ? stick.id ?? stick.was : null; look.was = again ? look.id ?? look.was : null; stick.id = look.id = jumpId = null; stick.x = stick.y = 0; stickUI(); $('#jump').classList.remove('on'); sim.release(); }
function wake() { if (!paused && Snd.state !== 'none') Snd.unlock(); }   // 始める前は音の準備もしない(タイトルは無音)。一時停止中は、再開するまで音も止めておく
function resume() { paused = false; $('#pause').hidden = true; wake(); }
const forget = id => { if (stick.was === id) stick.was = null; if (look.was === id) look.was = null; };
addEventListener('pointerdown', e => {
  forget(e.pointerId); if (e.pointerType === 'touch') document.body.classList.add('touch'); if (paused) { resume(); return; }
  if (mode !== 'play' || e.target.closest('button,a')) return; const { pointerId: id, clientX: x, clientY: y } = e;
  if (e.pointerType !== 'mouse' && stick.id === null && x < W * 0.48 && y > H * (tall() ? 0.5 : 0.28)) { Object.assign(stick, { id, cx: x, cy: y }); stickHome(); stickTo(x, y); }
  else if (look.id === null) { Object.assign(look, { id, x, y }); try { $('#cv').setPointerCapture(id); } catch {} document.body.classList.add('drag'); }
});
addEventListener('pointermove', e => {
  if (mode === 'play' && !paused && e.buttons & 1) { if (stick.id === null && e.pointerId === stick.was) stick.id = e.pointerId; else if (look.id === null && e.pointerId === look.was) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY }); }
  if (e.pointerId === stick.id) stickTo(e.clientX, e.clientY);
  else if (e.pointerId === look.id) { const k = (e.pointerType === 'mouse' ? K.mouse : K.touch) * RAD; eye.drag(-(e.clientX - look.x) * k, (e.clientY - look.y) * k * 0.8); look.x = e.clientX; look.y = e.clientY; }
});
const lift = e => { forget(e.pointerId); if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; stickUI(); } if (e.pointerId === look.id) { look.id = null; document.body.classList.remove('drag'); } if (e.pointerId === jumpId) { jumpId = null; $('#jump').classList.remove('on'); sim.release(); } };
addEventListener('pointerup', e => { lift(e); wake(); }); addEventListener('pointercancel', lift);
$('#jump').addEventListener('pointerdown', e => { if (paused || mode !== 'play') return; e.preventDefault(); jumpId = e.pointerId; $('#jump').classList.add('on'); sim.press(); });
addEventListener('keydown', e => {
  const go2 = e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter'; if (e.ctrlKey || e.metaKey || e.altKey || (!go2 && !KEY[e.code])) return;
  if (go2 && !e.repeat && e.target.closest?.('button,a')) return; e.preventDefault(); if (e.repeat) return;   // ボタンの上では、ブラウザ標準の「押す」にまかせる
  if (paused) { resume(); if (go2) return; } if (KEY[e.code]) keys.add(e.code); else if (mode === 'title') start(); else if (mode === 'play' && e.code === 'Space') sim.press();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') sim.release(); wake(); });
for (const n of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick', 'dragstart']) addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('blur', () => letGo(true)); addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); if (mode === 'play') { paused = true; $('#pause').hidden = false; } Snd.suspend(); } else wake(); });

/* --- 起きたことに、音・光・動きを付ける --- */
const SOLID = { block: 'wood', stump: 'wood', log: 'wood', plaza: 'stone', altar: 'stone', rock: 'stone', stone: 'stone', islet: 'stone' };
const footing = () => sim.wet ? 'water' : SOLID[(stage.near(sim.x, sim.z).find(q => Math.abs(q.y1 - sim.y) < 0.06 && stage.side(q, sim.x, sim.z) < BODY.foot) || {}).kind] || 'grass';
function events() {
  for (const e of sim.ev.splice(0)) {
    if (e.type === 'jump') { motion.jumped(); Snd.play('jump'); if (sim.wet) FX.splash(sim.x, sim.z, 8, 0.8); else FX.dust(sim.x, sim.y - 0.1, sim.z, 4, 1.4); }
    else if (e.type === 'land') { motion.landed(e.v); const k = clamp(e.v / 11.5, 0.2, 1.2); if (e.v > 2) Snd.play('land', k); if (sim.wet) FX.splash(sim.x, sim.z, 10, k); else if (e.v > 5) FX.ring(sim.x, sim.y, sim.z, 9); else if (e.v > 2.5) FX.dust(sim.x, sim.y, sim.z, 3, 1.2); }
    else if (e.type === 'star') { e.q.tg = clock; feelT = clock + CONFIG.face.star; FX.star(e.q); Snd.play('star', ALL > 1 ? (sim.got - 1) / (ALL - 1) : 1); const n = ALL - sim.got, [a, b] = screenOf(e.q.x, e.q.y + 1.1, e.q.z); $('#count').animate([{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], 320); if (n) pop(`あと ${n}こ`, n <= 3 ? 'near' : '', clamp(a, 80, W - 80), clamp(b, 90, H - 60)); }
    else if (e.type === 'goal') { go('goal'); goalT = 0; letGo(); hud(); sim.aim = eye.yaw + eye.side; eye.goalPitch = 9 * RAD; Snd.music(false); Snd.play('goal'); pop('ぜんぶ あつめた！', 'big clear', W / 2, H * 0.24); }
    else if (e.type === 'skid') { Snd.play('skid'); FX.dust(sim.x, sim.y, sim.z, 6, 2.6, 0.24); }
    else if (e.type === 'splash') { Snd.play('splash'); FX.splash(sim.x, sim.z, 18, 1.1); }
    else if (e.type === 'leaf') { Snd.play('leaf'); FX.leaf(e.x, e.y, e.z); }
  }
  for (const n of motion.steps.splice(0)) {
    if (n === 'party') { Snd.play('land', 0.5); FX.ring(me.x, me.y, me.z, 7); FX.party(me.x, me.y, me.z, 26); continue; }
    if (mode !== 'play') continue; const on = footing(), s = (n === 'L' ? 1 : -1) * 0.2, x = me.x + Math.cos(me.face) * s, z = me.z - Math.sin(me.face) * s; Snd.play('step', on); if (on === 'water') FX.splash(x, z, 5, 0.55); else if (motion.run > 0.6) FX.dust(x, me.y - 0.05, z, on === 'grass' ? 2 : 1, 0.7, 0.15);
  }
}
const fast = () => clamp(Math.hypot(sim.vx, sim.vz) / CONFIG.move.speed);
function mood() { const f = CONFIG.face.run, id = mode === 'goal' || mode === 'result' ? FACE.goal : clock < feelT ? FACE.star : !sim.grounded && (sim.jumping || sim.air > 0.12) ? FACE.jump : fast() > (hero.cur === FACE.run ? f * 0.7 : f) ? FACE.run : FACE.idle; hero.set(id); }

/* --- 1コマぶん進める --- */
function advance(dt) {
  clock += dt; steer(dt); acc += dt; while (acc >= DT) { was.x = sim.x; was.y = sim.y; was.z = sim.z; was.face = sim.face; if (dbg.bot) dbg.bot(); sim.step(); acc -= DT; }
  const k = acc / DT, x0 = me.x, z0 = me.z, f0 = me.face; me.x = mix(was.x, sim.x, k); me.y = mix(was.y, sim.y, k); me.z = mix(was.z, sim.z, k); me.face = was.face + wrap(sim.face - was.face) * k;
  events(); if (!hero) { eye.update(dt, { ...me, speed: 0, grounded: true }); return; } mood();
  turn += (clamp(wrap(me.face - f0) / dt, -14, 14) - turn) * ease(18, dt); const move = Math.hypot(me.x - x0, me.z - z0), s = Math.sin(me.face), c = Math.cos(me.face);
  let star = null, near = 7; if (mode === 'play') for (const q of sim.stars) { if (q.got) continue; const d = Math.hypot(q.x - me.x, q.z - me.z), a = wrap(Math.atan2(q.x - me.x, q.z - me.z) - me.face); if (d < near && d > 0.4 && Math.abs(a) < 1.75) { near = d; star = { a, y: q.y - me.y }; } }
  const onLand = sim.grounded && Math.abs(sim.y - ground(sim.x, sim.z)) < 0.02, e = 0.25, up = onLand ? (ground(me.x + s * e, me.z + c * e) - ground(me.x - s * e, me.z - c * e)) / (2 * e) : 0, left = onLand ? (ground(me.x + c * e, me.z - s * e) - ground(me.x - c * e, me.z + s * e)) / (2 * e) : 0;
  motion.update(dt, { turn, move: move > 1 ? 0 : move, speed: Math.hypot(sim.vx, sim.vz), slip: wrap(Math.atan2(sim.vx, sim.vz) - me.face), grounded: sim.grounded, vy: sim.vy, star, up, left, mode: mode === 'goal' || mode === 'result' ? 'party' : mode === 'play' ? 'play' : 'title' }, hero);
  if (mode === 'title') eye.yaw = Math.sin(clock * 0.22) * 0.13; eye.update(dt, { x: me.x, y: me.y, z: me.z, face: me.face, speed: fast(), grounded: sim.grounded });
  const [a, b] = layout(), g = ease(4, dt); scenic.x += (a - scenic.x) * g; scenic.y += (b - scenic.y) * g; if (mode === 'goal' && (goalT += dt) > CONFIG.goal.wait) finish(); if (dbg.each) dbg.each(dt);
}

/* --- 描く --- */
const HIDE = new T.Matrix4().makeScale(0, 0, 0);
function drawStars() {
  const left = []; sim.stars.forEach((q, i) => {
    let { x, z } = q, y = q.y + Math.sin(clock * 2 + i * 1.7) * 0.07, s = 1, a = clock * 1.7 + i * 1.3;
    if (q.got) { const u = (clock - q.tg) / 0.55, k = smooth(u * 1.8); x = mix(x, me.x, k); y = mix(y, me.y + 2.85, k); z = mix(z, me.z, k); a += u * 10; s = u < 0.35 ? 1 + u * 0.6 : 1.2 * (1 - smooth((u - 0.35) / 0.65)); }   // 取った星は、頭の上でくるっと回って消える
    else { left.push(q); const p = (clock * 0.5 + i * 0.377) % 1, n = Math.floor(clock * 0.5 + i * 0.377); SP.put(x, y, z, 1.3 + 0.12 * Math.sin(clock * 3 + i), GLOW, 0.62, 7, 0, 0.7); if (p < 0.4) SP.put(x + Math.sin(n * 7 + i) * 0.45, y + 0.15 + Math.cos(n * 5 + i) * 0.35, z + Math.cos(n * 7 + i) * 0.45, 0.62 * Math.sin(p / 0.4 * PI), SPARK, 1, 5, 0, 0.9); }
    if (s > 0.001) starMesh.setMatrixAt(i, M4.compose(V1.set(x, y, z), Q1.setFromEuler(E1.set(0, a, 0)), V2.set(s, s, s))); else starMesh.setMatrixAt(i, HIDE); if (q.got) starSpot.setMatrixAt(i, HIDE); else starSpot.setMatrixAt(i, M4.makeTranslation(x, q.base + 0.04, z));
  });
  starMesh.instanceMatrix.needsUpdate = starSpot.instanceMatrix.needsUpdate = true;
  const few = mode === 'play' && left.length <= CONFIG.star.beacon; beams.forEach((m, i) => { const q = few && left[i]; m.visible = !!q; if (q) { m.position.set(q.x, q.base, q.z); m.material.uniforms.k.value = 0.85 + 0.15 * Math.sin(clock * 3 + i); } });
}
function draw(dt) {
  U.uTime.value = clock % 3600; U.uBlob.value.set(me.x, me.z, me.y, hero ? 0.95 : 0); U.uWade.value = sim.wet ? 1 : 0; rig.position.set(me.x, me.y, me.z); rig.rotation.y = me.face + motion.spin; rig.visible = !eye.hide;
  SP.begin(); drawStars(); drawBits(dt); SP.end(); flies(clock); clouds.rotation.y = clock * 0.004;
  const n = smooth((eye.len - 1) / 1.6), hy = me.y + BODY.head; cam.position.set(eye.x, eye.y, eye.z); cam.up.set(0, 1, 0); cam.lookAt(mix(me.x, eye.fx, n), mix(hy, eye.fy + BODY.head, n), mix(me.z, eye.fz, n)); cam.setViewOffset(W, H, scenic.x * W, scenic.y * H, W, H); sky.position.copy(cam.position);
  r.render(scene, cam);
}

/* --- 重いときの自動軽量化: 解像度を2段 → 草と毛を半分 → もう1段、解像度。もう下げられない解像度の段は飛ばして、すぐ次へ進む --- */
let quality = 0, qT = 0, qN = 0, fur = null;
function adapt(raw) { if (raw > 0.25) return; qT += raw; if (++qN < 90) return; const fps = qN / qT; qT = qN = 0; if (fps <= CONFIG.render.lightBelow) degrade(); }
function degrade() { if (quality > 3) return; quality++; if (quality < 3) { if (pr <= 1) return degrade(); pr = Math.max(1, pr * 0.75); resizeOnly(); } else if (quality === 3) { grass.mesh.count = grass.full >> 1; thin(true); } else { pr = Math.max(0.75, pr * 0.8); resizeOnly(); } }
const resizeOnly = () => { r.setPixelRatio(pr); r.setSize(W, H, false); };
const sameVerts = (g, index) => { const n = new T.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); for (const k in g.morphAttributes) n.morphAttributes[k] = g.morphAttributes[k]; n.morphTargetsRelative = g.morphTargetsRelative; n.setIndex(new T.BufferAttribute(index, 1)); return n; };
function prepareThin(root) { root.traverse(o => { if (o.name !== 'FurStrands' || !o.geometry) return; const a = o.geometry.index.array, b = new Uint32Array(Math.floor(a.length / 18) * 9); for (let i = 0; i < b.length / 9; i++) b.set(a.subarray(i * 18, i * 18 + 9), i * 9); fur = { mesh: o, full: o.geometry, thin: sameVerts(o.geometry, b) }; }); }   // 毛を1本おきにしたデータは準備中に作っておき、差し替えるだけにする
function thin(on) { if (fur) fur.mesh.geometry = on ? fur.thin : fur.full; }

let prev = 0;
function loop(ms) {
  const raw = Math.min(1, (ms - prev) / 1000), dt = Math.min(0.05, raw); prev = ms; if (mode === 'loading') { if (!busy) draw(0); return; }
  if (!paused && dt > 0) { for (let i = 0; i < dbg.turbo; i++) advance(dt); if (mode === 'play') hud(); if (!document.hidden) adapt(raw); }
  draw(paused ? 0 : dt * dbg.turbo);
}

/* --- 読み込み: トロッコ版と同じ。http(s)ならGLBを直接、file:// なら base64 の .js から --- */
const FILE = 'assets/' + CONFIG.model.file, stats = { bytes: 0, warmMs: 0 }; let busy = false;
/* 読み込み表示の速さを決める「残り時間」の見積もり(計算は秒、返すのはミリ秒)。広場の組み立て(build)と最初の1枚(pic)にかかった時間が、この端末の速さの目安。
   step: 0=モデルが届くのを待つ 1=読み解く 2〜8=ウォームアップの各段 9=曲の録音待ち。段の中を n 個に分けて、k 個目まで済んだことも使う。
   目安より長引いたら(slow)、残りも同じ割合で長いとみて、終わり近くで待たせないようにする。2割ほど長めに見て(早く終わったぶんは、仕上げの動きで追いつく)、後片づけの0.3秒を足す */
const load = { build: 1, pic: 0.7, net: 2.5, step: 0, k: 0, n: 1, from: 0, since: 0, got: 0, all: 0, rec: 0, recAt: 0, song: 0 };
const nextStep = (n = 1) => { load.since = LOAD.awake(); load.from ||= load.since; load.step++; load.k = 0; load.n = n; }, subStep = () => { load.since = LOAD.awake(); load.k++; };   // awake: 画面が隠れていた時間を除いた時計
function timeLeft() {
  const { build: b, pic, net, step, k, n, from, since, got, all } = load, t = LOAD.awake(), sec = s => (t - s) / 1000, e = sec(since), rec = Snd.recorded;
  if (rec > load.rec) { const q = sec(load.recAt) / (rec - load.rec); load.song = load.rec ? load.song * 0.6 + q * 0.4 : Math.min(q, load.song); load.rec = rec; load.recAt = t; }   // 曲ぜんぶの録音にかかる秒数を、これまでの進み方から見積もり直す
  const rest = [0.6 * pic + 0.72 * b, 0.6 * pic + 0.72 * b, 0.6 * pic + 0.62 * b, 0.42 * b, 0.37 * b, 0.32 * b, 0.32 * b, 0.1 * b, 0.05 * b, 0, 0], at = i => rest[step] + ((rest[step + 1] || 0) - rest[step]) * Math.min(1, i / n), z = at(k + 1);
  const calm = 0.3 + 0.2 * b, slow = step ? Math.max(1, (sec(from) + calm) / (rest[1] - z + calm)) : 1, part = (at(k) - z) * slow, song = (1 - rec) * load.song;
  const trust = all ? Math.min(1, got / all * 5) : 0;   // 届き始めは速さがまだ分からないので、2割届くまでは、先の見積もり(net)と混ぜる
  const work = step ? z * slow + Math.max(part - e, part * 0.3) : rest[0] + trust * e * (all / (got || 1) - 1) + (1 - trust) * Math.max(net - e, e / 2); return Math.max(work, song - sec(load.recAt), song * 0.5) * 1200 + 300;
}
async function loadGLB() {
  if (location.protocol !== 'file:') {
    const q = await fetch(FILE + '.glb'); if (!q.ok) throw Error(FILE + '.glb ' + q.status);
    if (!q.body) return q.arrayBuffer(); const rd = q.body.getReader(), parts = [];   // 全体の大きさは、GLBの先頭に書いてある。通信の content-length は、圧縮して届くときは元の大きさと合わない
    for (;;) { const { done, value } = await rd.read(); if (done) break; if (!parts.length && value.length > 11) load.all = new DataView(value.buffer, value.byteOffset).getUint32(8, true); parts.push(value); load.got += value.length; } return new Blob(parts).arrayBuffer();
  }
  await new Promise((ok, ng) => { const e = document.createElement('script'); e.src = FILE + '.js'; e.onload = ok; e.onerror = () => ng(Error(FILE + '.js が見つかりません')); document.head.append(e); });
  const b = atob(window.GLB_lite), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); window.GLB_lite = null; return u.buffer;
}
/* --- ウォームアップ: 遊んでいる間に初めて出るものを、タイトルの裏で本番と同じ処理に通しておく(途中で引っかからないように) --- */
async function warmup(tune) {
  const t0 = performance.now(), next = () => new Promise(requestAnimationFrame), real = sim, px4 = new Uint8Array(4), gl = r.getContext(), parts = [$('#hud'), $('#pops'), $('#pad'), $('#result')]; busy = true;
  const tick = nextStep, flush = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4);
  // 0. シロを初めて描く。まとめて描くとグラフィックス装置が長くふさがり、読み込みの帯まで止まるので、部品ごとに1コマずつ。途中の姿は見せない(端の1画素だけに描いてから、広場だけを描き直す)
  prepareThin(hero.root); const body = []; hero.root.traverse(o => { if (o.isMesh && o.visible) body.push(o); }); load.n = body.length + 2; if (r.compileAsync) await r.compileAsync(scene, cam); subStep(); subStep(); for (const o of body) o.visible = false;
  for (const o of body) { o.visible = true; r.setScissorTest(true); r.setScissor(0, 0, 1, 1); draw(0); r.setScissorTest(false); o.visible = false; draw(0); flush(); await next(); subStep(); } for (const o of body) o.visible = true; const faces = new Set(Object.values(FACE)); tick(faces.size);
  // 1. 表情ぜんぶと、走る・跳ぶ・よろこぶ動き
  for (const id of faces) { hero.set(id); motion.update(0.06, { turn: 3, move: 0.3, speed: 8, slip: 0, grounded: id !== FACE.jump, vy: 5, star: { a: 0.3, y: 1 }, up: 0.1, left: 0, mode: 'play' }, hero); motion.update(0.2, { turn: 0, move: 0, speed: 0, slip: 0, grounded: true, vy: 0, star: null, up: 0, left: 0, mode: 'party' }, hero); draw(0.02); flush(); await next(); subStep(); } tick(3);
  // 2. 光の粒・星・光の柱
  FX.star(sim.stars[0]); FX.ring(me.x, me.y, me.z, 9); FX.dust(me.x, me.y, me.z, 5, 1); FX.splash(me.x, me.z, 5); FX.leaf(me.x, me.y + 2, me.z); FX.party(me.x, me.y, me.z, 20); for (const m of beams) m.visible = true; for (let i = 0; i < 3; i++) { SP.begin(); drawBits(0.03); SP.end(); r.render(scene, cam); flush(); await next(); subStep(); } bits.length = 0; tick();
  // 3. 自動軽量化で使う「毛を減らした体」
  thin(true); draw(0); flush(); thin(false); draw(0); tick(9); await next();
  // 4. 広場を走り回る計算とカメラ(見えない所で30秒ぶん)
  { const s = createSim(stage), c = createCamera(stage); s.begin(); for (let i = 0; i < 1800; i++) { const a = i * 0.011; s.in.x = Math.sin(a); s.in.z = -Math.cos(a * 0.7); if (i % 50 === 0) s.press(); if (i % 50 === 20) s.release(); s.step(); s.step(); if (i % 3 === 0) c.update(1 / 60, { x: s.x, y: s.y, z: s.z, face: s.face, speed: 0.8, grounded: s.grounded }); if (i % 200 === 199) { c.drag(1, 0.1); await next(); subStep(); } } } tick();
  // 5. 音と、画面の文字
  await Snd.warm(); await Snd.warm(['step'], 'wood'); tick(); for (const e of parts) e.classList.add('warm'); $('#result').hidden = false; for (const c of ['', 'near', 'big', 'big clear']) pop('ぜんぶ あつめた！ あと 0123456789こ 星を', c, W / 2, H / 2); await next(); await next(); await next(); $('#pops').textContent = ''; $('#result').hidden = true; for (const e of parts) e.classList.remove('warm'); tick();
  await Promise.race([tune, new Promise(ok => setTimeout(ok, 6000))]); tick();
  sim = real; sim.ev.length = 0; motion.reset(); hero.set(FACE.idle); hero.k = 1; hero.w = {}; for (let i = 0; i < 40; i++) motion.update(1 / 60, { turn: 0, move: 0, speed: 0, slip: 0, grounded: true, vy: 0, star: null, up: 0, left: 0, mode: 'title' }, hero); motion.t = 0; motion.steps.length = 0; hudG = -1; hud(); qN = qT = 0; busy = false; draw(0); await next(); stats.warmMs = performance.now() - t0;
}
document.body.classList.toggle('touch', mobile); $('#all').textContent = ALL; go('loading'); resize(); eye.goalPitch = 7 * RAD; eye.snap(me, 0); r.setAnimationLoop(loop);
(async () => {
  try {
    const t0 = performance.now(); load.since = load.recAt = LOAD.awake(); load.build = (t0 - T0) / 1000; load.song = 1 + 0.5 * load.build; { const q = performance.getEntriesByType('resource').filter(e => e.encodedBodySize), s = Math.max(...q.map(e => e.responseEnd)) - Math.min(...q.map(e => e.responseStart)); if (q.length > 2) load.net = Math.min(60, 0.3 + s / 1000 * 4.3e6 / q.reduce((a, e) => a + e.encodedBodySize, 0)); }   // モデル(圧縮されて約4.3MB)の待ち時間を、先に届いたファイルの速さから見積もる
    LOAD.left = timeLeft; requestAnimationFrame(() => setTimeout(() => { load.pic = (performance.now() - t0) / 1000; }, 0));
    const tune = Snd.record(), buf = await loadGLB(); stats.bytes = buf.byteLength; nextStep(); await MeshoptDecoder.ready;
    const root = await new Promise((ok, ng) => new T.GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(buf, '', g => ok(g.scene), ng)); nextStep(); LOAD.word('じゅんび中…'); tilt.add(root); hero = new Shiro(root); await warmup(tune); await LOAD.finish();
    go('title'); LOAD.say('スタート'); $('#start').disabled = false; $('#start').classList.add('ready');
  } catch (e) { console.error(e); busy = false; go('loading'); LOAD.say('シロを読み込めませんでした'); $('#how').textContent = String(e.message || e); }
})();
window.SHIRO_ACTION = { CONFIG, STAGE, BODY, FACE, stage, eye, motion, Snd, stats, dbg, r, scene, cam, U, bits, FX, me, scenic, rig, tilt, starMesh, degrade, start, advance, draw, screenOf, ground, wrap, heading, loop, get sim() { return sim; }, get mode() { return mode; }, get paused() { return paused; }, get hero() { return hero; }, get quality() { return quality; }, get clock() { return clock; }, get info() { return r.info; } };
})();
