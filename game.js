'use strict';
/* ============================================================
   調整パラメータ — 試遊で触るのはこの CONFIG だけです
   長さ=ユニット(シロの身長が約1.9)、時間=秒、角度=度、割合=0〜1。変更後はページを再読み込み。
   ジャンプや速さを下げると、届かない星が出ることがあります。変えたあとは node tests/v2_check.js で、全部取れるか確かめてください。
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
    second: 0.9,                // 2段目のジャンプの高さ(1段目に対する割合)
  },
  drop: { speed: 24, wait: 0.1 }, // 急降下: 落ちる速さ / 落ち始める前に、空中で止まる秒数
  tramp: { height: 7 },         // トランポリンで跳ね上がる高さ(急降下で乗ると、もっと高い)
  snow: { slip: 1 },            // 雪の上のすべりやすさ。0ですべらない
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
    reach: 1.05,                // どれくらい近づけば取れるか
    beacon: 3,                  // エリアの残りがこの数以下になったら、光の柱で場所を教える(0で出さない)
    dust: 100,                  // 星屑を何個集めると、星1個にかわるか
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
   エリアのデータ。x=東(+)/西(-)、z=南(+)/北(-)、中心が0。どのエリアも、南側から北を向いて始まる。
   見た目・当たり判定・カメラの避け方・検証は、全部ここから作る
     fence 外周の半径 / roll ゆるい起伏の大きさ / land 地形 [丘hill か 台地mesa, x, z, 半径, 高さ, 台地のふちの幅] / pond 池(ice: こおった池) / sea 海(zより北)
     tops  乗れる物。[見た目, x, z, 半径(箱は幅、または[幅,奥行き]), 高さ, 向き, { abs:高さを海面の基準で書く, air:宙に浮く(数字は厚み), move:[x,y,zの動く長さ, 1往復の秒数], spin:1秒に回る角度(ラジアン) }]
     nooks 三方を壁で囲った物陰 [x, z, 口の向き, 壁の高さ] / warps ワープ台 [x, z, 行き先]
     stars 星。type: normal ふつう / top 頂上 / time タイムアタック / red 赤い小星8個で出る / hide 隠し / dust 星屑100個でもらえる。on=足場、at=地面、up=地面からの高さ、via=そこまでの足場の順、over=囲いの中
     reds  赤い小星8個 / dust 星屑の並べ方 line=直線 ring=輪 col=たて on=足場の上
   ============================================================ */
const AREAS = ['hills', 'snow', 'beach'];
const STAGES = {
  hub: {
    name: 'ハブ広場', short: '広場', theme: 'day', look: 'grass', roll: 0.14,
    fence: 23,                                               // 外周の柵の半径
    spawn: { x: 0, z: 15 },
    hill: { x: -10.5, z: -11.5, r: 9, h: 2.6 }, land: [['hill', -10.5, -11.5, 9, 2.6]],
    pond: { x: 10, z: -11, r: 5, depth: 0.55, level: -0.16 },
    tops: {
      C1: ['plaza', 0, -1, 4.4, 0.28], C2: ['altar', 0, -1, 2.1, 1.5],
      W1: ['block', -11.2, 6.2, 3.4, 1.4, 0.12], W2: ['block', -15, 5, 3.4, 2.8, 0.2], W3: ['block', -16, 1.1, 3.4, 4.2, 0.08], W4: ['block', -15.2, -4.2, 3.4, 2.8, -0.1],
      E1: ['rock', 13.2, 4.4, 1.75, 1.4], E2: ['rock', 16.6, 2.6, 1.6, 2.7], E3: ['rock', 17.4, -1.3, 1.7, 4],
      T1: ['stump', 7.6, 11.6, 0.95, 1], T2: ['stump', 10.6, 13.4, 0.95, 1.9], T3: ['stump', 13.9, 12.2, 1, 2.8], T4: ['stump', 16.4, 9.2, 0.95, 1.9],
      P1: ['stone', 7.1, -8.2, 0.8, 0.3], P2: ['stone', 13.5, -8.9, 0.8, 0.3], P3: ['islet', 10, -11, 1.5, 0.85],
      L1: ['log', 7.4, 3.4, 4.2, 0.85, 0.5], TR: ['tramp', -3.6, -12.6, 1.5, 0.3],
    },
    trees: [[-14.8, -14.2, 1.1, 'pink'], [-3.4, -18.8, 1, 'green'], [3.8, -18.4, 0.92, 'lime'], [12.6, -17, 1, 'green'], [5.4, 19.4, 0.95, 'lime'], [-18.4, 9.9, 1, 'green']],
    pen: { x: -9.2, z: 14.6, w: 5, rot: 0.3, h: 1.05 },       // 跳び越えて入る囲い
    bushes: [[26.2, 0.35], [25.8, 0.95], [27, 1.5], [26, 2.35], [26.6, 3], [25.9, 3.7], [27, 4.35], [26.2, 5.05], [26.6, 5.8]],   // 柵の外の茂み [中心からの距離, 方角]
    paths: [[[0, 21], [0.7, 12.5], [0, 3.6]], [[-0.6, 8], [-5, 8], [-9.2, 6.8]], [[4.2, -0.6], [8.8, 1], [11.6, 4]], [[1.6, 10.4], [6.4, 11.4]], [[2.9, -4.2], [6.6, -7.6]], [[-3.2, -4], [-6.4, -7.6], [-10.2, -11]]],
    warps: [[-5.2, 8.2, 'hills'], [0, 6.1, 'snow'], [5.2, 8.2, 'beach']], stars: [], reds: [], dust: [],
  },

  /* --- エリアA: 緑の丘と木々 --- */
  hills: {
    name: 'あおぞら丘陵', short: '丘陵', theme: 'day', look: 'grass', roll: 0.2, fence: 34, spawn: { x: 0, z: 27 }, sign: [3.4, 23.6],
    land: [['hill', -9, -13, 18, 6.6], ['hill', 19, -5, 11, 3.2], ['mesa', -21, 13, 8, 2.6, 4.5]],
    pond: { x: 13, z: 15, r: 5.5, depth: 0.55, level: -0.16 },
    tops: {
      S1: ['block', -4.6, -11.4, 3, 1.5, 0.2], S2: ['block', -6.6, -15.6, 3, 2.9, -0.1], S3: ['block', -10.8, -13.8, 3, 4.6, 0.1],
      P1: ['stone', 9.2, 17.6, 0.85, 0.3], P2: ['stone', 16.8, 12.4, 0.85, 0.3], P3: ['islet', 13, 15, 1.6, 0.85],
      TR: ['tramp', 19, -5, 1.5, 0.3], K1: ['cloud', 24.6, -8.6, 2.2, 9, 0, { abs: 1, air: 0.9 }],
      M1: ['lift', 3, -27.4, 2.6, 0.35, 0, { air: 0.5, move: [0, 6, 0, 8] }], B1: ['block', 7.4, -29, 3, 6.4, 0.1],
      T1: ['stump', -22, -3, 1, 1.1], T2: ['stump', -25.2, -5.2, 1, 2.1], T3: ['stump', -27.6, -2.2, 1.05, 3.2],
      W1: ['block', -6, 6, 3, 1.5, 0.12], W2: ['block', -10.4, 7.6, 3, 3, 0.2], L1: ['log', 8, 1, 4.2, 0.85, 0.5],
      SW: ['switch', 5, 9, 0.95, 0.18], RP: ['altar', 6.2, 22.4, 1.6, 1],
    },
    trees: [[-27, -14, 1.1, 'pink'], [-4, -28.4, 1, 'green'], [12, -12, 0.9, 'lime'], [25, -20, 1, 'green'], [21, 23, 1, 'lime'], [-9.5, 28.5, 1, 'green'], [-12, 18.5, 0.9, 'pink'], [-31, 4.5, 0.9, 'green'], [29.6, 13.4, 1, 'pink']],
    pen: { x: 23.5, z: 7.5, w: 5, rot: -0.25, h: 1.5 }, nooks: [[16, -24, Math.PI, 3.4]],
    paths: [[[0, 30], [0.4, 18], [1.4, 9], [-1.8, -1], [-3.4, -6]], [[1.4, 9], [-4, 7.4]], [[1, 5], [8, -3], [16, -4.6]], [[0.4, 18], [-8, 16.5], [-17, 13.4]], [[2, 24], [5, 22.6]], [[8, -3], [5, -16], [3, -24]]],
    warps: [[-5, 25.4, 'hub']],
    stars: [
      { type: 'normal', at: [-17, -26] }, { type: 'normal', on: 'P3', via: ['P1'] }, { type: 'normal', on: 'K1', via: ['TR'] }, { type: 'normal', on: 'B1', via: ['M1'] }, { type: 'normal', on: 'T3', via: ['T1', 'T2'] },
      { type: 'normal', at: [-21, 13], up: 6 }, { type: 'normal', at: [23.5, 7.5], over: true }, { type: 'top', on: 'S3', via: ['S1', 'S2'] }, { type: 'time', on: 'W2', via: ['W1'], sec: 10 }, { type: 'red', on: 'RP' }, { type: 'hide', at: [16, -24.4] }, { type: 'dust' },
    ],
    reds: [{ at: [0, 12] }, { at: [-16, 23] }, { at: [28.6, 1] }, { on: 'L1' }, { on: 'T1' }, { on: 'S1' }, { at: [9, -15] }, { at: [13, 27] }],
    dust: [['line', 0, 23, 0.4, 14.4, 8], ['ring', 13, 15, 7.2, 20], ['line', 1, 7, -3.4, -5, 10], ['ring', -9, -13, 9.5, 24], ['ring', -21, 13, 3, 10], ['line', 7.4, -3, 16, -4.8, 8], ['col', 19, -5, 5.4, 9.6, 6], ['on', 'K1', 5], ['line', 1, -19, 3, -24, 6], ['line', -12, -0.6, -19, -1.6, 7], ['line', 18.6, 2.4, 27, -1.4, 7], ['line', -10, 21, -3, 20, 6]],
  },

  /* --- エリアB: 高い山と雪原。足もとが少しすべる --- */
  snow: {
    name: 'ゆきの山', short: '雪山', theme: 'snow', look: 'snow', roll: 0.16, slip: true, fence: 34, spawn: { x: 0, z: 27 }, sign: [3.4, 23.6],
    land: [['hill', 1, -10, 23, 11], ['hill', -22, 9, 9, 3.4], ['mesa', 22, 9, 8, 2.4, 4]],
    pond: { x: 8.6, z: 17, r: 6.4, depth: 0.12, level: 0, ice: true },
    tops: {
      S1: ['rock', 4.8, -8.4, 1.7, 1.4], S2: ['rock', 3.2, -12.9, 1.7, 2.9], S3: ['rock', -0.8, -10.4, 1.9, 4.4],
      IG: ['igloo', -12, 21.6, 2.4, 2.2], I1: ['ice', -21, -12, 2.6, 2], I2: ['ice', -25.4, -13.8, 2.4, 3.8, 0.1, { air: 0.8 }],
      M1: ['ice', -26, -18.6, 2.7, 4.2, 0, { air: 0.7, move: [11, 0, -8.6, 10] }], I4: ['ice', -10.4, -29.4, 2.7, 5.2, 0.1, { air: 0.8 }],
      TR: ['tramp', 24, -12.4, 1.5, 0.3], I5: ['ice', 28.4, -7.6, 3, 6.3, 0.1],
      W1: ['ice', -11, -1, 2.8, 2.2, 0.3], SW: ['switch', -4, 13.6, 0.95, 0.18], RP: ['altar', -6.4, 18.6, 1.6, 1],
    },
    trees: [[-30.6, -7, 1, 'pine'], [-25, -7.4, 1.1, 'pine'], [-31.4, 1.4, 1.1, 'pine'], [-25, 0.4, 0.9, 'pine'], [11, 27.4, 1, 'pine'], [18.6, 19.6, 1.15, 'pine'], [-17, 27, 1.1, 'pine'], [30.4, 1.6, 1, 'pine'], [12.6, 4.4, 1, 'pine'], [-11, 9.6, 1, 'pine'], [10, -30, 1, 'pine'], [-4, -30.6, 1.1, 'pine'], [17, -13, 0.9, 'pine'], [-29, 15, 0.9, 'pine']],
    snowmen: [[-2.6, 21, 0.4], [16.4, 9.4, -0.6], [-16.6, 17.4, 0.9]], nooks: [[20.4, -20.4, 1.5708, 3.4]],
    paths: [[[0, 30], [0, 18], [-1, 8], [1, 0]], [[-1, 8], [-9, 13], [-19, 10]]],
    warps: [[-5, 25.4, 'hub']],
    stars: [
      { type: 'normal', on: 'IG' }, { type: 'normal', on: 'I4', via: ['I1', 'I2', 'M1'] }, { type: 'normal', on: 'I5', via: ['TR'] }, { type: 'normal', at: [22, 9], up: 6 }, { type: 'normal', at: [8.6, 17] }, { type: 'normal', at: [3.4, -32] }, { type: 'normal', at: [-28, -3.2] },
      { type: 'top', on: 'S3', via: ['S1', 'S2'] }, { type: 'time', on: 'W1', sec: 9 }, { type: 'red', on: 'RP' }, { type: 'hide', at: [20.4, -20.4] }, { type: 'dust' },
    ],
    reds: [{ at: [0, 11] }, { at: [-20, 21] }, { at: [13.6, 23.4] }, { at: [28, 15] }, { at: [27, -18] }, { on: 'I1' }, { on: 'S1' }, { at: [-19, -21] }],
    dust: [['line', 0, 23, 0, 15, 8], ['ring', 8.6, 17, 4.4, 16], ['line', 0, 8, 1, -3, 11], ['ring', 1, -10, 10, 26], ['ring', 22, 9, 3, 10], ['line', -8, 13.4, -17, 10.4, 8], ['ring', -22, 9, 2, 6], ['col', 24, -12.4, 2.6, 6.8, 6], ['line', 12, -1, 21, -9.6, 9], ['line', -13, -18.4, -18, -14, 5], ['line', 7.6, -27, 0, -28.4, 7], ['line', 18, 26, 25, 20, 7]],
  },

  /* --- エリアC: 夕日の海辺。北側は、歩いて入れる浅い海 --- */
  beach: {
    name: 'ゆうひの海辺', short: '海辺', theme: 'sunset', look: 'sand', roll: 0.05, fence: 34, spawn: { x: 0, z: 27 }, sign: [3.2, 24.2],
    sea: { z: 1, slope: 7, depth: 0.8, level: -0.16 },
    land: [['hill', -20, 16, 10, 3], ['hill', 21, 19, 9, 2.2], ['mesa', 18, -9, 8, 2.6, 3.5], ['mesa', -22, -15, 7, 2.2, 3.5]],
    tops: {
      LH: ['tower', 18, -9, 1.9, 12.3, 0, { abs: 1 }],
      ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(k => ['H' + (k + 1), ['plank', +(18 + 3.25 * Math.sin(k * Math.PI / 3)).toFixed(3), +(-9 + 3.25 * Math.cos(k * Math.PI / 3)).toFixed(3), 1.75, 3.3 + 1.5 * k, k * Math.PI / 3, { abs: 1, air: 0.32 }]])),
      Q0: ['pier', -3, 3.4, [3, 1.8], 0.36, 0, { abs: 1 }], Q1: ['pier', -3, -7.6, [3, 20.4], 0.66, 0, { abs: 1 }], Q2: ['pier', -3, -19.3, [9, 3], 0.66, 0, { abs: 1 }],
      M1: ['plank', 4.4, -20, 2.7, 0.9, 0, { abs: 1, air: 0.4, move: [8.4, 0, -4.6, 9] }], R1: ['rock', 17.4, -27, 2, 5.3],
      CR: ['block', 5.5, 14.4, 1.9, 1.5, 0.1], HT: ['hut', 10, 13.8, [4.4, 3.8], 3.6, -0.1],
      TR: ['tramp', -13.6, 6.4, 1.5, 0.3], K1: ['plank', -18.6, 2.4, 3, 6.4, 0.2, { air: 0.4 }],
      A1: ['castle', 21.6, 6, 1.5, 1.3], A2: ['castle', 25.4, 8, 1.4, 2.5], A3: ['castle', 26.4, 4.2, 1.4, 3.8],
      F1: ['plank', 4, -5, 2.4, 0.5, 0.1, { abs: 1, air: 0.4 }], F2: ['plank', 7.7, -7.8, 2.4, 1.3, -0.2, { abs: 1, air: 0.4 }], F3: ['plank', 5, -11.8, 2.4, 2.3, 0.2, { abs: 1, air: 0.4, spin: 0.5 }],
      SW: ['switch', 3.4, 9, 0.95, 0.18], RP: ['altar', 6.4, 21, 1.6, 1],
    },
    trees: [[-24.6, -17.4, 1, 'palm'], [-19.6, -12.6, 0.9, 'palm'], [-12, 14, 1, 'palm'], [-27.5, 9.6, 1.1, 'palm'], [15.6, 8.6, 0.95, 'palm'], [14.6, 28, 1, 'palm'], [-9.4, 28, 1, 'palm'], [28.6, 14.6, 1.05, 'palm'], [-30, 14.4, 0.9, 'palm'], [-13, 25, 0.9, 'palm']],
    umbrellas: [[-6.4, 11, '#e8736b'], [15, 3.6, '#6db3d6'], [-22.6, 6.4, '#f2bf52']], nooks: [[-28.4, 3, Math.PI, 3.4]],
    paths: [],
    warps: [[-5, 25.4, 'hub']],
    stars: [
      { type: 'normal', at: [-6.6, -19.3], via: ['Q0', 'Q1', 'Q2'] }, { type: 'normal', on: 'R1', via: ['Q0', 'Q1', 'Q2', 'M1'] }, { type: 'normal', at: [-22, -15] }, { type: 'normal', on: 'HT', via: ['CR'] }, { type: 'normal', on: 'K1', via: ['TR'] }, { type: 'normal', at: [-20, 16], up: 6 }, { type: 'normal', on: 'A3', via: ['A1', 'A2'] },
      { type: 'top', on: 'LH', via: ['H1', 'H2', 'H3', 'H4', 'H5', 'H6'] }, { type: 'time', on: 'F3', via: ['F1', 'F2'], sec: 12 }, { type: 'red', on: 'RP' }, { type: 'hide', at: [-28.4, 3] }, { type: 'dust' },
    ],
    reds: [{ at: [0, 11.6] }, { at: [-15, 21] }, { at: [18, 26] }, { at: [30, 9] }, { on: 'CR' }, { at: [-3, -11], via: ['Q0', 'Q1'] }, { at: [-12.4, -8] }, { at: [10, -16] }],
    dust: [['line', 0, 23, 0, 14, 8], ['line', -3, 1.4, -3, -17, 16], ['ring', -20, 16, 4, 12], ['ring', 18, -9, 5.9, 18], ['col', -13.6, 6.4, 2.6, 7, 6], ['on', 'K1', 5], ['ring', -22, -15, 3.6, 10], ['line', -24, 1.6, -10, 1.6, 13], ['ring', 21, 19, 3, 9], ['line', 6, 4.4, 13, 5, 7], ['line', -3, 20, -10, 22.6, 7], ['line', 12, 23, 19, 24, 6], ['line', -8, 8.6, -3, 9.4, 5]],
  },
};
const STAGE = STAGES.hub;

/* ============================================================
   計算の部分(描画に依存しない。tests/ からも同じものを使う)
   ============================================================ */
const DT = 1 / 120, PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
// CONFIG に 0 や小さすぎる数を入れても、計算が壊れたり終わらなくなったりしないように、下限だけ守る(ここに無い項目は 0 でもよい)
const FLOOR = { move: { speed: 1, water: 0.2 }, jump: { height: 0.3, rise: 0.1, fall: 0.1, tap: 1, second: 0 }, drop: { speed: 4, wait: 0 }, tramp: { height: 0.5 }, snow: { slip: 0 }, camera: { distance: 3, portrait: 0.5, fov: 20, fovPortrait: 20 }, star: { reach: 0.4, dust: 1 }, anim: { stride: 0.6 }, sound: { tempo: 40 }, model: { scale: 0.5 }, render: { maxPixelRatio: 0.5, maxPixelRatioMobile: 0.5 } };
const guard = () => { for (const a in FLOOR) for (const k in FLOOR[a]) CONFIG[a][k] = Math.max(FLOOR[a][k], +CONFIG[a][k] || 0); };
guard();
const BODY = { r: 0.55, foot: 0.32, h: 1.9, head: 1.35, step: 0.32 };   // シロの太さ / 足場に乗れる幅 / 背 / 頭の中心の高さ / 跳ばずに上がれる段差
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = u => (u = clamp(u), u * u * (3 - 2 * u));
const wrap = a => a - TAU * Math.round(a / TAU), ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// 地面の高さ。いま使っているエリア(NOW)のデータから、ゆるい起伏・海・丘・台地・池のくぼみ・柵のずっと外の山を足し合わせる
let NOW = STAGES.hub;
const seaAt = (D, x, z) => smooth((D.sea.z + 1.5 * Math.sin(x * 0.16 + 1) - z) / D.sea.slope);   // 0=陸 1=海
function ground(x, z) {
  const D = NOW, p = D.pond, F = D.fence, r = Math.hypot(x, z), dp = p ? Math.hypot(x - p.x, z - p.z) : 99;
  let y = D.roll * (Math.sin(x * 0.31 + 1.3) * Math.cos(z * 0.27 - 0.4) + 0.6 * Math.sin(x * 0.17 - z * 0.21)) * smooth((r - 5) / 4) * (p ? smooth((dp - p.r) / 3) : 1) * smooth((F + 1.5 - r) / 4), far = 1;
  if (D.sea) { const s = seaAt(D, x, z); y = y * (1 - s) - D.sea.depth * s - 3 * s * smooth((r - F - 1) / 16); far = smooth((z - 2) / 26); }
  for (const [k, hx, hz, hr, h, e] of D.land) { const d = Math.hypot(x - hx, z - hz); if (d >= hr) continue; if (k === 'hill') { const t = 1 - (d / hr) ** 2; y += h * t * t; } else y += h * smooth((hr - d) / e); }
  if (dp < (p ? p.r : 0)) y -= p.depth * smooth((p.r - dp) / 1.6);
  if (r > F + 8 && far) { const a = Math.atan2(x, z); y += far * smooth((r - F - 8) / 60) * (D.look === 'snow' ? 1.9 : 1) * (9 + 3.2 * Math.sin(a * 3 + 0.7) + 2.2 * Math.sin(a * 7 + 2) + 1.2 * Math.sin(a * 13)); }
  return y;
}

// ジャンプの計算。CONFIG の「高さ・上がる秒数・下りる秒数」から、初速と重力を逆算する
function jumpSpec() { const j = CONFIG.jump; return { v0: 2 * j.height / j.rise, up: 2 * j.height / j.rise ** 2, down: 2 * j.height / j.fall ** 2 }; }
// 高さの差 dh の足場へ、すき間 gap を越えて、1段のジャンプだけで届くか(余裕を2〜3割見る)
function canHop(dh, gap) {
  const j = CONFIG.jump, top = j.height + BODY.step * 0.5 - 0.15; if (dh > top) return false;
  return gap <= CONFIG.move.speed * 0.72 * (j.rise + Math.sqrt(2 * Math.max(0, j.height - dh) / jumpSpec().down));
}

/* --- 進みぐあい。エリアごとに「取った星・赤い小星・星屑」の番号をおぼえる。json() を保存し、newProg(読んだ物) で続きから --- */
function newProg(d) {
  const p = { area: {}, time: 0, jumps: 0, dist: 0, done: false }, nums = (a, n) => new Set((Array.isArray(a) ? a : []).filter(i => Number.isInteger(i) && i >= 0 && i < n)), plus = v => Number.isFinite(v) && v > 0 ? v : 0; d = d && typeof d === 'object' ? d : {};
  for (const id of AREAS) { const q = (d.area || {})[id] || {}; p.area[id] = { star: nums(q.star, STAGES[id].stars.length), red: nums(q.red, 8), dust: nums(q.dust, 200) }; }
  p.time = plus(d.time); p.jumps = plus(d.jumps); p.dist = plus(d.dist); p.done = !!d.done;
  p.need = Object.fromEntries(AREAS.map(id => [id, STAGES[id].stars.length])); p.total = () => AREAS.reduce((a, id) => a + p.area[id].star.size, 0); p.json = () => ({ v: 2, area: Object.fromEntries(AREAS.map(id => [id, { star: [...p.area[id].star], red: [...p.area[id].red], dust: [...p.area[id].dust] }])), time: +p.time.toFixed(2), jumps: p.jumps, dist: +p.dist.toFixed(1), done: p.done }); return p;
}
const ALL = AREAS.reduce((a, id) => a + STAGES[id].stars.length, 0);   // 星の合計(36)

const CYL = new Set(['plaza', 'altar', 'rock', 'stump', 'stone', 'islet', 'tramp', 'cloud', 'igloo', 'tower', 'castle', 'switch']);
function createStage(id = 'hub') {
  guard(); const D = NOW = STAGES[id], solids = [], byId = {}, crowns = [], cams = [], movers = [];
  const reg = (q, view = true) => { q.step = q.kind === 'tramp' ? 0.75 : BODY.step;   /* トランポリンだけは、坂の途中でも歩いて乗れる */ q.c = Math.cos(q.rot || 0); q.s = Math.sin(q.rot || 0); q.R = q.k === 'cyl' ? q.r : Math.hypot(q.hw, q.hd); solids.push(q); if (view) cams.push(q); if (q.id) byId[q.id] = q; return q; };
  for (const id in D.tops) {
    const [kind, x, z, size, h, rot = 0, o = {}] = D.tops[id], inPond = kind === 'stone' || kind === 'islet', base = o.abs || inPond || kind === 'plaza' || id === 'C2' ? 0 : ground(x, z), y1 = base + h, [w, d] = Array.isArray(size) ? size : [size, kind === 'log' ? h : size];
    const q = { id, kind, x, z, rot, h: o.abs && !o.air ? y1 - ground(x, z) : h, air: o.air || 0, y0: o.air ? y1 - o.air : o.abs ? -3 : base - 1, y1, move: o.move || null, spin: o.spin || 0, dx: 0, dy: 0, dz: 0, da: 0 };
    if (CYL.has(kind)) Object.assign(q, { k: 'cyl', r: size }); else Object.assign(q, { k: 'box', hw: w / 2, hd: d / 2 });
    reg(q, kind !== 'switch'); if (q.move || q.spin) { Object.assign(q, { bx: x, bz: z, by: y1, brot: rot }); movers.push(q); }
  }
  const penH = D.pen ? Math.min(D.pen.h, CONFIG.jump.height * 0.6) : 0;  // 囲いの柵。ジャンプを低くした設定では柵も低くして、中から出られなくならないようにする
  if (D.pen) { const p = D.pen, half = p.w / 2; for (const [lx, lz, hw, hd] of [[0, -half, half, 0.12], [0, half, half, 0.12], [-half, 0, 0.12, half], [half, 0, 0.12, half]]) {
    const c = Math.cos(p.rot), s = Math.sin(p.rot), x = p.x + lx * c + lz * s, z = p.z - lx * s + lz * c, base = ground(p.x, p.z); reg({ kind: 'pen', k: 'box', x, z, hw, hd, rot: p.rot, h: penH, y0: base - 1, y1: base + penH, open: true }); } }
  for (const [nx, nz, a, h] of D.nooks || []) {              // 物陰: 口の向き a(0=南)だけ開いた、三方の壁
    const H = 2.5, T = 0.55, c = Math.cos(a), s = Math.sin(a); for (const [lx, lz, hw, hd] of [[0, -H, H + T, T], [-H, 0, T, H], [H, 0, T, H]]) { const x = nx + lx * c + lz * s, z = nz - lx * s + lz * c, base = ground(x, z); reg({ kind: 'wall', k: 'box', x, z, hw, hd, rot: a, h, y0: base - 1, y1: base + h }); }
  }
  for (const [x, z, s, look] of D.trees) {                  // 木: 幹は柱、葉は球の集まり。葉にもぐれないよう、葉にも当たりを付ける
    const y = ground(x, z), rnd = rng(Math.round(x * 97 + z * 31 + 5000)), tree = { x, y, z, s, look, puffs: [] }, pine = look === 'pine', palm = look === 'palm';
    reg({ kind: 'tree', k: 'cyl', x, z, r: (palm ? 0.34 : 0.42) * s, h: 5 * s, y0: y - 1, y1: y + (palm ? 6 : 5.4) * s, thin: true, tree }); if (pine) reg({ kind: 'skirt', k: 'cyl', x, z, r: 1.7 * s, h: 2 * s, y0: y - 1, y1: y + 2 * s, thin: true });   // 雪の木は、下の枝にももぐれない
    for (const [px, py, pz, pr] of palm ? [] : pine ? [[0, 3.5, 0, 1.7], [0, 5.3, 0, 1.3]] : [[0, 7.2, 0, 2.15], [1.45, 6.3, 0.5, 1.45], [-1.35, 6.4, 0.75, 1.5], [0.1, 6.2, -1.5, 1.45], [0.35, 6.25, 1.55, 1.35], [-0.5, 8.5, -0.2, 1.4]]) {
      const a = rnd() * 0.5, c = { k: 'ball', kind: 'crown', x: x + (px * Math.cos(a) - pz * Math.sin(a)) * s, y: y + py * s, z: z + (px * Math.sin(a) + pz * Math.cos(a)) * s, r: pr * s }; crowns.push(c); cams.push(c); tree.puffs.push(c);
    }
  }
  for (const [x, z] of D.snowmen || []) { const y = ground(x, z); reg({ kind: 'snowman', k: 'cyl', x, z, r: 0.7, h: 2, y0: y - 1, y1: y + 2, thin: true }); }
  for (const [x, z] of D.umbrellas || []) { const y = ground(x, z); reg({ kind: 'umbrella', k: 'cyl', x, z, r: 0.12, h: 2.6, y0: y - 1, y1: y + 2.6, thin: true }); }
  // カメラだけが気にする物(当たりはない): 向こう側から見てよいが、その中では止まらない。y0〜y1 の間に浮いた円柱か箱
  const veil = (x, z, r, y0, y1, hw, hd) => cams.push({ k: hw ? 'box' : 'cyl', kind: 'veil', x, z, r, hw, hd, R: hw ? Math.hypot(hw, hd) : r, c: 1, s: 0, y0, y1, air: 1, open: true });
  const warps = D.warps.map(([x, z, to]) => { const y = ground(x, z); for (const s of [-1, 1]) reg({ kind: 'post', k: 'cyl', x: x + s * 1.35, z, r: 0.2, h: 3, y0: y - 1, y1: y + 3, thin: true }); veil(x, z, 0, y + 2.5, y + 4.8, 2.1, 0.4); return { x, z, y, to }; });
  for (const [x, z, s, look] of D.trees) { const y = ground(x, z), a = z * 1.7; if (look === 'pine') veil(x, z, 1.85 * s, y + 0.9 * s, y + 3.4 * s); if (look === 'palm') veil(x + Math.sin(a) * 0.5 * s, z + Math.cos(a) * 0.5 * s, 3.2 * s, y + 4.4 * s, y + 6.7 * s); }
  for (const [x, z] of D.umbrellas || []) veil(x, z, 1.9, ground(x, z) + 1.7, ground(x, z) + 3);
  if (D.sign) { const [x, z] = D.sign, y = ground(x, z); reg({ kind: 'sign', k: 'box', x, z, hw: 1.5, hd: 0.12, rot: 0, h: 1.9, y0: y - 1, y1: y + 1.9, open: true }); }
  for (const [r, a] of D.bushes || []) { const x = Math.sin(a) * r, z = Math.cos(a) * r; cams.push({ k: 'ball', kind: 'bush', x, y: ground(x, z) + 0.35, z, r: 1.05 }); }
  cams.push({ k: 'ring', kind: 'fence', r: D.fence, open: true });

  // 近くの物だけを調べるためのマス目(1マス4ユニット)。動く足場は、動く範囲のマス全部に入れておく
  const CELL = 4, cells = new Map(), key = (x, z) => Math.floor(x / CELL) * 1000 + Math.floor(z / CELL), none = [];
  for (const q of solids) { const m = q.R + BODY.r + 0.4, [ex, , ez] = q.move || [0, 0, 0], x0 = Math.min(q.x, q.x + ex), x1 = Math.max(q.x, q.x + ex), z0 = Math.min(q.z, q.z + ez), z1 = Math.max(q.z, q.z + ez); for (let i = Math.floor((x0 - m) / CELL); i <= Math.floor((x1 + m) / CELL); i++) for (let j = Math.floor((z0 - m) / CELL); j <= Math.floor((z1 + m) / CELL); j++) { const n = i * 1000 + j; if (!cells.has(n)) cells.set(n, []); cells.get(n).push(q); } }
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
  // 足もとの高さ。足場の上、なければ地面。乗っている足場は support.on に入る
  function support(x, z, y) { let t = ground(x, z), on = null; for (const q of near(x, z)) if (q.y1 <= y + q.step && q.y1 > t && side(q, x, z) < BODY.foot) { t = q.y1; on = q; } support.on = on; return t; }
  // 動く足場を時刻 t の場所へ。dx,dy,dz,da は、計算1回ぶんで動いた量(乗っているシロを運ぶのに使う)
  function tick(t) {
    for (const q of movers) {
      if (q.move) { const [mx, my, mz, sec] = q.move, k = u => 0.5 - 0.5 * Math.cos(TAU * u / sec), a = k(t), d = a - k(t - DT), th = q.y1 - q.y0; q.x = q.bx + mx * a; q.z = q.bz + mz * a; q.y1 = q.by + my * a; q.y0 = q.y1 - th; q.dx = mx * d; q.dy = my * d; q.dz = mz * d; }
      if (q.spin) { q.rot = wrap(q.brot + q.spin * t); q.da = q.spin * DT; q.c = Math.cos(q.rot); q.s = Math.sin(q.rot); }
    }
  }

  /* --- カメラ用: 頭 o から向き d へ、何にも当たらずに伸ばせる長さ。MARGIN だけ離れて止まる ---
     幹のような細い物(thin)はシロのすぐ後ろにあるときだけ、柵(open)はいつでも、向こう側から見てよい。ただし、その中で止まることはない */
  const MARGIN = 0.34; let close = cams, fx = 1e9, fz = 1e9;
  const focus = (x, z) => { if (Math.hypot(x - fx, z - fz) < 1) return; fx = x; fz = z; close = cams.filter(q => q.k === 'ring' || q.move || Math.hypot(q.x - x, q.z - z) < (q.R || q.r) + 15); };   // 遠くの物は、カメラの計算に入れない
  function hit(q, ox, oy, oz, dx, dy, dz) {                 // 当たる区間 [入る長さ, 出る長さ]。当たらなければ null
    let a = -1e9, b = 1e9; const cut = (o, d, lo, hi) => { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) b = -1e9; return; } let u = (lo - o) / d, v = (hi - o) / d; if (u > v) [u, v] = [v, u]; if (u > a) a = u; if (v < b) b = v; };
    const round = (px, py, pz, ex, ey, ez, r) => { const A = ex * ex + ey * ey + ez * ez, B = px * ex + py * ey + pz * ez, D = B * B - A * (px * px + py * py + pz * pz - r * r); if (A < 1e-9) { if (px * px + py * py + pz * pz > r * r) b = -1e9; return; } if (D < 0) { b = -1e9; return; } const w = Math.sqrt(D); a = Math.max(a, (-B - w) / A); b = Math.min(b, (-B + w) / A); };
    if (q.k === 'ball') round(ox - q.x, oy - q.y, oz - q.z, dx, dy, dz, q.r + MARGIN);
    else if (q.k === 'ring') {                              // 外周の柵: 内側から外へ1回だけまたぐ
      const A = dx * dx + dz * dz, B = ox * dx + oz * dz, cc = ox * ox + oz * oz, far = r => A < 1e-9 ? 1e9 : (-B + Math.sqrt(Math.max(0, B * B - A * (cc - r * r)))) / A; a = far(q.r - 0.15 - MARGIN); b = far(q.r + 0.15 + MARGIN); const m = far(q.r); cut(oy, dy, -9, (m < 1e3 ? ground(ox + dx * m, oz + dz * m) : 0) + 1.3 + MARGIN);
    } else {
      cut(oy, dy, q.air ? q.y0 - MARGIN - (q.kind === 'plank' ? 0.12 : 0) : q.y0, q.y1 + MARGIN);
      if (q.k === 'cyl') round(ox - q.x, 0, oz - q.z, dx, 0, dz, q.r + MARGIN);
      else { const px = ox - q.x, pz = oz - q.z; cut(px * q.c - pz * q.s, dx * q.c - dz * q.s, -q.hw - MARGIN, q.hw + MARGIN); cut(px * q.s + pz * q.c, dx * q.s + dz * q.c, -q.hd - MARGIN, q.hd + MARGIN); }
    }
    return a < b && b > 0 ? [Math.max(0, a), b] : null;
  }
  function clear(ox, oy, oz, dx, dy, dz, len) {
    let t = len; const past = [];
    for (const q of close) { const h = hit(q, ox, oy, oz, dx, dy, dz); if (!h || h[0] >= len || (q.kind === 'veil' && !h[0])) continue;   /* 頭がもう葉の下にあるときは、葉を気にしない */ if (q.open || (q.thin && h[0] < 2.6)) past.push(h); else if (h[0] < t) t = h[0]; }
    const low = a => oy + dy * a < ground(ox + dx * a, oz + dz * a) + MARGIN;
    for (let a = 0.3; a < t + 0.3; a += 0.3) { const e = Math.min(a, t); if (low(e)) { let lo = Math.max(0, a - 0.3), hi = e; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (low(m)) hi = m; else lo = m; } t = lo; break; } if (e === t) break; }
    for (let again = true; again;) { again = false; for (const h of past) if (t > h[0] + 1e-6 && t < h[1]) { t = h[0]; again = true; } }
    clear.past = past; return Math.max(0, t);
  }
  // 途中の長さ len が、直前の clear() で「向こう側から見てよい」とした物の中なら、出た所まで進める(t より遠くへは行かない)
  const skip = (len, t) => { for (let again = true; again;) { again = false; for (const h of clear.past) if (len > h[0] + 1e-6 && len < h[1] - 1e-6) { if (h[1] <= t) { len = h[1]; again = true; } else return h[0]; } } return len; };

  /* --- 星・赤い小星・星屑の場所。足場や地面の高さから決める --- */
  tick(0); const limit = D.fence - 0.1 - BODY.r, topY = (x, z) => { let t = Math.max(ground(x, z), D.sea ? D.sea.level - 0.25 : -9), on = null; for (const q of near(x, z)) if (byId[q.id] === q && !q.move && q.y1 > t && side(q, x, z) < 0) { t = q.y1; on = q; } topY.on = on; return t; };
  const place = (w, up) => { const q = w.on ? byId[w.on] : null, [x, z] = q ? [q.x, q.z] : w.at || [0, 0], base = q ? q.y1 : topY(x, z); return { x, z, base, y: base + (w.up || up), type: w.type, spec: w }; };
  const stars = D.stars.map((w, i) => ({ ...place(w, 1), i })), reds = D.reds.map((w, i) => ({ ...place(w, 0.8), i })), dust = [];
  const grain = (x, z, y, on) => { if (y === undefined) { y = topY(x, z) + 0.6; on = topY.on && topY.on.id; if (Math.hypot(x, z) > limit - 0.4 || solids.some(q => byId[q.id] !== q && side(q, x, z) < 0.7) || (topY.on && topY.on.h > 1.2 && !topY.on.air && topY.on.kind !== 'pier')) return; } dust.push({ x, y, z, i: dust.length, on: on || null }); };
  for (const [k, a, b, c, d, e] of D.dust) {
    if (k === 'line') for (let i = 0; i < e; i++) grain(mix(a, c, i / (e - 1)), mix(b, d, i / (e - 1)));
    else if (k === 'ring') for (let i = 0; i < d; i++) grain(a + Math.sin(i / d * TAU) * c, b + Math.cos(i / d * TAU) * c);
    else if (k === 'col') for (let i = 0; i < e; i++) grain(a, b, mix(c, d, i / (e - 1)), 'air');
    else { const q = byId[a]; for (let i = 0; i < b; i++) grain(q.x + Math.sin(i / b * TAU) * 1.05, q.z + Math.cos(i / b * TAU) * 1.05, q.y1 + 0.6, a); }
  }
  return { id, def: D, use() { NOW = D; }, solids, byId, crowns, cams, movers, near, side, n, support, tick, focus, clear, skip, stars, reds, dust, warps, penH, limit, MARGIN };
}

/* --- 1つのエリアでの遊び。1秒を120回に刻んで進める。入力は in(世界の向き、長さ0〜1) と press/release/drop。
   取った物は prog(エリアをまたいで続く進みぐあい)へ書く。別のエリアへ行くときは、ev に warp が出るので、行き先の sim を作り直す --- */
function createSim(stage, prog = newProg()) {
  const M = CONFIG.move, J = CONFIG.jump, A = jumpSpec(), D = stage.def, sp = D.spawn, P = D.pond, my = prog.area[stage.id] || { star: new Set(), red: new Set(), dust: new Set() }, slip = D.slip ? CONFIG.snow.slip : 0; stage.use();
  const s = {
    stage, prog, x: sp.x, y: stage.support(sp.x, sp.z, 9), z: sp.z, vx: 0, vy: 0, vz: 0, face: 0, aim: 0, grounded: true, on: null, held: false, jumping: false, again: true, tap: false, dropping: false, hang: 0, air: 0, coy: 0, buf: 0, wet: false, skid: 0,
    in: { x: 0, z: 0 }, running: false, leaving: false, armed: false, t: 0, time: 0, goal: false, jumps: 0, dist: 0, timer: 0, ready: true, ev: [],
    stars: stage.stars.map(q => ({ ...q, got: my.star.has(q.i), show: q.type === 'red' ? my.red.size >= stage.reds.length : q.type !== 'time' && q.type !== 'dust' })), reds: stage.reds.map(q => ({ ...q, got: my.red.has(q.i) })), dust: stage.dust.map(q => ({ ...q, got: my.dust.has(q.i) })),
  };
  Object.defineProperty(s, 'got', { get: () => my.star.size });
  const emit = (type, d) => s.ev.push({ type, ...d }), live = () => s.running && !s.goal && !s.leaving;
  s.press = () => { if (!live()) return; s.held = true; s.tap = true; s.buf = J.buffer; };
  s.release = () => { s.held = false; };
  s.drop = () => { if (!live() || s.grounded || s.dropping) return false; s.dropping = true; s.hang = CONFIG.drop.wait; s.vx = s.vz = 0; s.jumping = false; s.buf = 0; s.tap = false; emit('dive'); return true; };
  s.begin = () => { s.running = true; s.aim = PI; };          // 開始: 北(奥)へ向き直る
  const take = q => { if (q.got) return; q.got = true; q.show = true; my.star.add(q.i); emit('star', { q, total: prog.total() }); if (prog.total() === ALL && !prog.done) { prog.done = true; s.goal = true; s.held = false; emit('goal'); } };

  function steer() {
    if (s.dropping) { s.vx = s.vz = 0; return; }
    const go = live(), ix = go ? s.in.x : 0, iz = go ? s.in.z : 0, mag = Math.min(1, Math.hypot(ix, iz)), k = s.grounded ? 1 : M.air, ice = slip && s.grounded && (!s.on || s.on.kind === 'ice') ? slip : 0;   // ice: 雪と氷の上では、加速・停止・曲がりをゆるくする
    if (mag > 0.05) {
      const dx = ix / Math.hypot(ix, iz), dz = iz / Math.hypot(ix, iz); let want = M.speed * mag * (s.wet ? M.water : 1), v = s.vx * dx + s.vz * dz;
      if (s.grounded && !s.on && D.land.length) { const g = (ground(s.x + dx * 0.4, s.z + dz * 0.4) - ground(s.x - dx * 0.4, s.z - dz * 0.4)) / 0.8; if (g > 0.5) want /= 1 + (g - 0.5) * 0.9; }   // 急な上り坂では、少しゆっくり
      const keep = Math.exp(-M.grip * k * (1 - 0.6 * Math.min(1.4, ice)) * DT), sx = (s.vx - v * dx) * keep, sz = (s.vz - v * dz) * keep;   // 進みたい向きと直角の勢い(横すべり)は、すばやく消す
      if (s.grounded && v < -M.speed * 0.4 && s.skid <= 0) { s.skid = 0.35; emit('skid'); }
      const rate = M.speed / (v < 0 ? M.turn * (1 + ice) : v > want ? M.stop * (1 + 1.4 * ice) : M.accel * (1 + 0.4 * ice)) * k * DT; v += clamp(want - v, -rate, rate); s.vx = dx * v + sx; s.vz = dz * v + sz; s.aim = Math.atan2(dx, dz);
      const all = Math.hypot(s.vx, s.vz); if (all > M.speed) { s.vx *= M.speed / all; s.vz *= M.speed / all; }
    } else { const v = Math.hypot(s.vx, s.vz), w = Math.max(0, v - M.speed / (M.stop * (1 + 1.6 * ice)) * (s.grounded ? 1 : 0.45) * DT); if (v > 0) { s.vx *= w / v; s.vz *= w / v; } }
    s.skid = Math.max(0, s.skid - DT); s.face = wrap(s.face + wrap(s.aim - s.face) * ease(M.face * (s.grounded ? 1 : 0.7), DT));
  }
  const slide = (nx, nz) => { const v = s.vx * nx + s.vz * nz; if (v < 0) { s.vx -= nx * v; s.vz -= nz * v; } };
  function collide() {
    for (let pass = 0; pass < 2; pass++) for (const q of stage.near(s.x, s.z)) {
      if (s.y > q.y1 - q.step || s.y + BODY.h < q.y0) continue; const d = stage.side(q, s.x, s.z) - BODY.r; if (d >= 0) continue;
      if (q.air && s.y + BODY.h < q.y0 + 0.5 && !s.grounded) { if (d < -BODY.r * 0.6) { s.y = q.y0 - BODY.h; if (s.vy > 0) { s.vy = 0; s.jumping = false; } } continue; }   // 宙に浮く足場の裏: 頭をぶつけたら、上がるのをやめる
      const m = d < -0.35 && !q.air ? -d : Math.min(-d, 0.07); s.x += stage.n.x * m; s.z += stage.n.z * m; slide(stage.n.x, stage.n.z);
    }
    for (const c of stage.crowns) {                          // 葉: 丸く押し返す。下から頭をぶつけたら、上がるのをやめる
      const dx = s.x - c.x, dz = s.z - c.z, r = c.r + 0.5; if (dx * dx + dz * dz > r * r) continue; const cy = clamp(c.y, s.y + 0.5, s.y + BODY.head), dy = cy - c.y, d = Math.hypot(dx, dy, dz); if (d >= r) continue;
      const u = Math.max(d, 1e-6), p = Math.min(r - d, 0.12), flat = Math.hypot(dx, dz); if (dy < 0 && s.vy > 0) { s.vy = 0; emit('leaf', { x: s.x, y: cy + 0.5, z: s.z }); }
      if (!s.grounded) s.y += dy / u * p * 0.6; if (flat > 1e-3) { s.x += dx / flat * p; s.z += dz / flat * p; slide(dx / flat, dz / flat); }
    }
    const r = Math.hypot(s.x, s.z); if (r > stage.limit) { const nx = s.x / r, nz = s.z / r; s.x = nx * stage.limit; s.z = nz * stage.limit; slide(-nx, -nz); }   // エリアの外へは出られない(高さに関係なく)
  }
  function ride(q) {                                         // 動く足場といっしょに動く
    s.x += q.dx; s.y += q.dy; s.z += q.dz; if (!q.da) return; const x = s.x - q.x, z = s.z - q.z, c = Math.cos(q.da), k = Math.sin(q.da); s.x = q.x + x * c + z * k; s.z = q.z - x * k + z * c; s.face = wrap(s.face + q.da); s.aim = wrap(s.aim + q.da);
  }
  const bounce = () => { const hard = s.dropping; s.vy = Math.sqrt(2 * A.up * CONFIG.tramp.height * (hard ? 1.35 : 1)); s.grounded = s.jumping = s.dropping = false; s.again = true; s.air = s.coy = s.buf = 0; s.on = null; emit('boing', { hard }); };
  function pick() {                                          // 星・赤い小星・星屑・スイッチ・ワープ
    const near = (q, r) => { const dx = q.x - s.x, dz = q.z - s.z; if (dx * dx + dz * dz > 4) return false; return Math.hypot(dx, q.y - clamp(q.y, s.y + 0.5, s.y + 1.4), dz) < r; }, R = CONFIG.star.reach;
    for (const q of s.dust) if (!q.got && near(q, 0.95)) { q.got = true; my.dust.add(q.i); const n = my.dust.size; emit('dust', { q, n }); if (n >= CONFIG.star.dust) { const w = s.stars.find(w => w.type === 'dust' && !w.got); if (w) { w.x = s.x; w.y = s.y + 2.4; w.z = s.z; w.base = s.y; take(w); } } }
    for (const q of s.reds) if (!q.got && near(q, R)) { q.got = true; my.red.add(q.i); emit('red', { q, n: my.red.size }); if (my.red.size === s.reds.length) { const w = s.stars.find(w => w.type === 'red'); if (w && !w.got) { w.show = true; emit('appear', { q: w }); } } }
    for (const q of s.stars) if (!q.got && q.show && q.type !== 'dust' && near(q, R)) { if (q.type === 'time') s.timer = 0; take(q); if (s.goal) return; }
    const w = s.stars.find(q => q.type === 'time'), onSw = !!s.on && s.on.kind === 'switch';
    if (w && !w.got) { if (s.timer > 0) { s.timer -= DT; if (s.timer <= 0) { s.timer = 0; w.show = false; emit('late'); } } else if (onSw && s.ready) { s.ready = false; s.timer = w.spec.sec; w.show = true; emit('switch', { q: w }); } if (!onSw && s.timer <= 0) s.ready = true; }
    let far = true; for (const g of stage.warps) { const d = Math.hypot(g.x - s.x, g.z - s.z); if (d < 2) far = false; if (d < 0.85 && s.armed && s.y < g.y + 1.2) { s.leaving = true; s.held = false; emit('warp', { to: g.to, g }); return; } } if (far) s.armed = true;   // 着いた直後に、すぐ戻ってしまわないように、一度離れてから使える
  }
  s.step = () => {
    stage.use(); const go = live(); s.t += DT; stage.tick(s.t); if (go) { s.time += DT; prog.time += DT; } if (s.grounded && s.on && (s.on.move || s.on.spin)) ride(s.on);
    const x0 = s.x, z0 = s.z; steer(); s.x += s.vx * DT; s.z += s.vz * DT; collide(); if (s.grounded) { const d = Math.hypot(s.x - x0, s.z - z0); s.dist += d; prog.dist += d; }
    if (s.buf > 0 && (s.grounded || s.coy > 0)) { s.vy = A.v0; s.grounded = false; s.jumping = s.again = true; s.air = s.coy = s.buf = 0; s.on = null; s.jumps++; prog.jumps++; emit('jump'); }
    else if (s.tap && !s.grounded && s.again && !s.dropping && J.second > 0) { s.vy = Math.sqrt(2 * A.up * J.height * J.second); s.jumping = true; s.again = false; s.buf = s.air = 0; s.jumps++; prog.jumps++; emit('jump2'); }   // 2段目: 空中で1回だけ
    s.tap = false; s.buf = Math.max(0, s.buf - DT); s.coy = Math.max(0, s.coy - DT);
    const top = stage.support(s.x, s.z, s.y), on = stage.support.on;
    if (s.grounded) { if (top >= s.y - 0.3) { s.y = top; s.on = on; if (on && on.kind === 'tramp' && s.running) bounce(); } else { s.grounded = false; s.jumping = false; s.on = null; s.vy = 0; s.air = 0; s.coy = J.coyote; } }
    else {
      const v0 = s.vy; s.air += DT;
      if (s.dropping) { s.hang -= DT; s.vy = s.hang > 0 ? 0 : -CONFIG.drop.speed; } else s.vy = Math.max(-16, v0 - (v0 > 0 ? A.up * (s.held || !s.jumping ? 1 : J.tap) : A.down) * DT);
      s.y += (s.dropping ? s.vy : (v0 + s.vy) / 2) * DT;   // 前後の速さの平均で進める(高さが設定どおりになる)
      if (s.vy > 0) s.y = Math.max(s.y, ground(s.x, s.z));   // 急な坂へ跳んだとき、上がっている間に地面へもぐらない
      if (s.vy <= 0 && s.y <= top) { const v = -s.vy; s.y = top; if (on && on.kind === 'tramp') bounce(); else { const slam = s.dropping; s.vy = 0; s.on = on; s.grounded = s.again = true; s.jumping = s.dropping = false; emit('land', { v: Math.min(v, 16), air: s.air, slam }); } }
    }
    const L = D.sea ? D.sea.level : P && !P.ice ? P.level : -99, wet = s.y < L - 0.1 && (!!D.sea || Math.hypot(s.x - P.x, s.z - P.z) < P.r); if (wet && !s.wet) emit('splash'); s.wet = wet;
    if (live()) pick();
  };
  return s;
}

/* --- カメラ。シロの後ろから追い、地面や物に当たる前で止まる。見えにくいときは、少し上げ下げするか、横へよける --- */
function createCamera(stage) {
  const K = CONFIG.camera;
  const c = { stage, yaw: 0, pitch: K.pitch * RAD, goalPitch: null, dist: K.distance, want: K.distance, side: 0, lift: 0, len: K.distance, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, base: 0, rest: 9, hide: false };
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
    stage.focus(p.x, p.z); c.rest += dt; const follow = ease(14, dt); c.fx += (p.x - c.fx) * follow; c.fz += (p.z - c.fz) * follow; if (p.grounded) c.base = p.y; const fy = clamp(c.base, p.y - 1.9, p.y + 0.2); c.fy = clamp(c.fy + (fy - c.fy) * ease(fy < c.fy ? 10 : 6.5, dt), p.y - 2.6, p.y + 1.2);   // 跳んでいる間は、踏み切った高さを見つづける(着地点が画面の中で動かない)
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
  c.snap = (p, yaw = c.yaw) => { stage.focus(p.x, p.z); c.yaw = yaw; c.fx = p.x; c.fy = c.base = p.y; c.fz = p.z; c.side = c.lift = 0; c.dist = c.want; if (c.goalPitch !== null) c.pitch = c.goalPitch; next.on = false; [c.side, c.lift] = dodge(p); c.len = 1e9; place(p, 1); };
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
const shareText = q => `『${TITLE}』で 星${q.stars}個を ぜんぶ集めた！（あそんだ時間 ${wordTime(q.time)}）\n${q.best ? `自己ベスト ${wordTime(q.best)}／` : ''}ジャンプ ${q.jumps} 回／走ったきょり ${q.dist} m\n#${TITLE}${CONFIG.shareUrl ? '\n' + CONFIG.shareUrl : ''}`;

if (typeof document === 'undefined') module.exports = { CONFIG, STAGE, STAGES, AREAS, newProg, BODY, DT, FACE, LEG, ground, jumpSpec, canHop, createStage, createSim, createCamera, gait, gaitOf, clockText, wordTime, shareText, wrap, rng };
else (() => {
const T0 = performance.now();
/* ============================================================
   表示の道具
   ============================================================ */
const T = THREE, $ = q => document.querySelector(q), mobile = matchMedia('(pointer:coarse)').matches;
const store = { get(k) { try { return localStorage.getItem('shiro-action-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('shiro-action-' + k, v); } catch {} } };
let r; try { r = new T.WebGLRenderer({ canvas: $('#cv'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { LOAD.say('この端末では表示できません'); console.error(e); return; }
let pr = Math.min(devicePixelRatio, mobile ? CONFIG.render.maxPixelRatioMobile : CONFIG.render.maxPixelRatio);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(CONFIG.camera.fov, 1, 0.1, 420), stages = { hub: createStage('hub') }, views = {}; let stage = stages.hub;
const C = h => new T.Color(h), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M4 = new T.Matrix4(), Q1 = new T.Quaternion(), V1 = V(), V2 = V(), V3 = V(), E1 = new T.Euler();
const at = (x, y, z, s = 1, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(E1.set(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s));
const SUN = V(0.46, 0.8, 0.4).normalize();

/* --- 光と影。動かない物の影は、エリアに入ったとき1回だけ描き、シロの影は真下の丸い影で見せる(跳んだときの着地点の目印) --- */
const THEMES = {   // エリアごとの空と光。sun=光の来る向き、sky=[地平線, 中ほど, 真上]、disc=空に見える太陽の向き
  day: { sun: [0.46, 0.8, 0.4], light: [0xfff1d6, 2.5], hemi: [0xeaf6ff, 0xa9c47e, 2.05], fog: [0xd9eef2, 48, 200], sky: [[0.90, 0.965, 0.965], [0.62, 0.85, 0.96], [0.33, 0.64, 0.92]], glow: [1, 0.88, 0.6, 0.22], cloud: '#ffffff', page: '#8fcdee' },
  snow: { sun: [-0.5, 0.74, 0.42], light: [0xf2f6ff, 2.0], hemi: [0xeef6ff, 0xb9cbe2, 1.95], fog: [0xe3edf6, 34, 150], sky: [[0.90, 0.945, 0.98], [0.70, 0.82, 0.94], [0.42, 0.60, 0.85]], glow: [0.9, 0.95, 1, 0.16], cloud: '#eef4fb', page: '#b9d3ea' },
  sunset: { sun: [0.3, 0.5, -0.8], disc: [0.1, 0.085, -1], light: [0xffb478, 2.5], hemi: [0xffdcc8, 0xd19a80, 2.15], fog: [0xf7b48e, 50, 210], sky: [[1, 0.70, 0.44], [0.95, 0.53, 0.48], [0.45, 0.38, 0.66]], glow: [1, 0.62, 0.3, 0.42], cloud: '#ffb79a', page: '#f0a182' },
  night: { sun: [0.4, 0.8, 0.44], light: [0xc4d2ff, 1.25], hemi: [0xa9baf0, 0x6d80a8, 1.75], fog: [0x4a5a92, 48, 200], sky: [[0.34, 0.40, 0.68], [0.17, 0.21, 0.47], [0.06, 0.08, 0.25]], glow: [0.6, 0.7, 1, 0.1], cloud: '#5a6aa6', stars: 1, page: '#33407a' },
};
scene.fog = new T.Fog(0xd9eef2, 48, 200);
const hemi = new T.HemisphereLight(0xeaf6ff, 0xa9c47e, 2.05); scene.add(hemi, cam);
const sun = new T.DirectionalLight(0xfff1d6, 2.5); sun.position.copy(SUN).multiplyScalar(80); scene.add(sun);
r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 2048 : 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = mobile ? 2 : 3.5;

/* 広場の物に使う材質。どれにも「シロの丸い影」を落とし、草や葉は風と体でゆらす */
const U = { uTime: { value: 0 }, uBlob: { value: new T.Vector4(0, 0, -99, 0.7) }, uWade: { value: 0 } };   // uBlob: 影の中心x, z, 足の高さ, 半径
const SWAY = {
  '': '',
  grass: `float gh=transformed.y*3.4,gw=sin(uTime*1.7+wp.x*.45+wp.z*.35)+.5*sin(uTime*2.9+wp.x*1.3);wp.xz+=vec2(.06,.035)*gw*gh*gh;
vec2 aw=wp.xz-uBlob.xy;float ad=length(aw),an=(1.-smoothstep(.3,1.15,ad))*step(abs(uBlob.z-wp.y),.8);wp.xz+=aw/max(ad,.05)*an*.3*gh;wp.y-=an*gh*.13;`,
  leaf: `wp.xyz+=vec3(.05,.03,.045)*sin(uTime*1.5+wp.x*1.3+wp.z*1.1+wp.y*.8);`,
};
function world(mat, sway = '') {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.uTime, uBlob: U.uBlob });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;uniform float uTime;uniform vec4 uBlob;').replace('#include <project_vertex>', `vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
wp=modelMatrix*wp;${SWAY[sway]}vWP=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`);
    if (sway) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');   // 草と葉は、裏から見ても暗くしない
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;uniform vec4 uBlob;').replace('#include <opaque_fragment>', `{float bh=uBlob.z-vWP.y,bd=distance(vWP.xz,uBlob.xy);
outgoingLight*=1.-.5*(1.-smoothstep(uBlob.w*.3,uBlob.w,bd))*step(-.3,bh)*(1.-smoothstep(4.,18.,bh));}
#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'world:' + sway; return mat;
}
const lam = o => world(new T.MeshLambertMaterial({ vertexColors: true, ...o })), LAM = lam(), LEAFY_MAT = world(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'leaf'), GRASS_MAT = world(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'grass');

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
  mesh(mat, to, shade = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = shade; to.add(m); return m; }
}
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, z) => (noise(x, z) * 4 + noise(x * 2.1 + 7, z * 2.1) * 2 + noise(x * 4.3, z * 4.3 + 3)) / 7;
const rnd = rng(20261225), pickOne = a => a[Math.floor(rnd() * a.length)];

/* --- 空: 色の移り変わりと、丸い雲。色はエリアごとに theme() で変える --- */
const SKY = { s: { value: SUN.clone() }, a: { value: V() }, b: { value: V() }, c: { value: V() }, g: { value: new T.Vector4() }, disc: { value: 0 }, dots: { value: 0 } };
const sky = new T.Mesh(new T.SphereGeometry(300, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: SKY, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 s,a,b,c;uniform vec4 g;uniform float disc,dots;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 q=mix(a,b,smoothstep(0.,.22,h));q=mix(q,c,smoothstep(.15,.85,h));float k=max(dot(n,s),0.);q+=g.rgb*(pow(k,14.)*g.a+pow(k,400.)*.8*(1.-disc));
q=mix(q,vec3(1.,.93,.70),disc*smoothstep(.9915,.9925,k));q+=vec3(1.,.55,.25)*disc*pow(k,90.)*.35;
if(dots>0.){vec3 p=n*46.,i=floor(p),f=fract(p)-.5;float r=fract(sin(dot(i,vec3(127.1,311.7,74.7)))*43758.5453);q+=dots*step(.93,r)*smoothstep(.22,.02,length(f))*smoothstep(.02,.25,h)*(.4+.6*fract(r*57.));}
gl_FragColor=vec4(q,1.);}` }));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
const clouds = new T.Group(); scene.add(clouds); let cloudMat;
{ const g = new T.IcosahedronGeometry(1, 3), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = clamp(p.getY(i) * 0.6 + 0.55); c.push(mix(0.68, 1, k), mix(0.79, 1, k), mix(0.9, 1, k)); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.deleteAttribute('normal');
  const list = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + rnd() * 0.3, R = mix(120, 175, rnd()), y = mix(34, 74, rnd()), w = mix(7, 13, rnd()); for (let k = 0; k < 7; k++) { const u = (k - 3) / 3, s = w * (0.62 - 0.36 * u * u) * mix(0.8, 1.15, rnd()); list.push(at(Math.sin(a) * R + Math.cos(a) * u * w * 1.5, y + s * 0.35, Math.cos(a) * R - Math.sin(a) * u * w * 1.5, [s, s * 0.72, s])); } }
  cloudMat = new T.MeshBasicMaterial({ vertexColors: true, fog: false }); const m = new T.InstancedMesh(g, cloudMat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.frustumCulled = false; clouds.add(m); }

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
const tint = (hex, k = 1) => C(hex).multiplyScalar(k), blend = (a, b, k, o) => o.copy(a).lerp(b, clamp(k));
const PAINT = ['#e8736b', '#f2bf52', '#6db3d6', '#8cc47a', '#c79ad8'], WOOD = C('#e5bd85'), CREAM = C('#fff4dc'), GOLD = C('#ffc94d'), WHITE = C('#fff');
const AREA_COLOR = { hub: '#ffd15c', hills: '#7ccf6a', snow: '#7fc4f2', beach: '#ff9a5c' };
// 文字の板。看板とワープ台に使う
function label(text, w, h, { bg = '#a9774a', fg = '#fff8e6', edge = '#7a5232', size = 0.62 } = {}) {
  const c = document.createElement('canvas'), k = 128; c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.fillStyle = edge; g.fillRect(0, 0, c.width, c.height); g.fillStyle = bg; const b = c.height * 0.07; g.beginPath(); g.roundRect ? g.roundRect(b, b, c.width - b * 2, c.height - b * 2, b * 2) : g.rect(b, b, c.width - b * 2, c.height - b * 2); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; let px = c.height * size; const font = () => { g.font = `700 ${px}px "Hiragino Maru Gothic ProN","Zen Maru Gothic","BIZ UDPGothic","Yu Gothic UI",sans-serif`; }; font(); const tw = g.measureText(text).width, room = c.width - b * 6; if (tw > room) { px *= room / tw; font(); } g.lineWidth = px * 0.16; g.lineJoin = 'round'; g.strokeStyle = edge; g.strokeText(text, c.width / 2, c.height * 0.53); g.fillStyle = fg; g.fillText(text, c.width / 2, c.height * 0.53);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t }));
}

/* ============================================================
   エリアを作る。データ(stage.def)から、地面・置物・木・草・水・ワープ台・看板を組み立てて、1つのまとまり(group)にする。
   最初は広場だけを作り、ほかのエリアは、初めてワープするときに作る(読み込みを長くしないため)
   ============================================================ */
function buildArea(stage) {
  stage.use(); const D = stage.def, look = D.look, F = D.fence, root = new T.Group(), view = { group: root, grass: null, movers: [], tramps: [], button: null, portals: [] }; root.name = 'area:' + stage.id;
  const props = new Build(), leaves = new Build(), snowy = look === 'snow', sandy = look === 'sand', P = D.pond;

  /* --- 地面の色。草むらの濃淡、小道、水ぎわ、雪、砂、物の根もとの陰。草の色にも同じ関数を使う --- */
  function albedo(x, z, o) {                                 // o に [赤, 緑, 青, 小道らしさ, 草の生えやすさ] を入れる(画面の色そのまま、0〜1)
    const a = clamp(fbm(x * 0.09 + 9, z * 0.09 + 4) * 1.7 - 0.35), b = noise(x * 0.55, z * 0.55 + 30), c = noise(x * 2.3, z * 2.3), rr = Math.hypot(x, z); let R, G, B, way = 0, green = 1;
    if (rr < F + 1) for (const line of D.paths) for (let i = 1; i < line.length; i++) { const [x0, z0] = line[i - 1], [x1, z1] = line[i], u = clamp(((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2)); way = Math.max(way, 1 - Math.hypot(x - mix(x0, x1, u), z - mix(z0, z1, u)) / (0.95 + (b - 0.5) * 0.9 + (c - 0.5) * 0.35)); }
    way = smooth(way * 3.2); const q = 0.93 + c * 0.12, d = P ? Math.hypot(x - P.x, z - P.z) : 99;
    if (snowy) {                                             // 雪: 急な所は岩が見え、踏まれた小道は少し青い
      const e = 0.35, g = Math.hypot(ground(x + e, z) - ground(x - e, z), ground(x, z + e) - ground(x, z - e)) / (2 * e), rock = smooth((g - 0.68 + (fbm(x * 0.42 + 3, z * 0.42) - 0.5) * 0.75) / 0.2) * 0.8; R = mix(0.86, 0.955, a) + (b - 0.5) * 0.03; G = mix(0.91, 0.975, a) + (b - 0.5) * 0.02; B = 0.99;
      R = mix(R, 0.77, way * 0.75); G = mix(G, 0.85, way * 0.75); B = mix(B, 0.94, way * 0.75); R = mix(R, 0.55 * q, rock); G = mix(G, 0.57 * q, rock); B = mix(B, 0.64 * q, rock); green = 0;
    } else if (sandy) {                                      // 砂浜: 水ぎわは濡れて濃く、海の底は青緑。陸の奥には草
      const y = ground(x, z), wet = smooth((0.03 - y + (b - 0.5) * 0.06) / 0.16), deep = smooth((-0.2 - y) / 0.6); R = mix(0.93, 0.99, a) * q; G = mix(0.79, 0.86, a) * q; B = mix(0.58, 0.65, a) * q; R = mix(R, 0.74, wet); G = mix(G, 0.59, wet); B = mix(B, 0.45, wet); R = mix(R, 0.62, deep); G = mix(G, 0.62, deep); B = mix(B, 0.55, deep);
      green = smooth((rr - 26 + (z - 8) * 0.25 + (b - 0.5) * 9) / 5) * smooth((z - 5) / 6); for (const [k, hx, hz, hr] of D.land) if (k === 'hill' || hz < 0) green = Math.max(green, smooth((hr * 0.42 - Math.hypot(x - hx, z - hz) + (b - 0.5) * 3) / 2)); green *= 1 - wet; R = mix(R, mix(0.60, 0.70, a), green); G = mix(G, mix(0.66, 0.74, a), green); B = mix(B, 0.38, green);
    } else {
      R = mix(0.44, 0.63, a) + (b - 0.5) * 0.07; G = mix(0.67, 0.81, a) + (b - 0.5) * 0.06; B = mix(0.33, 0.40, a) + (b - 0.5) * 0.02;
      way = Math.max(way, smooth((P.r + 0.55 + (b - 0.5) * 0.8 - d) / 0.7)); R = mix(R, 0.87 * q, way); G = mix(G, 0.76 * q, way); B = mix(B, 0.56 * q, way);
    }
    let ao = 1; for (const s of stage.near(x, z)) if (s.kind !== 'plaza' && !s.move && s.y0 < ground(x, z) + 0.3) ao = Math.min(ao, 1 - (snowy ? 0.2 : 0.34) * Math.exp(-Math.max(0, stage.side(s, x, z)) * 2.6)); if (Math.abs(rr - F) < 0.6) ao *= 0.93;
    const e = c * 0.06 + 0.96; o[0] = Math.min(1, R * ao * e); o[1] = Math.min(1, G * ao * e); o[2] = Math.min(1, B * ao * e); o[3] = way; o[4] = green; return o;
  }
  { const big = stage.id !== 'hub', N = mobile ? big ? 448 : 512 : big ? 704 : 768, W = F * 2 + 18, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), im = c.createImageData(N, N), o = [0, 0, 0, 0, 0];
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k += 4) { albedo((i + 0.5) / N * W - W / 2, (j + 0.5) / N * W - W / 2, o); im.data[k] = o[0] * 255; im.data[k + 1] = o[1] * 255; im.data[k + 2] = o[2] * 255; im.data[k + 3] = 255; } c.putImageData(im, 0, 0);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; tex.flipY = false;
    const disc = (radii, seg, colored) => { const p = [], uv = [], col = [], ix = [], nn = [], q = C('#fff'), o = []; for (const R of radii) for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, x = Math.sin(a) * R, z = Math.cos(a) * R, e = 0.05; p.push(x, ground(x, z), z); V1.set(ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)).normalize(); nn.push(V1.x, V1.y, V1.z); uv.push(x / W + 0.5, z / W + 0.5); if (colored) { albedo(x, z, o); q.setRGB(o[0], o[1], o[2], T.SRGBColorSpace); } col.push(q.r, q.g, q.b); }
      for (let j = 1; j < radii.length; j++) for (let i = 0; i < seg; i++) { const a = (j - 1) * (seg + 1) + i, b = a + seg + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
    const seg = big ? 192 : 168, near = [], far = [F + 8]; for (let R = 0; R <= F + 8; R += 0.5) near.push(R); for (let R = F + 8, d = 1.2; R < 150; d *= 1.17) far.push(R += d);
    const a = new T.Mesh(disc(near, seg), lam({ map: tex })), b = new T.Mesh(disc(far, seg, true), LAM); a.name = 'ground'; a.receiveShadow = true; a.castShadow = big; root.add(a, b); a.frustumCulled = b.frustumCulled = false; }

  /* --- 乗れる物 --- */
  const stoneA = C(sandy ? '#e8cfae' : '#d9d0c0'), stoneB = C(snowy ? '#a3adbd' : sandy ? '#c9a27e' : '#b9ad9a'), stoneD = C(snowy ? '#6f7a8e' : sandy ? '#94705a' : '#8f8474'), moss = C(snowy ? '#ffffff' : sandy ? '#e3c39a' : '#93c566'), mossD = C(snowy ? '#e4eef8' : sandy ? '#d2ab82' : '#79ad55'), bark = C('#9a6a45'), barkD = C('#6f4a32'), ringA = C('#f0cf9b'), ringB = C('#d9a96c'), iceA = C('#e9f8ff'), iceB = C('#8cc8ec'), sandA = C('#f6d9a0'), sandB = C('#d9ac70'); let paint = 0;
  const heart = new T.Shape(); heart.moveTo(0, -0.42); heart.bezierCurveTo(-0.75, 0.05, -0.42, 0.55, 0, 0.22); heart.bezierCurveTo(0.42, 0.55, 0.75, 0.05, 0, -0.42);
  const marks = [starGeo(0.46, 0.03, 0.05), new T.ExtrudeGeometry(heart, { depth: 0.05, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }).center(), new T.CylinderGeometry(0.36, 0.4, 0.12, 24).rotateX(PI / 2)];
  const wedge = (r0, r1, a0, a1, y, col, m) => { const g = new T.BufferGeometry(), p = [], ix = [], n = []; for (let i = 0; i <= 4; i++) { const a = mix(a0, a1, i / 4); for (const q of [r0, r1]) { p.push(Math.sin(a) * q, y, Math.cos(a) * q); n.push(0, 1, 0); } } for (let i = 0; i < 4; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); props.add(g, m, col); };
  const planks = (B, t, w, d, th, along) => { const n = Math.max(3, Math.round((along ? d : w) / 0.62)), L = (along ? d : w) / n; for (let i = 0; i < n; i++) { const u = (i + 0.5) * L - (along ? d : w) / 2, k = 0.86 + hash(i, w * 7) * 0.24; B.add(along ? roundBox(w, th, L - 0.05, 0.04, 1) : roundBox(L - 0.05, th, d, 0.04, 1), t.clone().multiply(along ? at(0, -th / 2, u) : at(u, -th / 2, 0)), tint('#d3a06a', k)); } };   // 板を並べた床。上の面が t の高さ
  for (const id in stage.byId) {
    const q = stage.byId[id], dyn = q.move || q.spin || q.kind === 'tramp' || q.kind === 'switch', B = dyn ? new Build() : props, top = dyn ? at(0, 0, 0) : at(q.x, q.y1, q.z, 1, 0, q.rot, 0), m = top.clone().multiply(at(0, -q.h, 0)), w = q.hw * 2, dd = q.hd * 2;   // dyn: 動く物は、別のメッシュにする。top は上の面、m は根もと
    if (q.kind === 'block') {                                // 積み木: 高さ1.4くらいの箱を重ねる。1つごとに色と模様を変える
      const n = Math.max(1, Math.round(q.h / 1.5)), hh = q.h / n, f = 0.24; for (let k = 0; k < n; k++) { const low = k ? 0 : 1, cy = hh * (k + 0.5) - low / 2, col = C(PAINT[(paint + k) % 5]); B.add(roundBox(w, hh + low, w, 0.13), m.clone().multiply(at(0, cy, 0)), (v, nn, o) => blend(WOOD, tint('#c99a62'), 0.5 - v.y / hh * 0.5 + (Math.sin(v.y * 40) * 0.05), o));
        const plate = roundBox(w - f * 2, hh - f * 2, 0.09, 0.04, 1), mark = marks[(paint + k) % 3]; for (let s = 0; s < 4; s++) { const t = m.clone().multiply(at(0, hh * (k + 0.5), 0, 1, 0, s * PI / 2, 0)); B.add(plate, t.clone().multiply(at(0, 0, w / 2)), col); B.add(mark, t.clone().multiply(at(0, 0, w / 2 + 0.05, Math.min(0.92, w * 0.3))), CREAM); } }
      B.add(roundBox(w - f * 2, 0.03, w - f * 2, 0.012, 1), top, C(PAINT[(paint + n) % 5]).lerp(WOOD, 0.35)); paint += n;
    } else if (q.kind === 'rock' || q.kind === 'stone' || q.kind === 'islet') {
      const big = q.kind === 'rock'; B.add(pillar(q.r, q.h, { seg: big ? 17 : 14, bevel: big ? 0.34 : 0.12, wob: 0.1, seed: q.x, flat: true, flare: big ? 0.07 : 0.05 }), m, (v, nn, o) => { blend(stoneD, stoneB, v.y / q.h + 0.25 + hash(v.x * 9, v.z * 9) * 0.25, o); if (q.kind !== 'stone' && nn.y > 0.55) blend(mossD, moss, hash(v.x * 5, v.z * 7), o); return o; });
    } else if (q.kind === 'stump') {
      B.add(pillar(q.r, q.h, { seg: 30, bevel: 0.07, ridge: 0.022, wob: 0.05, seed: q.z, flare: 0.16, rings: [0.12, 0.2, 0.34, 0.42, 0.56, 0.64, 0.78, 0.86, 0.95] }), m, (v, nn, o) => { const d = Math.hypot(v.x, v.z) / q.r; return nn.y > 0.8 && d < 0.93 ? blend(ringA, ringB, [0.16, 0.38, 0.6, 0.82].some(k => Math.abs(d - k) < 0.05) ? 1 : 0.12, o) : blend(barkD, bark, v.y / q.h + 0.1 + 0.3 * Math.sin(Math.atan2(v.x, v.z) * 10), o); });
    } else if (q.kind === 'log') {
      const R = q.h * 0.56, L = q.hw * 2, t = m.clone().multiply(at(0, q.h - R, 0, 1, 0, 0, PI / 2)); B.add(new T.CylinderGeometry(R, R * 1.04, L, 22, 6), t, (v, nn, o) => blend(barkD, bark, 0.6 + 0.4 * Math.sin(Math.atan2(v.x, v.z) * 9 + v.y), o)); for (const s of [1, -1]) for (let k = 0; k < 4; k++) B.add(new T.CircleGeometry(R * (1 - k * 0.23), 22), t.clone().multiply(at(0, s * (L / 2 + 0.005 + k * 0.004), 0, 1, -s * PI / 2, 0, 0)), k % 2 ? ringB : ringA);
    } else if (q.kind === 'cloud') {                         // 雲の足場: 上を平らにつぶした、白いかたまり
      const ico = new T.IcosahedronGeometry(1, 2); for (const [x, z, s] of [[0, 0, 1.5], ...[0, 1, 2, 3, 4, 5].map(i => [Math.sin(i * 1.047) * 1.35, Math.cos(i * 1.047) * 1.35, 1.0 + hash(i, 4) * 0.25])]) B.add(ico, top.clone().multiply(at(x, -s * 0.52, z, [s, s * 0.55, s])), (v, nn, o) => blend(C('#a9c9e8'), WHITE, 0.55 + v.y * 0.6, o));
    } else if (q.kind === 'lift') {                          // 上下に動く台: 黄色と赤の、目立つ板
      B.add(roundBox(w, q.air, dd, 0.12), at(0, -q.air / 2, 0), C('#e8736b')); B.add(roundBox(w - 0.4, 0.06, dd - 0.4, 0.02, 1), at(0, 0, 0), C('#ffd98a')); B.add(starGeo(0.7, 0.01, 0.01), at(0, 0.03, 0, 1, -PI / 2, 0, 0), C('#fff4dc'));
    } else if (q.kind === 'ice') {
      const h = q.air || q.h + 1; B.add(roundBox(w, h, dd, 0.16), top.clone().multiply(at(0, -h / 2, 0)), (v, nn, o) => nn.y > 0.7 ? o.copy(WHITE) : blend(iceB, iceA, v.y / h + 0.35 + 0.18 * Math.sin(v.y * 5 + v.x * 3 + v.z * 2), o)); if (q.air) for (let i = 0; i < 6; i++) { const L = 0.35 + hash(i, q.x) * 0.5; B.add(new T.ConeGeometry(0.12, L, 5), top.clone().multiply(at((hash(i, 1) - 0.5) * (w - 0.5), -h - L / 2 + 0.03, (hash(i, 2) - 0.5) * (dd - 0.5), 1, PI, 0, 0)), iceA); }   // つらら
    } else if (q.kind === 'igloo') {
      B.add(pillar(q.r, q.h, { seg: 28, bevel: 1.05, rings: [0.5], deep: 0.5 }), m, (v, nn, o) => blend(C('#c3d9ee'), WHITE, 0.25 + v.y / q.h * 0.8 + 0.12 * Math.sin(v.y * 9) * Math.sin(Math.atan2(v.x, v.z) * 7), o)); B.add(new T.CylinderGeometry(0.95, 0.95, 1.1, 16).rotateX(PI / 2), m.clone().multiply(at(0, 0.45, q.r - 0.1, 1, 0, 0.7, 0)), C('#dcebf8')); B.add(new T.CircleGeometry(0.68, 16), m.clone().multiply(at(Math.sin(0.35) * 0.02 + 0.36, 0.5, q.r + 0.36, 1, 0, 0.7, 0)), C('#4d6a8a'));
    } else if (q.kind === 'plank') { planks(B, top, w, dd, q.air || 0.35, false); for (const s of [-1, 1]) B.add(roundBox(w - 0.2, 0.14, 0.22, 0.04, 1), top.clone().multiply(at(0, -(q.air || 0.35) - 0.04, s * dd * 0.3)), tint('#8f623c'));
      if (id[0] === 'F' && !q.spin) B.add(new T.CylinderGeometry(0.16, 0.2, 4, 8), top.clone().multiply(at(0, -2.3, 0)), tint('#8f623c')); if (id[0] === 'H') { const a = Math.atan2(18 - q.x, -9 - q.z); B.add(roundBox(0.2, 0.2, 1.7, 0.04, 1), at((q.x + 18) / 2, q.y1 - 0.45, (q.z - 9) / 2, 1, 0, a, 0), tint('#8f623c')); }   // 灯台の段を、塔につなぐ腕木
    } else if (q.kind === 'pier') {
      planks(B, top, w, dd, 0.22, dd > w); const nx = Math.max(1, Math.round(w / 3)), nz = Math.max(1, Math.round(dd / 3)); for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) if (i % nx === 0 || k % nz === 0) B.add(new T.CylinderGeometry(0.15, 0.17, 2.6, 8), top.clone().multiply(at((i / nx - 0.5) * (w - 0.35), -1.45, (k / nz - 0.5) * (dd - 0.35))), tint('#8f623c'));
    } else if (q.kind === 'tower') {                         // 灯台: 赤と白のしま。てっぺんは平らで、星が明かりのかわり
      const n = 7, H = q.h + 1; for (let i = 0; i < n; i++) B.add(new T.CylinderGeometry(q.r * mix(1.0, 0.98, i / n), q.r, H / n, 28, 1, true), m.clone().multiply(at(0, (i + 0.5) * H / n - 1, 0)), i % 2 ? C('#e2584c') : C('#fff6ea')); B.add(new T.CylinderGeometry(q.r + 0.12, q.r + 0.12, 0.3, 28), top.clone().multiply(at(0, -0.15, 0)), C('#fff6ea')); B.add(starGeo(1, 0.01, 0.01), top.clone().multiply(at(0, 0.005, 0, 1, -PI / 2, 0, 0)), GOLD); for (const y of [2.2, 5.6]) B.add(roundBox(0.7, 1, 0.1, 0.05, 2), m.clone().multiply(at(0, y, q.r)), C('#5d7fa3'));
    } else if (q.kind === 'castle') {
      B.add(pillar(q.r, q.h, { seg: 24, bevel: 0.08, flare: 0.12, deep: 0.6 }), m, (v, nn, o) => blend(sandB, sandA, 0.4 + v.y / q.h * 0.4 + hash(v.x * 9, v.y * 9 + v.z) * 0.25, o)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.add(roundBox(0.46, 0.26, 0.26, 0.05, 1), top.clone().multiply(at(Math.sin(a) * (q.r - 0.15), 0.08, Math.cos(a) * (q.r - 0.15), 1, 0, a, 0)), sandA); }
      if (id === 'A2') { B.add(new T.CylinderGeometry(0.035, 0.035, 1.5, 6), top.clone().multiply(at(-1.1, 0.7, -0.6)), tint('#8f623c')); B.add(roundBox(0.7, 0.42, 0.04, 0.015, 1), top.clone().multiply(at(-0.74, 1.2, -0.6)), C('#e8736b')); }
    } else if (q.kind === 'hut') {                           // 海の家: かべの上に、平らな草ぶき屋根
      B.add(roundBox(w - 0.7, q.h, dd - 0.7, 0.08, 1), m.clone().multiply(at(0, q.h / 2 - 0.25, 0)), (v, nn, o) => blend(tint('#c98f5c'), tint('#e9c08a'), 0.5 + 0.5 * Math.sin((v.x + v.z) * 9), o)); B.add(roundBox(w, 0.5, dd, 0.16), top.clone().multiply(at(0, -0.25, 0)), (v, nn, o) => blend(C('#c7924e'), C('#f0cf85'), 0.4 + v.y + 0.35 * Math.sin(v.x * 11 + v.z * 7), o)); B.add(roundBox(1.8, 1.1, 0.1, 0.05, 1), m.clone().multiply(at(0.3, 1.7, dd / 2 - 0.34)), C('#6b4630')); B.add(roundBox(2.2, 0.14, 0.6, 0.04, 1), m.clone().multiply(at(0.3, 1.1, dd / 2 - 0.1)), C('#f2bf52')); for (let i = 0; i < 6; i++) B.add(roundBox(0.4, 0.36, 0.05, 0.02, 1), m.clone().multiply(at(-0.7 + i * 0.4, 2.42, dd / 2 - 0.2)), i % 2 ? WHITE : C('#e8736b'));
    } else if (q.kind === 'tramp') {                         // トランポリン: 赤いふちと、青い布
      B.add(new T.TorusGeometry(q.r - 0.08, 0.17, 8, 28).rotateX(PI / 2), at(0, -0.1, 0), (v, nn, o) => o.copy(Math.floor((Math.atan2(v.x, v.z) / TAU + 0.5) * 12) % 2 ? WHITE : C('#ff6f61'))); B.add(new T.CylinderGeometry(q.r - 0.16, q.r - 0.16, 0.06, 28), at(0, -0.04, 0), C('#4aa8ee')); B.add(starGeo(0.8, 0.01, 0.01), at(0, 0, 0, 1, -PI / 2, 0, 0), C('#ffe27a')); B.add(new T.CylinderGeometry(q.r - 0.2, q.r - 0.05, 1.1, 20, 1, true), at(0, -0.62, 0), C('#3f6d9c'));
    } else if (q.kind === 'switch') {
      B.add(new T.CylinderGeometry(q.r * 0.8, q.r * 0.86, 0.34, 24), at(0, -0.17, 0), C('#ff5b4d')); B.add(starGeo(0.46, 0.01, 0.01), at(0, 0.008, 0, 1, -PI / 2, 0, 0), C('#fff4dc')); props.add(new T.CylinderGeometry(q.r, q.r + 0.12, 0.4, 24), at(q.x, q.y1 - 0.29, q.z), C('#6a7486'));
    } else {                                                 // まん中の石だたみと、石の台
      const alt = q.kind === 'altar', red = alt && stage.id !== 'hub'; B.add(pillar(q.r, q.h, { seg: 48, bevel: alt ? 0.1 : 0.07, rings: [0.5] }), m, (v, nn, o) => blend(stoneD, stoneB, alt ? 0.35 + v.y / q.h * 0.5 : 0.55, o)); if (alt) for (const [y, w] of [[0.32, 0.05], [q.h - 0.3, 0.06]]) B.add(new T.TorusGeometry(q.r + 0.01, w, 6, 48).rotateX(PI / 2), m.clone().multiply(at(0, y, 0)), stoneA);
      for (const [r0, r1, n] of alt ? [[0.95, q.r - 0.2, 12]] : [[2.25, 3.2, 20], [3.28, q.r - 0.16, 26]]) for (let i = 0; i < n; i++) wedge(r0, r1, (i + 0.035) / n * TAU, (i + 0.965) / n * TAU, q.h + 0.012, C(stoneB).lerp(stoneA, 0.35 + rnd() * 0.65), m);
      if (alt) { B.add(new T.CylinderGeometry(0.88, 0.88, 0.02, 32), top, stoneB); B.add(starGeo(0.74, 0.01, 0.01), top.clone().multiply(at(0, 0.012, 0, 1, -PI / 2, 0, 0)), red ? C('#ff5a4f') : GOLD); }
    }
    if (dyn) { const o = B.mesh(LAM, root); o.castShadow = !q.move && !q.spin; o.position.set(q.x, q.y1, q.z); o.rotation.y = q.rot; if (q.move || q.spin) view.movers.push([o, q]); else if (q.kind === 'tramp') { q.mesh = o; view.tramps.push(q); } else view.button = [o, q.y1]; }
  }

  /* --- 物陰の壁(生けがき・雪の壁・岩)、看板、ワープ台 --- */
  for (const q of stage.solids) if (q.kind === 'wall') { const h = q.h + 1, m = at(q.x, q.y1 - h / 2, q.z, 1, 0, q.rot, 0); props.add(roundBox(q.hw * 2, h, q.hd * 2, 0.3, 4), m, (v, nn, o) => snowy ? blend(C('#b9d0e8'), WHITE, 0.5 + v.y / h * 0.9, o) : sandy ? blend(stoneD, stoneA, 0.45 + v.y / h * 0.6 + 0.25 * Math.sin(v.y * 4 + v.x * 2), o) : blend(C('#3f7f3c'), C('#8cc65a'), 0.4 + v.y / h * 0.8 + hash(v.x * 7, v.y * 5 + v.z) * 0.2, o));
    if (look === 'grass') { const col = C('#fff'), a = C('#4f9447'), b = C('#a4d163'); for (let i = 0; i < q.hw * q.hd * 260; i++) { const f = Math.floor(rnd() * 4), u = (rnd() - 0.5) * 2, y = rnd() * q.h, n = V(f === 0 ? 1 : f === 1 ? -1 : 0, 0, f === 2 ? 1 : f === 3 ? -1 : 0), lx = f < 2 ? n.x * q.hw : u * q.hw, lz = f < 2 ? u * q.hd : n.z * q.hd, p = V(lx * q.c + lz * q.s, 0, -lx * q.s + lz * q.c), wn = V(n.x * q.c + n.z * q.s, 0.25, -n.x * q.s + n.z * q.c).normalize(), c = V(q.x + p.x, q.y1 - q.h + y, q.z + p.z).addScaledVector(wn, 0.03), s = 0.12 + rnd() * 0.1; blend(a, b, y / q.h * 0.8 + rnd() * 0.3, col); leaves.tri(c.clone().add(V(-s * wn.z, -s * 0.4, s * wn.x)), c.clone().add(V(0, s, 0)).addScaledVector(wn, s * 0.7), c.clone().add(V(s * wn.z, -s * 0.4, -s * wn.x)), wn, col); } } }
  if (D.sign) { const [x, z] = D.sign, y = ground(x, z); for (const s of [-1.15, 1.15]) props.add(pillar(0.11, 2.1, { seg: 8, bevel: 0.05, deep: 0.4, rings: [] }), at(x + s, y, z - 0.13), WOOD); props.add(roundBox(3, 1.0, 0.14, 0.06, 2), at(x, y + 1.45, z), tint('#8f623c')); const b = label(D.name, 2.86, 0.86); b.position.set(x, y + 1.45, z + 0.08); root.add(b); if (snowy) props.add(roundBox(3.1, 0.14, 0.26, 0.06, 2), at(x, y + 1.99, z), WHITE); }
  for (const g of stage.warps) {                             // ワープ台: 光るうずの門。上に行き先の名前
    const col = C(AREA_COLOR[g.to]), m = at(g.x, g.y, g.z); props.add(new T.CylinderGeometry(1.75, 1.9, 0.3, 28), m.clone().multiply(at(0, -0.08, 0)), stoneA); props.add(new T.CylinderGeometry(1.45, 1.45, 0.02, 28), m.clone().multiply(at(0, 0.075, 0)), col.clone().lerp(WHITE, 0.35));
    for (const s of [-1, 1]) props.add(new T.CylinderGeometry(0.17, 0.2, 2.2, 12), m.clone().multiply(at(s * 1.35, 1.05, 0)), col); props.add(new T.TorusGeometry(1.35, 0.17, 10, 26, PI), m.clone().multiply(at(0, 2.1, 0)), col); for (const s of [-1, 1]) props.add(new T.IcosahedronGeometry(0.27, 1), m.clone().multiply(at(s * 1.35, 2.12, 0)), GOLD);
    const sh = new T.Shape(); sh.moveTo(-1.22, 0.08); sh.lineTo(1.22, 0.08); sh.lineTo(1.22, 2.1); sh.absarc(0, 2.1, 1.22, 0, PI, false); sh.lineTo(-1.22, 0.08);
    const p = new T.Mesh(new T.ShapeGeometry(sh, 16), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uTime: U.uTime, c: { value: V(col.r, col.g, col.b) } }, vertexShader: 'varying vec2 q;void main(){q=position.xy-vec2(0.,1.7);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float uTime;uniform vec3 c;void main(){float l=length(q),a=atan(q.y,q.x),s=.5+.5*sin(a*3.+l*5.-uTime*2.6);vec3 k=mix(c,vec3(1.),.25+.55*s*smoothstep(1.9,.2,l));gl_FragColor=vec4(pow(k,vec3(.8)),mix(.62,.9,s));}' })); p.position.set(g.x, g.y, g.z); p.renderOrder = 3; root.add(p);
    const b = label(STAGES[g.to].name, 3.3, 0.72, { bg: '#' + col.clone().multiplyScalar(0.55).getHexString(), edge: '#24443a' }); b.position.set(g.x, g.y + 3.95, g.z + 0.09); root.add(b); props.add(roundBox(3.4, 0.8, 0.14, 0.05, 1), m.clone().multiply(at(0, 3.95, 0)), tint('#8f623c')); view.portals.push(g); }

  /* --- 柵: 外周の輪と、跳び越えて入る囲い。海の上では、浮き玉をつないだロープにする --- */
  { const wood = (v, nn, o) => snowy && nn.y > 0.7 ? o.copy(WHITE) : blend(C('#c08f5e'), C('#e9c79a'), v.y * 0.7 + 0.35, o), rail = C('#d9b080'), post = pillar(0.13, 1.22, { seg: 9, bevel: 0.06, deep: 0.3, rings: [] }), bar = (x0, y0, z0, x1, y1, z1, h, col = rail) => { const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0); V3.set(x1 - x0, y1 - y0, z1 - z0).divideScalar(L); Q1.setFromUnitVectors(V2.set(1, 0, 0), V3); props.add(roundBox(L + 0.06, h, 0.07, 0.02, 1), new T.Matrix4().compose(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Q1, V(1, 1, 1)), col); };
    const N = Math.round(F * 3.13), pts = [], L = D.sea ? D.sea.level : -99, ball = new T.IcosahedronGeometry(0.34, 2); for (let i = 0; i < N; i++) { const a = i / N * TAU, x = Math.sin(a) * F, z = Math.cos(a) * F, y = ground(x, z), sea = y < L - 0.05; pts.push([x, sea ? L : y, z, sea]); if (sea) props.add(ball, at(x, L + 0.08, z), i % 2 ? C('#ff6f61') : WHITE); else props.add(post, at(x, y, z, [1, 1 + (hash(i, 3) - 0.5) * 0.06, 1], 0, a, 0), wood); }
    pts.forEach(([x, y, z, sea], i) => { const [a, b, c, s2] = pts[(i + 1) % N]; if (sea || s2) bar(x, y + 0.05, z, a, b + 0.05, c, 0.06, C('#f4e6c8')); else for (const h of [0.45, 0.9]) bar(x, y + h, z, a, b + h, c, 0.15); });
    if (D.pen) { const p = D.pen, h = p.w / 2, by = ground(p.x, p.z), w = (lx, lz) => [p.x + lx * Math.cos(p.rot) + lz * Math.sin(p.rot), p.z - lx * Math.sin(p.rot) + lz * Math.cos(p.rot)], K = [[-h, -h], [h, -h], [h, h], [-h, h]];
      K.forEach(([x0, z0], i) => { const [x1, z1] = K[(i + 1) % 4]; for (let k = 0; k < 3; k++) { const [x, z] = w(mix(x0, x1, k / 3), mix(z0, z1, k / 3)); props.add(post, at(x, by, z, [1, stage.penH / 1.22, 1], 0, p.rot, 0), wood); } const [a, b] = w(x0, z0), [c, d] = w(x1, z1), n = p.h > 1.3 ? [0.26, 0.55, 0.84] : [0.38, 0.8]; for (const u of n) { const y = u * stage.penH; bar(a, by + y, b, c, by + y, d, 0.15); } }); } }

  /* --- 木と茂み。葉は丸いかたまりに小さな葉をたくさん貼って、ふわふわに見せる --- */
  const LEAF = { green: ['#4f9447', '#a4d163'], lime: ['#6fa844', '#d3e274'], pink: ['#d97f98', '#ffd3da'] };
  function puffs(list, look, n) {                            // list: [{x,y,z,r}]
    const [a, b] = LEAF[look].map(C), lo = Math.min(...list.map(p => p.y - p.r)), hi = Math.max(...list.map(p => p.y + p.r)), ico = new T.IcosahedronGeometry(1, stage.id === 'hub' ? 3 : 2), col = C('#fff'), d = V(), c = V(), u = V(), w = V(), up = V(0, 1, 0);
    for (const p of list) { props.add(ico, at(p.x, p.y, p.z, p.r * 0.93), (v, nn, o) => blend(a, b, (p.y + v.y * p.r - lo) / (hi - lo) * 0.75 + v.y * 0.16, o));
      for (let i = 0; i < n * p.r * p.r; i++) { d.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); c.set(p.x, p.y, p.z).addScaledVector(d, p.r * mix(0.92, 1, rnd())); if (list.some(q => q !== p && Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z) < q.r * 0.93)) continue; const s = mix(0.13, 0.24, rnd()), t = rnd() * TAU; u.crossVectors(d, up).normalize(); w.crossVectors(d, u); u.multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)).normalize(); w.crossVectors(d, u).multiplyScalar(s * 0.55); u.addScaledVector(d, 0.45).multiplyScalar(s); blend(a, b, (c.y - lo) / (hi - lo) * 0.8 + d.y * 0.18 + (rnd() - 0.5) * 0.3, col);
        const A = c.clone().sub(u), B = c.clone().add(u); leaves.tri(A, c.clone().add(w), B, d, col); leaves.tri(A, B, c.clone().sub(w), d, col); } }
  }
  const pineParts = [[2.2, 1.95, 2.3], [3.75, 1.5, 2.1], [5.2, 1.05, 2.0]], pineCol = (v, nn, o, h) => { const k = v.y / h + 0.5; return nn.y > 0.1 && k < 0.2 ? o.copy(WHITE) : blend(C('#2f6b57'), k > 0.75 ? WHITE : C('#5b9a7c'), k * 1.1, o); };
  { const a = C('#7a5238'), b = C('#a97b52'), up = V(0, 1, 0); for (const q of stage.solids) if (q.tree) { const t = q.tree, s = t.s;
    if (t.look === 'pine') { props.add(new T.CylinderGeometry(0.28 * s, 0.42 * s, 2.2 * s, 9), at(t.x, t.y + 0.7 * s, t.z), a); for (const [y, w, h] of pineParts) props.add(new T.ConeGeometry(w * s, h * s, 13, 3), at(t.x, t.y + y * s, t.z, 1, 0, t.x, 0), (v, nn, o) => pineCol(v, nn, o, h * s)); continue; }
    if (t.look === 'palm') {                                 // ヤシ: 少し曲がった幹と、たれた葉
      const tilt = (t.x * 7 % 3) - 1.5, dir = t.z * 1.7, bend = u => [Math.sin(dir) * 0.5 * s * u * u, Math.cos(dir) * 0.5 * s * u * u]; for (let i = 0; i < 8; i++) { const u = i / 8, [x, z] = bend(u); props.add(new T.CylinderGeometry(mix(0.3, 0.2, u) * s, mix(0.34, 0.24, u) * s, 0.86 * s, 9), at(t.x + x, t.y + (0.35 + i * 0.76) * s, t.z + z, 1, 0, i, 0), i % 2 ? a : b); }
      const [hx, hz] = bend(1), H = V(t.x + hx, t.y + 6.2 * s, t.z + hz), g1 = C('#4f9a4c'), g2 = C('#b6d566'), col = C('#fff'); for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + tilt, L = 2.9 * s * (0.9 + hash(i, t.x) * 0.25), dx = Math.sin(an), dz = Math.cos(an), pt = u => V(H.x + dx * L * u, H.y + (0.75 * u - 2.1 * u * u) * s, H.z + dz * L * u), wd = u => 0.5 * s * Math.sin(PI * Math.min(1, u * 0.86 + 0.1)); for (let k = 0; k < 6; k++) { const u0 = k / 6, u1 = (k + 1) / 6, p0 = pt(u0), p1 = pt(u1); for (const sd of [-1, 1]) { const e0 = V(-dz * wd(u0) * sd, -wd(u0) * 0.42, dx * wd(u0) * sd).add(p0), e1 = V(-dz * wd(u1) * sd, -wd(u1) * 0.42, dx * wd(u1) * sd).add(p1), n = V(-dz * 0.4 * sd, 1, dx * 0.4 * sd).normalize(); blend(g1, g2, u0 * 0.7 + (sd > 0 ? 0.25 : 0), col); leaves.tri(p0, e0, p1, n, col); leaves.tri(p1, e0, e1, n, col); } } }
      for (let i = 0; i < 3; i++) props.add(new T.IcosahedronGeometry(0.2 * s, 1), at(H.x + Math.sin(i * 2.1) * 0.26 * s, H.y - 0.24 * s, H.z + Math.cos(i * 2.1) * 0.26 * s), C('#7a4f30')); continue; }
    props.add(pillar(0.4 * s, 6 * s, { seg: 12, bevel: 0.1, wob: 0.1, ridge: 0.03, seed: t.x, flare: 0.3, rings: [] }), at(t.x, t.y, t.z), (v, nn, o) => blend(a, b, 0.5 + 0.4 * Math.sin(Math.atan2(v.x, v.z) * 4 + v.y), o)); puffs(t.puffs, t.look, (mobile ? 55 : 85) * (stage.id === 'hub' ? 1 : 0.7)); }
    (D.bushes || []).forEach(([R, an], i) => { const x = Math.sin(an) * R, z = Math.cos(an) * R, y = ground(x, z); puffs([[0, 0.38, 0, 0.72], [0.48, 0.24, 0.16, 0.5], [-0.46, 0.26, -0.1, 0.52]].map(([a, b, c, s]) => ({ x: x + a, y: y + b, z: z + c, r: s })), i % 3 ? 'green' : 'lime', 90); }); }
  (D.snowmen || []).forEach(([x, z, a], i) => { const y = ground(x, z), m = at(x, y, z, 1, 0, a, 0), ico = new T.IcosahedronGeometry(1, 3), sn = (v, nn, o) => blend(C('#c6d8ea'), WHITE, 0.6 + v.y * 0.5, o), P = (...q) => m.clone().multiply(at(...q)), col = C(PAINT[i % 5]); props.add(ico, P(0, 0.62, 0, 0.78), sn); props.add(ico, P(0, 1.62, 0, 0.54), sn); for (const s of [-1, 1]) { props.add(ico, P(s * 0.19, 1.74, 0.49, 0.06), C('#2b3440')); props.add(new T.CylinderGeometry(0.03, 0.04, 0.8, 6), P(s * 0.95, 1.02, 0, 1, 0, 0, s * -1.1), tint('#7a5238')); } props.add(new T.ConeGeometry(0.075, 0.4, 8), P(0, 1.6, 0.7, 1, PI / 2, 0, 0), C('#ff9a3c')); props.add(new T.TorusGeometry(0.45, 0.11, 8, 20).rotateX(PI / 2), P(0, 1.2, 0), col); props.add(new T.CylinderGeometry(0.34, 0.38, 0.4, 16), P(0, 2.2, 0, 1, 0.1, 0, 0.08), col); });
  (D.umbrellas || []).forEach(([x, z, c]) => { const y = ground(x, z), m = at(x, y, z, 1, 0.1, 0, 0.12); props.add(new T.CylinderGeometry(0.06, 0.06, 2.9, 8), m.clone().multiply(at(0, 1.2, 0)), CREAM); props.add(new T.ConeGeometry(1.9, 0.75, 16, 1, true).toNonIndexed(), m.clone().multiply(at(0, 2.65, 0)), (v, nn, o) => o.copy(Math.floor((Math.atan2(nn.x, nn.z) / TAU + 0.5) * 8) % 2 ? WHITE : C(c))); props.add(new T.ConeGeometry(1.9, 0.75, 16, 1, true).scale(1, 1, -1), m.clone().multiply(at(0, 2.63, 0)), tint(c, 0.7)); props.add(roundBox(1.1, 0.05, 2.1, 0.02, 1), at(x + 1.3, ground(x + 1.3, z) + 0.04, z, 1, 0, 0.3, 0), (v, nn, o) => o.copy(Math.sin(v.z * 7) > 0 ? WHITE : C(c))); });
  if (sandy) { const cone = new T.ConeGeometry(0.13, 0.3, 7), ico = new T.IcosahedronGeometry(0.16, 1); for (let i = 0; i < 46; i++) { const a = rnd() * TAU, R = Math.sqrt(rnd()) * 31, x = Math.sin(a) * R, z = Math.cos(a) * R, y = ground(x, z); if (y < -0.12 || stage.near(x, z).some(q => stage.side(q, x, z) < 0.4)) continue; const col = pickOne(['#fff1e0', '#ffc9b5', '#f7a58c', '#e9d8ff'].map(C)); if (i % 2) props.add(cone, at(x, y + 0.06, z, 1, 1.4, a * 5, 0), col); else props.add(ico, at(x, y + 0.03, z, [1, 0.45, 0.85], 0, a * 5, 0), col); } }   // 貝がら
  props.mesh(LAM, root).name = 'props'; if (leaves.p.length) { const m = new T.Mesh(leaves.geo(), LEAFY_MAT); m.name = 'leaves'; root.add(m); }
  { /* 柵の外の林 */
    const g = new Build(), ico = new T.IcosahedronGeometry(1, 2), a = C('#5c9a4e'), b = C('#aed06c'); if (snowy) { g.add(new T.CylinderGeometry(0.22, 0.34, 2, 6), at(0, 0.6, 0), C('#8a6244')); for (const [y, w, h] of pineParts) g.add(new T.ConeGeometry(w, h, 9, 2), at(0, y, 0), (v, nn, o) => pineCol(v, nn, o, h)); }
    else { g.add(new T.CylinderGeometry(0.22, 0.34, 3, 6), at(0, 1, 0), C('#8a6244')); for (const [x, y, z, s] of [[0, 3.9, 0, 1.75], [0.9, 3.2, 0.5, 1.15], [-0.8, 3.3, -0.5, 1.2]]) g.add(ico, at(x, y, z, s), (v, nn, o) => blend(a, b, (y + v.y * s - 2) / 3.6, o)); }
    const n = sandy ? 60 : 130, m = new T.InstancedMesh(g.geo(), LAM, n), spots = []; let i = 0; for (let t = 0; i < n && t < 6000; t++) { const an = rnd() * TAU, R = F + 13 + rnd() ** 1.6 * 46, x = Math.sin(an) * R, z = Math.cos(an) * R; if (spots.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.2) || (D.sea && ground(x, z) < 0.3)) continue; spots.push([x, z]); const s = mix(0.85, 1.75, rnd()); m.setMatrixAt(i, at(x, ground(x, z), z, [s, s * mix(0.9, 1.25, rnd()), s], 0, rnd() * TAU, 0)); m.setColorAt(i, snowy ? C('#fff') : C('#fff').setHSL(mix(0.2, 0.33, rnd()), 0.3, mix(0.72, 0.95, rnd()))); i++; } m.count = i; m.frustumCulled = false; root.add(m); }

  /* --- 草と花 --- */
  const onPad = (x, z) => stage.warps.some(g => Math.hypot(x - g.x, z - g.z) < 1.95), inWater = (x, z, m) => P && Math.hypot(x - P.x, z - P.z) < P.r + m;
  if (!snowy) {
    const g = new Build(), n = 5, col = C('#fff'); for (let i = 0; i < n; i++) { const a = i / n * TAU, h = 0.17 + 0.08 * hash(i, 1), o = 0.08, b = 0.032, c = Math.cos(a), s = Math.sin(a), k = g.p.length / 3; for (const [x, y, z, t] of [[c * o - s * b, 0, s * o + c * b, 0.8], [c * o + s * b, 0, s * o - c * b, 0.8], [c * (o + 0.09), h, s * (o + 0.09), 1.26]]) { g.p.push(x, y, z); g.n.push(0, 1, 0); g.c.push(t, t, t); } g.i.push(k, k + 1, k + 2); }
    const N = Math.round((mobile ? CONFIG.render.grassMobile : CONFIG.render.grass) * (sandy ? 0.3 : 1)), m = new T.InstancedMesh(g.geo(), GRASS_MAT, Math.max(1, N)), o = []; let k = 0;
    for (let t = 0; k < N && t < N * (sandy ? 14 : 3); t++) { const a = rnd() * TAU, R = rnd() < 0.8 ? Math.sqrt(rnd()) * (F - 0.2) : mix(F + 0.2, F + 9, rnd()), x = Math.sin(a) * R, z = Math.cos(a) * R; if (inWater(x, z, -0.1) || onPad(x, z) || stage.near(x, z).some(q => !q.open && q.y0 < 9 && stage.side(q, x, z) < 0.05)) continue; albedo(x, z, o); if (o[3] > 0.35 + rnd() * 0.4 || (sandy && o[4] < 0.45 + rnd() * 0.3)) continue; const s = mix(0.7, 1.25, rnd()), y = mix(0.7, 1.3, rnd()) * (sandy ? 1.6 : inWater(x, z, 0.9) && rnd() < 0.5 ? 2.1 : 1); m.setMatrixAt(k, at(x, ground(x, z) - 0.02, z, [s, y, s], 0, rnd() * TAU, 0)); const q = mix(0.94, 1.1, rnd()); m.setColorAt(k++, col.setRGB(o[0] * q * 1.02, o[1] * q * 1.02, o[2] * q * 0.95, T.SRGBColorSpace)); }
    m.count = k; m.receiveShadow = true; m.frustumCulled = false; m.name = 'grass'; root.add(m); view.grass = { mesh: m, full: k };
  }
  if (look === 'grass') { const stem = new Build(), head = new Build(), gr = C('#6da84c'), up = V(0, 1, 0), big = F > 30; for (const a of [0, 2.1, 4.2]) stem.tri(V(Math.cos(a) * 0.018, 0, Math.sin(a) * 0.018), V(Math.cos(a + 1.6) * 0.018, 0, Math.sin(a + 1.6) * 0.018), V(0, 0.42, 0), up, gr); stem.tri(V(0, 0.08, 0), V(0.13, 0.22, 0.03), V(0.02, 0.15, 0.05), up, gr); stem.add(new T.IcosahedronGeometry(0.05, 1), at(0, 0.44, 0, [1, 0.7, 1]), C('#ffd65a'));
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, q = (r, d, y) => V(Math.cos(a + d) * r, 0.42 + y, Math.sin(a + d) * r), A = q(0.03, 0, 0.01), B = q(0.13, 0.42, 0.035), D = q(0.185, 0, 0.03), E = q(0.13, -0.42, 0.035), c = C('#fff'), e = C('#eee'); head.tri(A, B, D, up, e); head.tri(A, D, E, up, c); }
    const list = [], COL = ['#ffffff', '#fff2b0', '#ffb7c8', '#d9c2f5', '#ff9f8f', '#ffd97a'].map(C), n = big ? 84 : 62; for (let c = 0; c < n; c++) { const a = rnd() * TAU, R = c < n * 0.75 ? Math.sqrt(rnd()) * (F - 1) : mix(F + 1, F + 7, rnd()), cx = Math.sin(a) * R, cz = Math.cos(a) * R, col = pickOne(COL); for (let k = 0; k < 9; k++) { const x = cx + (rnd() - 0.5) * 2.2, z = cz + (rnd() - 0.5) * 2.2, rr = Math.hypot(x, z); if (Math.abs(rr - F) < 0.3 || onPad(x, z) || inWater(x, z, 0.3) || stage.near(x, z).some(q => stage.side(q, x, z) < 0.2) || albedo(x, z, [])[3] > 0.3) continue; list.push([at(x, ground(x, z), z, mix(0.8, 1.25, rnd()), (rnd() - 0.5) * 0.35, rnd() * TAU, (rnd() - 0.5) * 0.35), rnd() < 0.8 ? col : pickOne(COL)]); } }
    for (const b of [stem, head]) { const m = new T.InstancedMesh(b.geo(), GRASS_MAT, list.length); list.forEach(([q, c], i) => { m.setMatrixAt(i, q); if (b === head) m.setColorAt(i, c); }); m.receiveShadow = true; m.frustumCulled = false; m.name = 'flower'; root.add(m); } }

  /* --- 水: 池・海・こおった池 --- */
  const waterMat = (c1, c2, c3, sunny) => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uBlob: U.uBlob, uWade: U.uWade, c1: { value: V(...c1) }, c2: { value: V(...c2) }, c3: { value: V(...c3) }, sd: { value: V(...(THEMES.sunset.disc)).normalize() }, sunny: { value: sunny } }, vertexShader: 'attribute float dep;varying float d;varying vec3 w;void main(){d=dep;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float d;varying vec3 w;uniform float uTime,uWade,sunny;uniform vec4 uBlob;uniform vec3 c1,c2,c3,sd;
float n(vec2 p){p+=vec2(sin(p.y*.23+uTime*.11)+.7*sin(p.y*.61+2.),sin(p.x*.19-uTime*.09)+.7*sin(p.x*.53+1.))*1.6;return sin(p.x*1.7+uTime*.8)*sin(p.y*1.9-uTime*.6)+.6*sin(p.x*3.1-p.y*2.3+uTime*1.1);}
void main(){vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(v.y,0.),3.),k=smoothstep(0.,.4,d);vec3 c=mix(c1,c2,k);c=mix(c,c3,f*mix(.6,.85,sunny));
float far=1.-smoothstep(20.,70.,distance(cameraPosition,w)),s=n(w.xz*1.6)+n(w.zx*2.7+4.);c+=smoothstep(1.15,1.5,s)*mix(.4,.22,sunny)*far;float e=distance(w.xz,uBlob.xy);c+=uWade*smoothstep(.35,1.,sin(e*8.-uTime*7.))*exp(-e*1.5)*.6;
if(sunny>0.){vec2 z=w.xz+vec2(sin(w.z*.31+uTime*.2),sin(w.x*.27-uTime*.15))*1.9;vec3 N=normalize(vec3(.09*sin(z.x*1.3+z.y*.5+uTime*1.1)+.07*sin(z.y*2.7-uTime*1.7+z.x),1.,.13*sin(z.y*1.7-z.x*.6+uTime*.9)+.07*sin(z.x*2.3+z.y*.9+uTime*1.4)));c+=vec3(1.,.72,.36)*pow(max(dot(reflect(-v,N),sd),0.),38.)*.9;}
float foam=smoothstep(.09,.02,d+.022*sin(uTime*1.6+w.x*3.+w.z*2.));if(sunny>0.)foam=max(foam,smoothstep(.06,.0,abs(d-.17-.09*sin(uTime*.9+w.x*.25)))*.6);gl_FragColor=vec4(mix(c,vec3(1.),foam*.75),smoothstep(-.01,.03,d)*mix(.62,.86,k));}` });
  const waterMesh = (cx, cz, radii, seg, y, mat) => { const pos = [], dep = [], ix = []; for (const R of radii) for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R; pos.push(x, y, z); dep.push(y - ground(x, z)); } for (let j = 1; j < radii.length; j++) for (let i = 0; i < seg; i++) { const a = (j - 1) * (seg + 1) + i, b = a + seg + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); } const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); w.setAttribute('dep', new T.Float32BufferAttribute(dep, 1)); w.setIndex(ix); const m = new T.Mesh(w, mat); m.renderOrder = 1; m.name = 'water'; m.frustumCulled = false; root.add(m); return m; };
  if (P && !P.ice) { const p = P, g = new Build(), ico = new T.IcosahedronGeometry(1, 1); ico.computeVertexNormals(); for (let i = 0; i < 54; i++) { const a = i / 54 * TAU + rnd() * 0.08, R = p.r + 0.12 + (rnd() - 0.5) * 0.35, x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R, s = mix(0.14, 0.32, rnd()); g.add(ico, at(x, ground(x, z) + s * 0.2, z, [s, s * 0.62, s * mix(0.8, 1.2, rnd())], 0, rnd() * 6, 0), C('#cfc5b3').multiplyScalar(mix(0.78, 1.05, rnd()))); }
    const pad = new T.CircleGeometry(1, 22, 0.25, TAU - 0.5).rotateX(-PI / 2); for (const [a, R, s, fl] of [[0.6, 3.3, 0.55, 1], [0.95, 3.75, 0.36], [2.5, 3.1, 0.5], [2.75, 3.7, 0.4, 1], [4.4, 3.4, 0.5], [5.2, 3, 0.42]]) { const x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R; g.add(pad, at(x, p.level + 0.035, z, s, 0, a * 3, 0), (v, nn, o) => blend(C('#5d9f4c'), C('#93c763'), Math.hypot(v.x, v.z), o)); if (fl) for (let k = 0; k < 14; k++) { const b = k / 7 * TAU + (k > 6 ? 0.45 : 0), t = k > 6 ? 0.5 : 1; g.add(new T.ConeGeometry(0.075, 0.26, 5), at(x + Math.sin(b) * 0.1 * t, p.level + 0.14, z + Math.cos(b) * 0.1 * t, [1, 1, 0.5], Math.cos(b) * 0.75 * t, 0, -Math.sin(b) * 0.75 * t), C('#ffc6d6').lerp(C('#fff'), t * 0.35)); } }
    g.mesh(LAM, root).name = 'pondside'; const e = p.r - 5; waterMesh(p.x, p.z, [0, 1, 2, 2.8, 3.3, 3.7, 4, 4.3, 4.55, 4.8, 5, 5.2].map(R => R + (R > 2 ? e : 0)), 72, p.level, waterMat([0.56, 0.86, 0.84], [0.25, 0.64, 0.76], [0.80, 0.94, 0.98], 0)); }
  if (P && P.ice) { const g = new Build(), up = V(0, 1, 0), seg = 64, col = C('#fff'), y = P.level - P.depth + 0.015, pt = (R, i) => V(P.x + Math.sin(i / seg * TAU) * R, y, P.z + Math.cos(i / seg * TAU) * R), tone = p => blend(C('#a9dcf5'), C('#eefaff'), noise(p.x * 0.7 + p.z * 0.3, p.z * 0.9) * 0.8 + (Math.abs(Math.sin(p.x * 0.9 + Math.sin(p.z * 0.7) * 1.6)) < 0.07 ? 0.6 : 0), col); for (let R = 0; R < P.r - 0.4; R += 0.6) for (let i = 0; i < seg; i++) { const a = pt(R, i), b = pt(R + 0.6, i), c = pt(R + 0.6, i + 1), d = pt(R, i + 1); g.tri(a, b, c, up, tone(b)); g.tri(a, c, d, up, tone(c)); } g.mesh(LAM, root).castShadow = false; }
  if (D.sea) { const radii = []; for (let R = 0; R <= F + 2; R += 0.6) radii.push(R); for (let R = F + 2, d = 1.2; R < 190; d *= 1.2) radii.push(R += d); waterMesh(0, 0, radii, 160, D.sea.level, waterMat([0.98, 0.74, 0.62], [0.42, 0.44, 0.62], [1, 0.66, 0.45], 1)); }
  scene.add(root); return view;
}

/* エリアの切り替え: 見せるまとまり・空の色・光・影 */
let lookNow = '';
function theme(name) {
  const t = THEMES[lookNow = name], f = stage.def.fence + 6; SUN.set(...t.sun).normalize(); sun.position.copy(SUN).multiplyScalar(80); sun.color.set(t.light[0]); sun.intensity = t.light[1]; hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2]; scene.fog.color.set(t.fog[0]); scene.fog.near = t.fog[1]; scene.fog.far = t.fog[2];
  Object.assign(sun.shadow.camera, { left: -f, right: f, top: f, bottom: -f, near: 25, far: 150 }); sun.shadow.camera.updateProjectionMatrix(); SKY.s.value.set(...(t.disc || t.sun)).normalize(); SKY.a.value.set(...t.sky[0]); SKY.b.value.set(...t.sky[1]); SKY.c.value.set(...t.sky[2]); SKY.g.value.set(...t.glow); SKY.disc.value = t.disc ? 1 : 0; SKY.dots.value = t.stars || 0; cloudMat.color.set(t.cloud); document.body.style.background = t.page; r.shadowMap.needsUpdate = true;
}
function show(id) {
  stage = stages[id] ||= createStage(id); stage.use(); if (!views[id]) { views[id] = buildArea(stage); if (quality > 2 && views[id].grass) views[id].grass.mesh.count = views[id].grass.full >> 1; } for (const k in views) views[k].group.visible = k === id;
}
let quality = 0; const prog = newProg((() => { try { return JSON.parse(store.get('v2')); } catch { return null; } })());   // 前回の続き(こわれたデータは、使える所だけ使う)
show('hub'); theme(prog.done ? 'night' : 'day');
r.shadowMap.needsUpdate = true;
$('#cv').addEventListener('webglcontextrestored', () => { r.shadowMap.needsUpdate = true; });   // スマホで描画の装置が一度切れて戻ったとき、影も描き直す

/* ============================================================
   星と、光の粒
   ============================================================ */
const starMat = (dark, mid, light, turn) => new T.ShaderMaterial({ uniforms: { uTime: U.uTime, s: { value: SUN }, a: { value: V(...dark) }, b: { value: V(...mid) }, c: { value: V(...light) } }, vertexShader: turn ? 'uniform float uTime;varying vec3 n,w;void main(){vec3 o=instanceMatrix[3].xyz;float k=length(instanceMatrix[0].xyz),a=uTime*2.2+o.x*.7+o.z*.5,c=cos(a),s=sin(a);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);w=R*position*k+o+vec3(0.,.09*sin(uTime*2.4+o.x+o.z),0.);n=R*normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}' : 'varying vec3 n,w;void main(){vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;n=mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 n,w;uniform vec3 s,a,b,c;uniform float uTime;void main(){vec3 N=normalize(n),v=normalize(cameraPosition-w);float d=.5+.5*dot(N,s);vec3 q=mix(a,b,smoothstep(.1,.8,d));q=mix(q,c,smoothstep(.72,1.,d)*.65);
q+=vec3(1.,.97,.8)*(pow(max(dot(reflect(-v,N),s),0.),16.)*.8+smoothstep(.92,1.,sin(dot(w,vec3(.8,1.3,.5))*1.5-uTime*2.4))*.3)+b*pow(1.-max(dot(N,v),0.),2.2)*.36;gl_FragColor=vec4(min(q,1.),1.);}` });   // turn: 1つずつの回転を、描画の装置にまかせる(星屑と赤い小星。数が多いので、毎コマ並べ直さない)
const MAXSTAR = 12, starMesh = new T.InstancedMesh(starGeo(0.56, 0.1, 0.12, 0.54), starMat([0.94, 0.56, 0.10], [1, 0.83, 0.26], [1, 0.95, 0.62]), MAXSTAR); starMesh.frustumCulled = false; scene.add(starMesh);
const gems = Object.fromEntries([['dust', new T.OctahedronGeometry(0.2).scale(0.8, 1.15, 0.8), [[0.42, 0.30, 0.86], [0.72, 0.60, 1], [1, 0.95, 1]], 150], ['reds', starGeo(0.34, 0.07, 0.08, 0.54), [[0.72, 0.08, 0.12], [1, 0.27, 0.25], [1, 0.72, 0.6]], 8]].map(([k, g, c, n]) => { const m = new T.InstancedMesh(g, starMat(...c, true), n); m.count = 0; m.frustumCulled = false; scene.add(m); return [k, m]; }));
function layGems() { for (const k of ['dust', 'reds']) { const m = gems[k]; m.count = sim[k].length; sim[k].forEach((q, i) => m.setMatrixAt(i, q.got ? HIDE : M4.makeTranslation(q.x, q.y, q.z))); m.instanceMatrix.needsUpdate = true; } }
function hideGem(k, q) { gems[k].setMatrixAt(q.i, HIDE); gems[k].instanceMatrix.needsUpdate = true; }
const softDot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 31); q.addColorStop(0, '#fff'); q.addColorStop(0.45, '#fffb'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const starSpot = new T.InstancedMesh(new T.PlaneGeometry(1.5, 1.5).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0x2c3a12, map: softDot, transparent: true, opacity: 0.38, depthWrite: false }), MAXSTAR); starSpot.frustumCulled = false; starSpot.renderOrder = 2; scene.add(starSpot);
const beams = Array.from({ length: Math.max(1, CONFIG.star.beacon) + 1 }, () => { const m = new T.Mesh(new T.CylinderGeometry(0.42, 0.62, 13, 20, 1, true).translate(0, 6.5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float h;varying vec3 n,w;void main(){h=uv.y;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying float h;varying vec3 n,w;uniform float k;void main(){float e=abs(dot(normalize(n.xz),normalize((cameraPosition-w).xz)));gl_FragColor=vec4(vec3(1.,.86,.42),pow(1.-h,1.6)*e*e*.42*k);}' })); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return m; });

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
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), GLOW = hex('#ffd76a'), SPARK = hex('#fff3c2'), DUST = hex('#f3ead2'), WATER = hex('#d8f4f8'), CONFETTI = ['#e8736b', '#ffd15c', '#6db3d6', '#8cc47a', '#c79ad8', '#ffffff'].map(hex), DUSTY = hex('#cbb4ff'), FIRE = ['#ff5468', '#ffc531', '#48c8ff', '#7dff86', '#c97bff', '#ff8fdc'].map(hex), REDDY = hex('#ff6a5c'), LEAFY = ['#8cc05e', '#b9da76', '#5c9f4c'].map(hex);
/* 粒: k=形 v=速さ g=落ちる強さ d=空気の抵抗 life=寿命 s=大きさ gr=広がり a=濃さ w=回る速さ */
const bits = []; const spray = q => { if (bits.length > 330) bits.shift(); bits.push({ t: 0, vx: 0, vy: 0, vz: 0, g: 0, d: 0, gr: 0, a: 1, rot: 0, w: 0, add: 0, ...q }); };
function drawBits(dt) { for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t >= b.life) { bits.splice(i, 1); continue; } if (b.t < 0) continue; const f = Math.exp(-b.d * dt); b.vx *= f; b.vz *= f; b.vy = b.vy * f - b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.w * dt; const u = b.t / b.life; SP.put(b.x, b.y, b.z, b.s * (1 + b.gr * u), b.c, b.a * (b.k === 0 ? (1 - u) * smooth(u * 8) : smooth((1 - u) * 2.5)), b.k, b.rot, b.add); } }
const R = (a, b) => a + Math.random() * (b - a);
const FX = {
  dust(x, y, z, n, v, s = 0.2) { for (let i = 0; i < n; i++) { const a = R(0, TAU), q = R(0.4, 1) * v; spray({ k: 0, x: x + Math.sin(a) * 0.15, y: y + 0.08, z: z + Math.cos(a) * 0.15, vx: Math.sin(a) * q, vy: R(0.3, 1.1), vz: Math.cos(a) * q, d: 3.5, life: R(0.35, 0.6), s: R(0.7, 1.2) * s, gr: 1.3, c: DUST, a: 0.55 }); } },
  ring(x, y, z, n) { for (let i = 0; i < n; i++) { const a = i / n * TAU; spray({ k: 0, x: x + Math.sin(a) * 0.4, y: y + 0.1, z: z + Math.cos(a) * 0.4, vx: Math.sin(a) * 3.2, vy: 0.5, vz: Math.cos(a) * 3.2, d: 5, life: R(0.4, 0.55), s: 0.2, gr: 1.4, c: DUST, a: 0.6 }); } },
  star(q) { spray({ k: 4, x: q.x, y: q.y, z: q.z, life: 0.4, s: 1, gr: 0.9, c: GLOW, a: 0.5, add: 1 }); spray({ k: 2, x: q.x, y: q.y, z: q.z, life: 0.45, s: 0.5, gr: 2.4, c: GLOW, a: 0.75, add: 0.5 }); spray({ k: 5, x: q.x, y: q.y, z: q.z, life: 0.35, s: 1.5, gr: 0.2, c: SPARK, a: 0.8, add: 1 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, v = R(3, 5.5); spray({ k: i % 3 ? 1 : 5, x: q.x, y: q.y, z: q.z, vx: Math.sin(a) * v, vy: R(1.5, 5), vz: Math.cos(a) * v, g: 9, d: 1.8, life: R(0.5, 0.85), s: R(0.13, 0.24), c: i % 2 ? GLOW : SPARK, w: R(-8, 8), rot: R(0, 6), add: 0.35 }); } },
  splash(x, z, n, v = 1) { const D = stage.def, y = D.sea ? D.sea.level : D.pond.level; for (let i = 0; i < n; i++) { const a = R(0, TAU), q = R(0.8, 2.6) * v; spray({ k: 6, x: x + Math.sin(a) * 0.35, y: y + 0.05, z: z + Math.cos(a) * 0.35, vx: Math.sin(a) * q, vy: R(1.8, 4.6) * v, vz: Math.cos(a) * q, g: 13, life: R(0.4, 0.7), s: R(0.045, 0.1), c: WATER, a: 0.9 }); } },
  gem(q, c, n) { spray({ k: 5, x: q.x, y: q.y, z: q.z, life: 0.3, s: 0.8, gr: 0.3, c: SPARK, a: 0.8, add: 1 }); for (let i = 0; i < n; i++) { const a = i / n * TAU; spray({ k: 1, x: q.x, y: q.y, z: q.z, vx: Math.sin(a) * 2.2, vy: R(1, 3), vz: Math.cos(a) * 2.2, g: 8, d: 1.5, life: R(0.3, 0.5), s: R(0.08, 0.13), c, w: R(-8, 8), add: 0.4 }); } },
  puff(x, y, z) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; spray({ k: 0, x: x + Math.sin(a) * 0.3, y: y + 0.05, z: z + Math.cos(a) * 0.3, vx: Math.sin(a) * 2.2, vy: -0.8, vz: Math.cos(a) * 2.2, d: 5, life: 0.35, s: 0.17, gr: 1, c: SPARK, a: 0.6 }); } },
  slam(x, y, z) { FX.ring(x, y, z, 14); wave.t = 0; wave.mesh.position.set(x, y + 0.06, z); for (let i = 0; i < 8; i++) { const a = R(0, TAU); spray({ k: 1, x, y: y + 0.2, z, vx: Math.sin(a) * R(2, 4), vy: R(2, 5), vz: Math.cos(a) * R(2, 4), g: 12, d: 1.2, life: R(0.35, 0.6), s: R(0.09, 0.15), c: SPARK, w: R(-8, 8), add: 0.3 }); } },
  portal(g) { for (let i = 0; i < 16; i++) { const a = R(0, TAU); spray({ k: i % 2 ? 1 : 5, x: g.x + Math.sin(a) * 1.1, y: g.y + R(0.2, 2.6), z: g.z + 0.2, vx: R(-1, 1), vy: R(0.8, 2.6), vz: R(0, 1.6), d: 1, life: R(0.5, 0.9), s: R(0.12, 0.24), c: SPARK, w: R(-6, 6), add: 0.6 }); } },
  // 花火: 上がる光(rocket)が消えたら開く。広場の空のまわりに、1発ずつ
  firework(x, y, z) { const c = FIRE[Math.floor(R(0, 6))], c2 = FIRE[Math.floor(R(0, 6))], n = mobile ? 30 : 42, big = R(0.85, 1.25); spray({ k: 4, x, y, z, life: 0.4, s: 5, gr: 0.6, c: SPARK, a: 0.7, add: 1 }); for (let i = 0; i < n; i++) { const u = 2 * (i + 0.5) / n - 1, a = i * 2.39996, q = Math.sqrt(1 - u * u), v = 9.5 * big; spray({ k: i % 3 ? 4 : 5, x, y, z, vx: Math.sin(a) * q * v, vy: u * v + 1.5, vz: Math.cos(a) * q * v, g: 3.4, d: 1.15, life: R(1.3, 1.9), s: i % 3 ? R(0.75, 1.05) : R(1, 1.4), c: i % 2 ? c : c2, a: 1, add: 0.75 }); } },
  leaf(x, y, z) { for (let i = 0; i < 9; i++) spray({ k: 1, x: x + R(-0.6, 0.6), y: y + R(0, 0.5), z: z + R(-0.6, 0.6), vx: R(-1.4, 1.4), vy: R(-0.5, 1.4), vz: R(-1.4, 1.4), g: 2.2, d: 1.5, life: R(0.8, 1.5), s: R(0.08, 0.14), c: LEAFY[i % 3], w: R(-5, 5) }); },
  party(x, y, z, n) { for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(1, 4.6); spray({ k: i % 4 ? 3 : 1, x: x + Math.sin(a) * 0.4, y: y + 1.6, z: z + Math.cos(a) * 0.4, vx: Math.sin(a) * v, vy: R(5, 10.5), vz: Math.cos(a) * v, g: 8.5, d: 1.1, life: R(1.6, 2.9), s: R(0.09, 0.17), c: CONFETTI[i % 6], w: R(-9, 9), rot: R(0, 6) }); } },
};

/* 急降下の着地で、地面に広がる輪 */
const wave = (() => { const mesh = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float k;void main(){float l=length(q),a=smoothstep(.62,.9,l)*smoothstep(1.,.93,l)*(1.-k);if(a<.01)discard;gl_FragColor=vec4(1.,.97,.82,a*.85);}' })); mesh.renderOrder = 5; mesh.visible = false; scene.add(mesh); return { t: 9, mesh }; })();
function drawWave(dt) { const u = (wave.t += dt) / 0.42; wave.mesh.visible = u < 1; if (u < 1) { const s = 0.5 + 3 * (1 - (1 - u) ** 2); wave.mesh.scale.set(s, 1, s); wave.mesh.material.uniforms.k.value = u; } }
/* 花火: 36個そろえた広場で、くり返し上がる */
const show36 = { next: 0.6, shells: [] };
function fireworks(dt) {
  if (stage.id !== 'hub' || !prog.done || mode === 'loading') { show36.shells.length = 0; return; }
  if ((show36.next -= dt) < 0) { show36.next = mode === 'result' ? R(0.4, 0.8) : R(0.6, 1.3); const a = eye.yaw + PI + R(-0.62, 0.62), d = R(29, 40); show36.shells.push({ x: me.x + Math.sin(a) * d, z: me.z + Math.cos(a) * d, y: 2, top: R(10, 14.5), t: 0 }); Snd.play('rise'); }
  for (let i = show36.shells.length - 1; i >= 0; i--) { const q = show36.shells[i], u = (q.t += dt) / 0.9; if (u >= 1) { show36.shells.splice(i, 1); FX.firework(q.x, q.top, q.z); Snd.play('bang'); continue; } const y = mix(q.y, q.top, 1 - (1 - u) ** 2); SP.put(q.x, y, q.z, 0.5, SPARK, 1, 4, 0, 1); if (Math.random() < 0.6) spray({ k: 4, x: q.x, y, z: q.z, g: 1, life: 0.4, s: 0.26, c: GLOW, a: 0.7, add: 1 }); }
}
/* 雪: カメラのまわりだけに降らせる(遠くへ行っても、同じ数で足りる) */
function snowfall() { if (stage.id !== 'snow') return; const n = mobile ? 60 : 110, t = clock; for (let i = 0; i < n; i++) { const h1 = hash(i, 1), h2 = hash(i, 2), h3 = hash(i, 3), W = 26, x = h1 * W + Math.sin(t * 0.7 + i) * 0.5 + t * 0.5, z = h2 * W + Math.cos(t * 0.6 + i * 1.7) * 0.5, y = h3 * 13 - t * (1.1 + h1 * 0.8), w = (v, c, s) => c + ((v - c) % s + s * 1.5) % s - s / 2; SP.put(w(x, me.x, W), w(y, me.y + 4, 13), w(z, me.z, W), 0.05 + h2 * 0.05, WHITE3, 0.85, 6); } }
const WHITE3 = [1, 1, 1];

/* --- ちょうちょ --- */
const flies = (() => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.06, 0.2, 0.26, 0.24, 0.25, 0.1); s.bezierCurveTo(0.24, 0.02, 0.1, 0, 0.05, 0); s.bezierCurveTo(0.2, -0.02, 0.2, -0.16, 0.11, -0.17); s.bezierCurveTo(0.03, -0.17, 0, -0.06, 0, 0); const g = new T.ShapeGeometry(s, 5).rotateX(-PI / 2), N = 6, m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }), N * 2); m.frustumCulled = false; scene.add(m);
  const home = [[3, 9], [-7, 4], [-5, -12], [7, -5], [9, 8], [-4, 15]]; for (let i = 0; i < N * 2; i++) m.setColorAt(i, C(['#ffffff', '#ffe27a', '#ffc4d4'][(i >> 1) % 3]));
  return t => { m.visible = stage.def.look === 'grass' && lookNow === 'day'; if (!m.visible) return; for (let i = 0; i < N; i++) { const [hx, hz] = home[i], a = t * 0.42 + i * 2, x = hx + Math.sin(a) * 2.6 + Math.sin(a * 2.3 + i) * 1.1, z = hz + Math.cos(a * 0.8) * 2.4 + Math.cos(a * 1.9 + i) * 1.2, y = ground(x, z) + 1.15 + Math.sin(a * 3.1) * 0.35 + Math.sin(t * 11 + i) * 0.05, yaw = Math.atan2(Math.cos(a) * 2.6 + Math.cos(a * 2.3 + i) * 2.5, -Math.sin(a * 0.8) * 1.9 - Math.sin(a * 1.9 + i) * 2.3) + PI, f = 0.35 + Math.sin(t * 19 + i * 3) * 0.95; for (const s of [0, 1]) m.setMatrixAt(i * 2 + s, M4.compose(V1.set(x, y, z), Q1.setFromEuler(E1.set(0, yaw, s ? f : -f, 'YXZ')), V2.set(s ? 0.62 : -0.62, 0.62, 0.62))); } m.instanceMatrix.needsUpdate = true; }; })();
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
  let rate = 1;
  function startSong(fade) { stopSong(); if (!ac || !song) return; const t = ac.currentTime, g = ac.createGain(), n = ac.createBufferSource(); n.buffer = song; n.loop = true; n.playbackRate.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); n.connect(g).connect(bgm); n.start(t); src = { n, g }; }
  function stopSong() { if (!src) return; const { n, g } = src, t = ac.currentTime; src = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.05); n.stop(t + 0.35); }
  const UP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const S = {                                    // 効果音。星の音はBGMと同じハ長調で、集めるほど高くなる
    jump: t => { tone(300, t, 0.2, { to: 700, v: 0.17 }); tone(600, t + 0.015, 0.15, { type: 'sine', to: 1400, v: 0.05 }); },
    land: (t, k = 1) => { tone(150, t, 0.13, { type: 'sine', to: 60, v: 0.3 * k }); noise(t, 0.1, 0.32 * k, 420); },
    step: (t, on = 'grass') => { const v = N.step * R(0.8, 1.1); if (on === 'grass') { noise(t, 0.06, 0.2 * v, 1300); tone(120, t, 0.05, { type: 'sine', to: 70, v: 0.09 * v }); } else if (on === 'wood') { tone(270, t, 0.055, { type: 'sine', to: 190, v: 0.17 * v }); noise(t, 0.04, 0.1 * v, 900); } else if (on === 'stone') { tone(520, t, 0.035, { type: 'sine', to: 330, v: 0.09 * v }); noise(t, 0.04, 0.17 * v, 2400); } else { noise(t, 0.13, 0.32 * v, 1000); tone(420, t, 0.09, { type: 'sine', to: 760, v: 0.06 * v }); } },
    star: (t, u = 0) => { const b = 72 + UP[Math.round(clamp(u) * 10)]; [0, 7, 12].forEach((k, i) => bell(b + k, t + i * 0.065, 0.65, 0.14)); noise(t + 0.02, 0.18, 0.12, 8000, 0, 'highpass'); },
    splash: t => { noise(t, 0.34, 0.42, 800); noise(t + 0.03, 0.26, 0.2, 2600); tone(520, t, 0.16, { type: 'sine', to: 190, v: 0.1 }); },
    jump2: t => { tone(430, t, 0.2, { to: 980, v: 0.17 }); tone(860, t + 0.02, 0.16, { type: 'sine', to: 1900, v: 0.06 }); }, dive: t => { tone(900, t, 0.24, { type: 'sine', to: 220, v: 0.13 }); noise(t + 0.08, 0.2, 0.16, 1800); }, slam: t => { tone(120, t, 0.24, { type: 'sine', to: 38, v: 0.5 }); noise(t, 0.2, 0.42, 300); noise(t + 0.02, 0.14, 0.14, 2400); },
    boing: t => { tone(170, t, 0.34, { type: 'sine', to: 760, v: 0.26 }); tone(340, t + 0.03, 0.26, { to: 1300, v: 0.07 }); }, dust: (t, n = 0) => { const k = [84, 86, 88, 91, 93][n % 5]; tone(hz(k), t, 0.16, { type: 'sine', v: 0.09 }); tone(hz(k + 12), t + 0.03, 0.12, { type: 'sine', v: 0.04 }); }, red: (t, n = 1) => { bell(67 + [0, 2, 4, 5, 7, 9, 11, 12][clamp(n - 1, 0, 7)], t, 0.5, 0.16); },
    appear: t => [72, 76, 79, 84, 88].forEach((n, i) => bell(n, t + i * 0.08, 0.6, 0.1)), 'switch': t => { tone(220, t, 0.08, { type: 'square', to: 160, v: 0.07 }); bell(79, t + 0.06, 0.4, 0.12); bell(84, t + 0.16, 0.5, 0.12); }, tick: (t, last) => tone(last ? 1320 : 880, t, 0.06, { type: 'square', v: 0.035 }), late: t => { tone(420, t, 0.22, { to: 300, v: 0.12 }); tone(320, t + 0.2, 0.34, { to: 190, v: 0.12 }); },
    warp: t => { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(hz(n), t + i * 0.05, 0.22, { type: 'sine', v: 0.1 })); noise(t, 0.5, 0.1, 5200); }, rise: t => tone(520, t, 0.7, { type: 'sine', to: 1500, v: 0.018 }), bang: t => { tone(90, t, 0.3, { type: 'sine', to: 40, v: 0.2 }); noise(t, 0.4, 0.16, 700); noise(t + 0.25, 0.4, 0.05, 6000); },
    skid: t => noise(t, 0.2, 0.22, 1500), leaf: t => { noise(t, 0.22, 0.22, 4200); noise(t + 0.06, 0.16, 0.14, 2600); },
    goal: t => { const h = 0.145, a = t + 0.22; [[67, 64, 0, 0.8], [72, 67, 1, 0.8], [76, 72, 2, 0.8], [79, 76, 3, 2.1], [76, 72, 5.4, 0.7], [79, 76, 6.3, 0.7], [84, 79, 7.2, 6]].forEach(([n, m, b, d]) => { horn(n, a + b * h, d * h, 0.13); horn(m, a + b * h, d * h, 0.08); }); for (const [n, b, d] of [[48, 0, 2.6], [48, 3, 2], [43, 5.4, 1.5], [48, 7.2, 6]]) tone(hz(n), a + b * h, d * h, { v: 0.24 }); [84, 88, 91, 96, 100, 103].forEach((n, i) => bell(n, a + 7.2 * h + i * 0.07, 0.9, 0.08)); noise(a + 7.2 * h, 0.5, 0.12, 6500, 0, 'highpass'); },
  };
  return {
    record: () => record().catch(e => { console.warn('BGMなしで続けます', e); recorded = 1; }), get recorded() { return recorded; },   // 録音がどこまで進んだか(0〜1)
    unlock() { try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); bgm = ac.createGain(); bgm.gain.value = N.bgm; out.gain.value = muted ? 0 : 0.8; bgm.connect(out); out.connect(c).connect(ac.destination); } if (ac.state !== 'running' && !document.hidden) ac.resume(); } catch {} },
    play(n, a) { if (ac && ac.state === 'running' && !muted) S[n](ac.currentTime, a); },
    warm(names = Object.keys(S), a) { if (ac || !window.OfflineAudioContext) return; const c = ac = new OfflineAudioContext(1, SR * 3, SR); try { out = bgm = ac.createGain(); out.connect(ac.destination); for (const n of names) S[n](0.01, a); return c.startRendering().catch(() => {}); } catch {} finally { ac = out = bgm = undefined; } },
    music(v) { on = v; if (v) startSong(0.02); else stopSong(); }, speed(v) { rate = v; if (src) src.n.playbackRate.setTargetAtTime(v, ac.currentTime, 0.3); }, get bgm() { return { ready: !!song, playing: !!src, sec: song ? song.duration : 0, wave: song }; }, suspend() { ac && ac.suspend(); },
    toggle() { muted = !muted; store.set('mute', muted ? '1' : '0'); if (out) out.gain.value = muted ? 0 : 0.8; return muted; }, get muted() { return muted; }, get state() { return ac ? ac.state : 'none'; }, get level() { return out ? out.gain.value : 0; }, S,
  };
})();
const muteUI = () => { $('#mute').innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/>' + (Snd.muted ? '<path d="M16 9l5 6M21 9l-5 6"/>' : '<path fill="none" d="M15.5 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>') + '</svg>'; $('#mute').setAttribute('aria-pressed', Snd.muted); $('#mute').setAttribute('aria-label', Snd.muted ? '音を出す' : '音を消す'); };
muteUI(); $('#mute').onclick = () => { wake(); Snd.toggle(); muteUI(); $('#mute').blur(); };

/* ============================================================
   進行と画面。mode: loading → title → play ⇄ (ワープ) → 36個目で goal(よろこび) → 広場で result(花火) → play
   ============================================================ */
const K = CONFIG.camera, BEST = 'best' + ALL; let eye = createCamera(stage);
const dbg = { turbo: 1, bot: null, each: null };             // 検証用: 早回しの倍率 / 計算1回ごと・1コマごとに呼ぶ関数
const HOME = 2.25; let yawTo = null;                         // HOME: タイトルでのカメラの方角(門の看板が、題名の後ろに来ない向き) / 始めたとき、カメラを回していく先
let sim = createSim(stage, prog), mode = 'loading', paused = false, best = +store.get(BEST) || 0, acc = 0, clock = 0, resT = 0, goalT = 0, feelT = -9, W = 1, H = 1, turn = 0, warping = false, tickAt = 0;
sim.face = sim.aim = HOME; const me = { x: sim.x, y: sim.y, z: sim.z, face: HOME }, was = { ...me };   // 描画用の位置(計算と計算の間をならす) / 1つ前の計算の位置
const tall = () => H > W, scenic = { x: 0, y: 0 };           // scenic: 画面の中でシロをずらす割合(タイトルや結果の文字とゆずり合う)
const range = () => mode === 'play' ? K.distance * (tall() ? K.portrait : 1) : mode === 'title' || mode === 'loading' ? (tall() ? 7 : 4.8) : tall() ? 6.6 : 5.6;
const layout = () => mode === 'play' ? [0, -0.05] : mode === 'title' || mode === 'loading' ? (tall() ? [0, -0.01] : [0.21, -0.05]) : mode === 'goal' ? [0, 0] : tall() ? [0, 0.2] : [0.25, 0];
const go = m => { mode = m; document.body.dataset.mode = m; eye.want = range(); };
function resize() { const was = tall(); W = innerWidth; H = innerHeight; r.setPixelRatio(pr); r.setSize(W, H, false); cam.aspect = W / H; cam.fov = tall() ? K.fovPortrait : K.fov; eye.want = range(); [scenic.x, scenic.y] = layout(); if (tall() !== was) letGo(); else if (stick.id !== null) { stickHome(); stickUI(); } }   // アドレスバーの出入りくらいでは、走っている指を離さない
const screenOf = (x, y, z) => { V1.set(x, y, z).project(cam); return [(V1.x + 1) / 2 * W, (1 - V1.y) / 2 * H]; };
function pop(text, cls, a, b) { if (cls !== 'red' && cls !== '') for (const e of document.querySelectorAll('.pop')) if (Math.abs(parseFloat(e.style.top) - b) < 30) e.remove(); const e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = text; e.onanimationend = () => e.remove(); e.style.left = a + 'px'; e.style.top = b + 'px'; $('#pops').append(e); }   // 同じ高さの古い文字は消して、重ならないようにする

/* 進みぐあいの保存。星はすぐ、星屑は1秒に1回まで */
let saveAt = 0, saveT = 0; const write = () => { clearTimeout(saveT); saveT = 0; saveAt = performance.now(); store.set('v2', JSON.stringify(prog.json())); };
function save(now) { if (mode === 'loading' || mode === 'title') return; if (now || performance.now() - saveAt > 1000) write(); else saveT ||= setTimeout(write, 1000); }

/* 画面の表示。広場では3エリアぶん、エリアの中ではそのエリアと、赤い小星・星屑 */
const chip = (cls, text) => `<div class="chip ${cls}">${text}</div>`, count = id => prog.area[id].star.size, need = id => STAGES[id].stars.length, areaText = id => `${STAGES[id].short} <b>${count(id)}/${need(id)}</b>`;
let hudWas = '', timeWas = -1;
function hud() {
  const D = stage.def, hub = stage.id === 'hub', my = prog.area[stage.id], n = prog.total(), html = hub ? AREAS.map(id => chip(count(id) === need(id) ? 'full' : '', areaText(id))).join('') + (prog.done ? chip('crown', 'コンプリート！') : '') : chip(count(stage.id) === need(stage.id) ? 'full' : '', areaText(stage.id)) + chip('reds', `<i></i>${my.red.size}/${sim.reds.length}`) + chip('dust', `<i></i>${Math.min(my.dust.size, CONFIG.star.dust)}/${CONFIG.star.dust}`);
  if (html !== hudWas) { hudWas = html; $('#areas').innerHTML = html; } if ($('#got').textContent !== String(n)) $('#got').textContent = n;
  const t = sim.timer > 0 ? Math.ceil(sim.timer * 10) : 0; if (t !== timeWas) { timeWas = t; $('#timer').hidden = !t; if (t) { $('#timer').textContent = (t / 10).toFixed(1); $('#timer').classList.toggle('hurry', t <= 30); } }
}
const startWord = () => prog.total() ? 'つづきから' : 'スタート';
function progUI() { const n = prog.total(); $('#tbest').innerHTML = n ? `${prog.done ? 'コンプリート！ ' : ''}★ ${n}/${ALL}<small>　${AREAS.map(id => `${STAGES[id].short} ${count(id)}/${need(id)}`).join('　')}</small>` : ''; $('#reset').hidden = !n && !AREAS.some(id => prog.area[id].dust.size || prog.area[id].red.size); $('#reset').textContent = 'さいしょから'; sure = 0; }
/* さいしょから: 押しまちがいで消えないように、2回押したら消す */
let sure = 0; $('#reset').onclick = () => { if (mode !== 'title') return; if (!sure) { sure = 1; $('#reset').textContent = '本当に消す？ もう一度おすと 消えます'; setTimeout(() => { if (sure) { sure = 0; $('#reset').textContent = 'さいしょから'; } }, 5000); return; }
  const z = newProg(); for (const id of AREAS) for (const k of ['star', 'red', 'dust']) prog.area[id][k].clear(); Object.assign(prog, { time: 0, jumps: 0, dist: 0, done: z.done }); store.set('v2', JSON.stringify(prog.json())); sim = createSim(stage, prog); sim.face = sim.aim = HOME; theme('day'); progUI(); LOAD.say(startWord()); $('#reset').blur(); };

/* エリアに入る。from=どこから来たか(広場へもどるときは、そのワープ台の前に出る) */
function enter(id, from) {
  show(id); theme(id === 'hub' && prog.done ? 'night' : stage.def.theme); sim = createSim(stage, prog); const g = id === 'hub' && from && stage.warps.find(q => q.to === from); if (g) { sim.x = g.x; sim.z = g.z + 3.4; sim.y = stage.support(sim.x, sim.z, 99); }
  stage.tick(0); sim.face = sim.aim = PI; bits.length = 0; wave.t = twirl.t = 9; acc = 0; feelT = -9; Object.assign(was, { x: sim.x, y: sim.y, z: sim.z, face: sim.face }); Object.assign(me, was); const pitch = eye.pitch; eye = createCamera(stage); eye.pitch = pitch; eye.rest = 9; eye.want = eye.dist = range(); eye.snap(me, 0); motion.reset(); layGems(); hudWas = ''; hud(); Snd.speed({ snow: 0.94, beach: 0.88 }[id] || 1);
}
const nextFrame = () => new Promise(ok => { let done = false; const f = () => { if (!done) { done = true; ok(); } }; requestAnimationFrame(f); setTimeout(f, 120); });
/* ワープ: 画面を行き先の色でおおい、その裏でエリアを作って入れかえる */
async function travel(to, g, then) {
  if (warping) return; warping = true; const from = stage.id, f = $('#fade'); save(true); if (g) { FX.portal(g); Snd.play('warp'); } f.style.background = AREA_COLOR[to]; f.textContent = STAGES[to].name; f.classList.add('on'); await new Promise(ok => setTimeout(ok, 260)); await nextFrame();
  try { enter(to, then ? null : from); if (mode === 'play') sim.begin(); draw(0); await nextFrame(); draw(0); await nextFrame(); if (then) then(); else pop(STAGES[to].name, 'big', W / 2, H * 0.22); } catch (e) { console.error(e); } qN = qT = 0; prev = performance.now(); f.classList.remove('on'); warping = false;
}

function start() {
  const mode0 = mode; acc = 0; feelT = -9; $('#pops').textContent = ''; bits.length = 0; go('play'); const home = mode0 === 'title'; if (!home) enter('hub'); sim = createSim(stage, prog); sim.face = home ? HOME : PI; sim.begin(); yawTo = home ? 0 : null; Object.assign(was, { x: sim.x, y: sim.y, z: sim.z, face: sim.face }); Object.assign(me, was); layGems();
  eye.rest = 9; eye.goalPitch = (!prog.done ? K.pitch : tall() ? 11 : 3) * RAD; if (!home) { eye.pitch = eye.goalPitch; eye.snap(me, 0); } /* そろえた後は、花火が見えるように低くかまえる。縦画面はカメラが遠いので、柵の柱ごしにならない高さまで */ $('#title').hidden = $('#result').hidden = true; document.activeElement?.blur?.(); hud(); pop(prog.done ? 'おかえり！ 花火を どうぞ' : 'ひかる門から エリアへ！', 'big', W / 2, H * 0.34); Snd.unlock(); Snd.music(true);
}
function finish() {                                          // 36個そろえて、広場へもどったところ
  go('result'); resT = clock; [scenic.x, scenic.y] = layout(); eye.goalPitch = eye.pitch = -4 * RAD; sim.aim = sim.face = was.face = me.face = HOME; eye.want = eye.dist = range(); eye.snap(me, HOME); eye.rest = -99; const c = q => Math.floor(q * 100 + 1e-6), t = prog.time, nb = !best || c(t) < c(best); if (nb) { best = t; store.set(BEST, t.toFixed(4)); } save(true); show36.next = 0.2;
  const m = Math.round(prog.dist / CONFIG.model.scale);      // モデルの身長0.95mに合わせて、mに直す
  $('#rtime').textContent = `★ ${prog.total()} / ${ALL}`; $('#rbest').textContent = nb ? 'いちばん速い記録！' : '自己ベスト ' + clockText(best); $('#rbest').classList.toggle('new', nb); $('#rstar').textContent = clockText(t); $('#rjump').textContent = prog.jumps + ' 回'; $('#rdist').textContent = m.toLocaleString() + ' m';
  $('#post').href = 'https://x.com/intent/post?text=' + encodeURIComponent(shareText({ stars: ALL, time: t, best, jumps: prog.jumps, dist: m.toLocaleString() })); $('#result').hidden = false; if (!mobile) $('#again').focus({ preventScroll: true });   // PCではスペースやEnterでも、つづけられる
}
$('#start').onclick = () => { if (mode === 'title') start(); };
$('#again').onclick = () => { if (mode === 'result' && !warping && clock - resT > 0.5) { start(); } };

/* --- 入力。PC: WASD / 矢印 + スペース + E(急降下) + マウスのドラッグ。スマホ: 左下をさわった所がスティックの中心 + ジャンプボタン + 空いている所のスワイプ --- */
const KEY = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }, DROP = new Set(['KeyE', 'KeyX', 'KeyC']), keys = new Set(), stick = { id: null, x: 0, y: 0, cx: 0, cy: 0 }, look = { id: null, x: 0, y: 0 }, STICK = 54;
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
$('#drop').addEventListener('pointerdown', e => { if (paused || mode !== 'play') return; e.preventDefault(); $('#drop').animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], 180); sim.drop(); });
$('#jump').addEventListener('pointerdown', e => { if (paused || mode !== 'play') return; e.preventDefault(); jumpId = e.pointerId; $('#jump').classList.add('on'); sim.press(); });
addEventListener('keydown', e => {
  const go2 = e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter'; if (e.ctrlKey || e.metaKey || e.altKey || (!go2 && !KEY[e.code] && !DROP.has(e.code))) return;
  if (go2 && !e.repeat && e.target.closest?.('button,a')) return; e.preventDefault(); if (e.repeat) return;   // ボタンの上では、ブラウザ標準の「押す」にまかせる
  if (paused) { resume(); if (go2) return; } if (KEY[e.code]) keys.add(e.code); else if (DROP.has(e.code)) { if (mode === 'play') sim.drop(); } else if (mode === 'title') start(); else if (mode === 'play' && e.code === 'Space') sim.press();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') sim.release(); wake(); });
for (const n of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick', 'dragstart']) addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('pagehide', () => save(true)); addEventListener('blur', () => letGo(true)); addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(true); letGo(); if (mode === 'play') { paused = true; $('#pause').hidden = false; } Snd.suspend(); } else wake(); });

/* --- 起きたことに、音・光・動きを付ける --- */
const SOLID = { block: 'wood', stump: 'wood', log: 'wood', plank: 'wood', pier: 'wood', lift: 'wood', hut: 'wood', ice: 'stone', igloo: 'stone', tower: 'stone', 'switch': 'stone', plaza: 'stone', altar: 'stone', rock: 'stone', stone: 'stone', islet: 'stone' };
const footing = () => sim.wet ? 'water' : SOLID[sim.on && sim.on.kind] || 'grass';
function events() {
  for (const e of sim.ev.splice(0)) {
    if (e.type === 'jump') { motion.jumped(); Snd.play('jump'); if (sim.wet) FX.splash(sim.x, sim.z, 8, 0.8); else FX.dust(sim.x, sim.y - 0.1, sim.z, 4, 1.4); }
    else if (e.type === 'jump2') { motion.jumped(); Snd.play('jump2'); FX.puff(sim.x, sim.y, sim.z); twirl.t = 0; twirl.d = 0.36; }
    else if (e.type === 'dive') { Snd.play('dive'); twirl.t = 0; twirl.d = 0.24; }
    else if (e.type === 'boing') { motion.jumped(); Snd.play('boing'); FX.puff(sim.x, sim.y, sim.z); twirl.t = 0; twirl.d = 0.6; const q = stage.near(sim.x, sim.z).find(q => q.kind === 'tramp'); if (q) q.hit = clock; }
    else if (e.type === 'land' && e.slam && !sim.wet) { motion.landed(14); Snd.play('slam'); FX.slam(sim.x, sim.y, sim.z); }
    else if (e.type === 'dust') { hideGem('dust', e.q); FX.gem(e.q, DUSTY, 4); Snd.play('dust', e.n); save(); if (e.n < CONFIG.star.dust && e.n % 25 === 0) pop(`星屑 ${e.n}こ`, '', W / 2, H * 0.3); }
    else if (e.type === 'red') { hideGem('reds', e.q); FX.gem(e.q, REDDY, 7); Snd.play('red', e.n); save(); const [a, b] = screenOf(e.q.x, e.q.y + 1, e.q.z); pop(`赤い小星 ${e.n}/${sim.reds.length}`, 'red', clamp(a, 90, W - 90), clamp(b, 90, H - 60)); }
    else if (e.type === 'appear') { Snd.play('appear'); FX.star(e.q); pop('赤い台の上に 星が出た！', 'big', W / 2, H * 0.24); }
    else if (e.type === 'switch') { Snd.play('switch'); FX.star(e.q); tickAt = Math.ceil(sim.timer); pop(`${e.q.spec.sec}秒のうちに 星を取ろう！`, 'big', W / 2, H * 0.24); }
    else if (e.type === 'late') { Snd.play('late'); pop('時間ぎれ… スイッチで もう一度', 'big', W / 2, H * 0.24); }
    else if (e.type === 'warp') { travel(e.to, e.g); }
    else if (e.type === 'land') { motion.landed(e.v); const k = clamp(e.v / 11.5, 0.2, 1.2); if (e.v > 2) Snd.play('land', k); if (sim.wet) FX.splash(sim.x, sim.z, 10, k); else if (e.v > 5) FX.ring(sim.x, sim.y, sim.z, 9); else if (e.v > 2.5) FX.dust(sim.x, sim.y, sim.z, 3, 1.2); }
    else if (e.type === 'star') { const q = e.q; q.tg = clock; feelT = clock + CONFIG.face.star; FX.star(q); Snd.play('star', (e.total - 1) / (ALL - 1)); $('#count').animate([{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], 320); save(true); hud(); for (const e of document.querySelectorAll('.pop.note,.pop.near')) e.remove();
      if (e.total < ALL) { pop(`${e.total}個目！`, 'near', W / 2, H * 0.3); const n = sim.got, full = n === stage.stars.length, note = q.type === 'dust' ? `星屑${CONFIG.star.dust}こで 星と交換！` : full ? `${stage.def.name} ぜんぶ あつめた！` : { top: '頂上の星！', time: 'タイムアタック 成功！', red: '赤い小星の ごほうび！', hide: 'かくし星 はっけん！' }[q.type]; if (note) pop(note, 'note', W / 2, H * 0.3 + 44); } }
    else if (e.type === 'goal') { go('goal'); goalT = 0; letGo(); hud(); sim.aim = eye.yaw + eye.side; eye.goalPitch = 9 * RAD; Snd.music(false); Snd.play('goal'); pop(`${ALL}個 ぜんぶ あつめた！`, 'big clear', W / 2, H * 0.24); }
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
  let star = null, near = 7; if (mode === 'play') for (const q of sim.stars) { if (q.got || !q.show) continue; const d = Math.hypot(q.x - me.x, q.z - me.z), a = wrap(Math.atan2(q.x - me.x, q.z - me.z) - me.face); if (d < near && d > 0.4 && Math.abs(a) < 1.75) { near = d; star = { a, y: q.y - me.y }; } }
  const onLand = sim.grounded && !sim.on, e = 0.25, up = onLand ? (ground(me.x + s * e, me.z + c * e) - ground(me.x - s * e, me.z - c * e)) / (2 * e) : 0, left = onLand ? (ground(me.x + c * e, me.z - s * e) - ground(me.x - c * e, me.z + s * e)) / (2 * e) : 0;
  motion.update(dt, { turn, move: move > 1 ? 0 : move, speed: Math.hypot(sim.vx, sim.vz), slip: wrap(Math.atan2(sim.vx, sim.vz) - me.face), grounded: sim.grounded, vy: sim.vy, star, up, left, mode: mode === 'goal' || mode === 'result' ? 'party' : mode === 'play' ? 'play' : 'title' }, hero);
  if (mode === 'title') eye.yaw = HOME + Math.sin(clock * 0.22) * 0.13; else if (yawTo !== null) { const d = wrap(yawTo - eye.yaw); eye.yaw = wrap(eye.yaw + d * ease(5.5, dt)); if (Math.abs(d) < 0.01 || look.id !== null) yawTo = null; } eye.update(dt, { x: me.x, y: me.y, z: me.z, face: me.face, speed: fast(), grounded: sim.grounded });
  const [a, b] = layout(), g = ease(4, dt); scenic.x += (a - scenic.x) * g; scenic.y += (b - scenic.y) * g; if (mode === 'goal' && !warping && (goalT += dt) > CONFIG.goal.wait) travel('hub', null, finish); if (sim.timer > 0 && Math.ceil(sim.timer) < tickAt) { tickAt = Math.ceil(sim.timer); Snd.play('tick', tickAt <= 3); } if (dbg.each) dbg.each(dt);
}

/* --- 描く --- */
const HIDE = new T.Matrix4().makeScale(0, 0, 0);
function drawStars() {
  const left = [], up = [], list = sim.stars; starMesh.count = starSpot.count = Math.min(MAXSTAR, list.length); list.forEach((q, i) => {
    if (i >= MAXSTAR) return; let { x, z } = q, y = q.y + Math.sin(clock * 2 + i * 1.7) * 0.07, s = 1, a = clock * 1.7 + i * 1.3; const fresh = q.got && clock - q.tg < 0.6;
    if (q.got) { const u = (clock - q.tg) / 0.55, k = smooth(u * 1.8); if (!fresh) s = 0; else { x = mix(x, me.x, k); y = mix(y, me.y + 2.85, k); z = mix(z, me.z, k); a += u * 10; s = u < 0.35 ? 1 + u * 0.6 : 1.2 * (1 - smooth((u - 0.35) / 0.65)); } }   // 取った星は、頭の上でくるっと回って消える
    else if (!q.show) { s = 0; if (q.type !== 'dust') left.push(q); }
    else { left.push(q); if (q.type === 'red' || q.type === 'time') up.push(q); if (q.type === 'time' && sim.timer < 3 && clock * 6 % 1 < 0.35) s = 0.55; const p = (clock * 0.5 + i * 0.377) % 1, n = Math.floor(clock * 0.5 + i * 0.377); SP.put(x, y, z, 1.3 + 0.12 * Math.sin(clock * 3 + i), GLOW, 0.62, 7, 0, 0.7); if (p < 0.4) SP.put(x + Math.sin(n * 7 + i) * 0.45, y + 0.15 + Math.cos(n * 5 + i) * 0.35, z + Math.cos(n * 7 + i) * 0.45, 0.62 * Math.sin(p / 0.4 * PI), SPARK, 1, 5, 0, 0.9); }
    if (s > 0.001) starMesh.setMatrixAt(i, M4.compose(V1.set(x, y, z), Q1.setFromEuler(E1.set(0, a, 0)), V2.set(s, s, s))); else starMesh.setMatrixAt(i, HIDE); if (q.got || !q.show || q.spec.up || (q.spec.on && stage.byId[q.spec.on].spin)) starSpot.setMatrixAt(i, HIDE); else starSpot.setMatrixAt(i, M4.makeTranslation(x, q.base + 0.04, z));
  });
  starMesh.instanceMatrix.needsUpdate = starSpot.instanceMatrix.needsUpdate = true;
  // 光の柱: 出したばかりの星(赤・タイム)と、残りが少なくなったときの星。まだ出ていないタイムの星は、スイッチの場所を教える
  const beam = mode === 'play' ? [...up, ...(left.length <= CONFIG.star.beacon ? left.filter(q => !up.includes(q) && (q.show || q.type === 'time')) : [])] : []; beams.forEach((m, i) => { const q = beam[i], p = q && !q.show ? stage.byId.SW : q; m.visible = !!q; if (q) { m.position.set(p.x, q === p ? q.base : p.y1, p.z); m.material.uniforms.k.value = 0.85 + 0.15 * Math.sin(clock * 3 + i); } });
}
const twirl = { t: 9, d: 1 };                                // 2段ジャンプ・急降下・トランポリンで、くるっと1回まわる
function drawArea(dt) {
  const v = views[stage.id]; for (const [m, q] of v.movers) { m.position.set(q.x, q.y1, q.z); m.rotation.y = q.rot; } for (const q of v.tramps) { const t = clock - (q.hit ?? -9), k = t < 0.8 ? 1 - 0.55 * Math.cos(t * 24) * Math.exp(-t * 6) : 1; q.mesh.scale.set(1, k, 1); } if (v.button) v.button[0].position.y = v.button[1] - (sim.timer > 0 ? 0.13 : 0);
  if (sim.dropping && dt > 0) for (let i = 0; i < 2; i++) spray({ k: 0, x: me.x + R(-0.3, 0.3), y: me.y + R(0.6, 1.8), z: me.z + R(-0.3, 0.3), life: 0.28, s: 0.16, gr: 0.6, c: SPARK, a: 0.5 });
  drawWave(dt); snowfall(); fireworks(dt);
}
function draw(dt) {
  U.uTime.value = clock % 3600; U.uBlob.value.set(me.x, me.z, me.y, hero ? 0.95 : 0); U.uWade.value = sim.wet && Math.hypot(sim.vx, sim.vz) >= 0 ? 1 : 0; rig.position.set(me.x, me.y, me.z); twirl.t += dt; rig.rotation.y = me.face + motion.spin + (twirl.t < twirl.d ? smooth(twirl.t / twirl.d) * TAU : 0); rig.visible = !eye.hide;
  SP.begin(); drawStars(); drawArea(dt); drawBits(dt); SP.end(); flies(clock); clouds.rotation.y = clock * 0.004;
  const n = smooth((eye.len - 1) / 1.6), hy = me.y + BODY.head; cam.position.set(eye.x, eye.y, eye.z); cam.up.set(0, 1, 0); cam.lookAt(mix(me.x, eye.fx, n), mix(hy, eye.fy + BODY.head, n), mix(me.z, eye.fz, n)); cam.setViewOffset(W, H, scenic.x * W, scenic.y * H, W, H); sky.position.copy(cam.position);
  r.render(scene, cam);
}

/* --- 重いときの自動軽量化: 解像度を2段 → 草と毛を半分 → もう1段、解像度。もう下げられない解像度の段は飛ばして、すぐ次へ進む --- */
let qT = 0, qN = 0, fur = null;
function adapt(raw) { if (raw > 0.25) return; qT += raw; if (++qN < 90) return; const fps = qN / qT; qT = qN = 0; if (fps <= CONFIG.render.lightBelow) degrade(); }
function degrade() { if (quality > 3) return; quality++; if (quality < 3) { if (pr <= 1) return degrade(); pr = Math.max(1, pr * 0.75); resizeOnly(); } else if (quality === 3) { for (const k in views) if (views[k].grass) views[k].grass.mesh.count = views[k].grass.full >> 1; thin(true); } else { pr = Math.max(0.75, pr * 0.8); resizeOnly(); } }
const resizeOnly = () => { r.setPixelRatio(pr); r.setSize(W, H, false); };
const sameVerts = (g, index) => { const n = new T.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); for (const k in g.morphAttributes) n.morphAttributes[k] = g.morphAttributes[k]; n.morphTargetsRelative = g.morphTargetsRelative; n.setIndex(new T.BufferAttribute(index, 1)); return n; };
function prepareThin(root) { root.traverse(o => { if (o.name !== 'FurStrands' || !o.geometry) return; const a = o.geometry.index.array, b = new Uint32Array(Math.floor(a.length / 18) * 9); for (let i = 0; i < b.length / 9; i++) b.set(a.subarray(i * 18, i * 18 + 9), i * 9); fur = { mesh: o, full: o.geometry, thin: sameVerts(o.geometry, b) }; }); }   // 毛を1本おきにしたデータは準備中に作っておき、差し替えるだけにする
function thin(on) { if (fur) fur.mesh.geometry = on ? fur.thin : fur.full; }

let prev = 0;
function loop(ms) {
  const raw = Math.min(1, (ms - prev) / 1000), dt = Math.min(0.05, raw); prev = ms; if (mode === 'loading') { if (!busy) draw(0); return; }
  if (!paused && dt > 0) { for (let i = 0; i < dbg.turbo; i++) advance(dt); if (mode === 'play') hud(); if (!document.hidden && !warping) adapt(raw); }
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
  FX.star({ x: me.x, y: me.y + 1, z: me.z }); FX.slam(me.x, me.y, me.z); FX.gem(me, DUSTY, 4); FX.puff(me.x, me.y, me.z); FX.ring(me.x, me.y, me.z, 9); FX.dust(me.x, me.y, me.z, 5, 1); FX.splash(me.x, me.z, 5); FX.leaf(me.x, me.y + 2, me.z); FX.party(me.x, me.y, me.z, 20); for (const m of beams) m.visible = true; for (let i = 0; i < 3; i++) { SP.begin(); drawBits(0.03); SP.end(); wave.mesh.visible = true; for (const m of [starMesh, starSpot, gems.dust, gems.reds]) { m.count = 1; m.setMatrixAt(0, M4.makeTranslation(me.x, me.y + 1, me.z)); m.instanceMatrix.needsUpdate = true; } r.render(scene, cam); flush(); await next(); subStep(); } bits.length = 0; wave.t = 9; layGems(); tick();
  // 3. 自動軽量化で使う「毛を減らした体」
  thin(true); draw(0); flush(); thin(false); draw(0); tick(9); await next();
  // 4. 広場を走り回る計算とカメラ(見えない所で30秒ぶん)
  { const s = createSim(stage), c = createCamera(stage); s.begin(); for (let i = 0; i < 1800; i++) { const a = i * 0.011; s.in.x = Math.sin(a); s.in.z = -Math.cos(a * 0.7); if (i % 50 === 0) s.press(); if (i % 50 === 20) s.release(); if (i % 50 === 24) s.press(); if (i % 100 === 40) s.drop(); s.leaving = false; s.ev.length = 0; s.step(); s.step(); if (i % 3 === 0) c.update(1 / 60, { x: s.x, y: s.y, z: s.z, face: s.face, speed: 0.8, grounded: s.grounded }); if (i % 200 === 199) { c.drag(1, 0.1); await next(); subStep(); } } } tick();
  // 5. 音と、画面の文字
  await Snd.warm(); await Snd.warm(['step'], 'wood'); tick(); for (const e of parts) e.classList.add('warm'); $('#result').hidden = false; for (const c of ['', 'near', 'big', 'note', 'red', 'big clear']) pop('ぜんぶ あつめた！ 0123456789個目 星屑を', c, W / 2, H / 2); await next(); await next(); await next(); $('#pops').textContent = ''; $('#result').hidden = true; for (const e of parts) e.classList.remove('warm'); tick();
  await Promise.race([tune, new Promise(ok => setTimeout(ok, 6000))]); tick();
  sim = real; sim.ev.length = 0; motion.reset(); hero.set(FACE.idle); hero.k = 1; hero.w = {}; for (let i = 0; i < 40; i++) motion.update(1 / 60, { turn: 0, move: 0, speed: 0, slip: 0, grounded: true, vy: 0, star: null, up: 0, left: 0, mode: 'title' }, hero); motion.t = 0; motion.steps.length = 0; hudWas = ''; hud(); qN = qT = 0; busy = false; draw(0); await next(); stats.warmMs = performance.now() - t0;
}
document.body.classList.toggle('touch', mobile); $('#all').textContent = ALL; progUI(); go('loading'); resize(); eye.goalPitch = 7 * RAD; eye.snap(me, HOME); r.setAnimationLoop(loop);
(async () => {
  try {
    const t0 = performance.now(); load.since = load.recAt = LOAD.awake(); load.build = (t0 - T0) / 1000; load.song = 1 + 0.5 * load.build; { const q = performance.getEntriesByType('resource').filter(e => e.encodedBodySize), s = Math.max(...q.map(e => e.responseEnd)) - Math.min(...q.map(e => e.responseStart)); if (q.length > 2) load.net = Math.min(60, 0.3 + s / 1000 * 4.3e6 / q.reduce((a, e) => a + e.encodedBodySize, 0)); }   // モデル(圧縮されて約4.3MB)の待ち時間を、先に届いたファイルの速さから見積もる
    LOAD.left = timeLeft; requestAnimationFrame(() => setTimeout(() => { load.pic = (performance.now() - t0) / 1000; }, 0));
    const tune = Snd.record(), buf = await loadGLB(); stats.bytes = buf.byteLength; nextStep(); await MeshoptDecoder.ready;
    const root = await new Promise((ok, ng) => new T.GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(buf, '', g => ok(g.scene), ng)); nextStep(); LOAD.word('じゅんび中…'); tilt.add(root); hero = new Shiro(root); await warmup(tune); await LOAD.finish();
    go('title'); LOAD.say(startWord()); $('#start').disabled = false; $('#start').classList.add('ready');
  } catch (e) { console.error(e); busy = false; go('loading'); LOAD.say('シロを読み込めませんでした'); $('#how').textContent = String(e.message || e); }
})();
window.SHIRO_ACTION = { CONFIG, STAGE, STAGES, AREAS, BODY, FACE, ALL, prog, views, travel, save, theme, motion, get stage() { return stage; }, get eye() { return eye; }, get warping() { return warping; }, get look() { return lookNow; }, show36, Snd, stats, dbg, r, scene, cam, U, bits, FX, me, scenic, rig, tilt, starMesh, degrade, start, advance, draw, screenOf, ground, wrap, heading, loop, get sim() { return sim; }, get mode() { return mode; }, get paused() { return paused; }, get hero() { return hero; }, get quality() { return quality; }, get clock() { return clock; }, get info() { return r.info; } };
})();
