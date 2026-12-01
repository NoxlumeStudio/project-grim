export const BODY = { width: 22, height: 38 };
export const PHYSICS = { hz: 120, gravity: 1250, impulse: 440, fallLimit: -112 };
export const SPAWN = 0;

const enemies = {
  mummy: ['古代のミイラ', '#dcc69d', 'wrap'],
  soldier: ['骸骨兵士', '#e5dfc9', 'bone'],
  pharaoh: ['怒れるファラオ', '#e8b652', 'crown'],
  spear: ['古代の槍兵', '#95c49a', 'bone'],
  mask: ['仮面の戦士', '#e88c71', 'mask'],
  shaman: ['神殿の呪術師', '#b7adf4', 'hood'],
  guardian: ['神殿の守護者', '#98c9b9', 'mask'],
  knight: ['重装甲の骸骨騎士', '#abbce0', 'helm'],
  headless: ['首なし騎士', '#baa0d2', 'headless'],
  captain: ['骸骨船長', '#e5a383', 'pirate'],
  pirate: ['片腕の海賊', '#d3c180', 'pirate'],
  gunner: ['骸骨砲手', '#b2ceac', 'bone'],
  navigator: ['亡霊航海士', '#9bd3df', 'hood'],
  sailor: ['骸骨船員', '#e7d0a7', 'bone'],
  jiangshi: ['キョンシー', '#b5a9de', 'talisman'],
  general: ['死者の武将', '#e68c75', 'helm'],
  emperor: ['怒れる皇帝', '#efbf58', 'crown'],
  viking: ['骸骨ヴァイキング', '#bdd6e7', 'horn'],
  warrior: ['不死の戦士', '#9abeed', 'helm'],
  priest: ['亡霊の祭司', '#bdd0fa', 'hood'],
  chief: ['死者の族長', '#9dd6e5', 'horn'],
  mage: ['死者の魔術師', '#c499f7', 'hood'],
  executioner: ['骸骨の死刑執行人', '#dea98d', 'helm'],
  keeper: ['冥界の番人', '#ec8169', 'mask'],
  king: ['冥界の王', '#ffc16b', 'crown'],
};

const JUMP_TOP = 122;

const chapters = [
  // =========================================================================
  // STAGE 1: ファラオの地下墓室 [Ver.4.0] (死者3体, HP 2・1・1 = 計4)
  // STAGE 4の成功構造（前衛の高HPボスが通常回避で生き残り、意識的な攻撃操作で仕留める駆け引き）を応用。
  // 冒頭2秒で一斉ジャンプ攻撃を体験し、早跳び/遅跳び、跳ばずに崩す石床、見送り判断、終盤トドメへ繋ぐ。
  // =========================================================================
  {
    name: 'ファラオの地下墓室',
    loot: '呪われた黄金のスカラベ',
    speed: 300,
    seconds: 23.6,
    color: ['#151626', '#234341', '#e4bc64', '#3a6960'],
    theme: 'tomb',
    lane: 416,
    cast: [
      ['pharaoh', 76, 2],
      ['mummy', 146, 1],
      ['soldier', 218, 1],
    ],
    intro: '金のスカラベをつかんだ。怒れるファラオが先頭に立ち、衛兵たちと猛追してくる。',
    course: [
      // 1) 冒頭2秒「純粋な一斉ジャンプ攻撃」: 足元は完全に安全。跳ぶだけでミイラ＆兵士を撃破、ファラオHP2→1！
      [2.20, 'snipeRoof', { near: 70, far: 226, kind: 'roof', widthPad: 28, cue: true }],
      // 2) 高速で転がる大岩（早跳びvs遅跳び＋分断）:
      //    通常の回避ジャンプ(遅跳び)だとファラオ達も一緒に跳び越して助かる。早跳びするとファラオは越えつつ後続2体を粉砕！
      [5.10, 'roller', { style: 'boulder', vx: -300, radius: 14, lead: 1.15, pierce: true, cue: -0.42, survivalCue: -0.16 }],
      // 3) 崩れる石床（跳ばずに駆ける駆け引き）:
      //    跳ばずに走れば床が崩れて後続を一網打尽＆ファラオに1ダメージ（HP2なら霊体復帰して追跡続行！）。跳ぶと全員助けてしまう。
      [8.05, 'collapse', { width: 108, delay: 0.39, style: 'stone' }],
      // 4) 高空の壁面の矢＋天井トゲ（見送り判断）:
      //    天井トゲに釣られて跳ぶとグリムが高空の矢に直撃して即死。走ってくぐれば安全（通過直後の後追い狙撃も可能）。
      [11.00, 'shot', { style: 'arrow', y: 56, height: 14, width: 38, vx: -260, lead: 1.12, pierce: true }],
      [10.74, 'roofAt', { near: 70, far: 226, kind: 'roof' }],
      // 5) 頭上回転刃のベト罠（明確な見送り判断：跳ぶとグリム即死）
      [13.70, 'vetoSnipe', { near: 70, far: 226 }],
      // 6) 低空の矢＋落とし穴の疾走連係（生存ジャンプが前衛ファラオを助けてしまう！）
      [16.05, 'shot', { style: 'arrow', y: 14, height: 12, width: 34, vx: -300, lead: 1.08, pierce: true, cue: -0.22, survivalCue: -0.18 }],
      [17.75, 'pit', { width: 58, kind: 'pit', cue: -0.10, survivalCue: -0.10 }],
      // 7) 転がる大岩＋手前の固定天井トゲ（空間パズル型・早跳びコンボ vs 通常回避）:
      //    早跳びで岩を越えながらファラオを天井トゲへ叩き込む！通常の遅跳びだとファラオはトゲを抜けて岩も跳び越して生存。
      [19.95, 'roller', { style: 'boulder', vx: -300, radius: 14, lead: 1.15, pierce: true, cue: -0.44, survivalCue: -0.16 }],
      [19.51, 'roofAt', { near: 70, far: 156, kind: 'roof' }],
      // 8) 終盤「純粋なトドメの一斉ジャンプ」: 生存優先で残ったHP1のファラオを意識的な1跳びで撃退！
      [21.85, 'snipeRoof', { near: 68, far: 228, kind: 'roof', widthPad: 28, cue: true }],
    ],
  },

  // =========================================================================
  // STAGE 2: 呪われた密林神殿 (死者4体, HP 1・1・1・2 = 計5)
  // 特徴: 食虫植物、非貫通毒矢による盾と分断、振り子斧、時間差落石、守護者(HP2)の狙い撃ち
  // =========================================================================
  {
    name: '呪われた密林神殿',
    loot: '翡翠の偶像',
    speed: 300,
    seconds: 23.8,
    color: ['#101d1b', '#284839', '#a8d889', '#476746'],
    theme: 'jungle',
    lane: 430,
    cast: [
      ['spear', 58, 1],
      ['mask', 118, 1],
      ['shaman', 184, 1],
      ['guardian', 258, 2],
    ],
    intro: '苔を払って翡翠の偶像を抱えると、蔓の奥で仮面と守護者が一斉に振り返った。',
    course: [
      // 1) 開閉する食虫植物（グリム通過時はつぼみ、後続の仮面のみ狙う短い開閉。跳ぶと助けてしまう）
      [2.20, 'chomp', { width: 36, activeOffset: 0.40, duration: 0.24, period: 290 }],
      // 2) 非貫通の低空毒矢 + 天井トゲ（手前の槍兵を天井へ飛ばしつつ、早跳びで後ろの守護者へ毒矢を通す分断！）
      [4.85, 'shot', { style: 'poisonArrow', y: 16, height: 12, width: 32, vx: -225, lead: 1.12, pierce: false, cue: -0.32, survivalCue: -0.16 }],
      [4.53, 'roofAt', { near: 56, far: 124, kind: 'roof', activeTicks: 24 }],
      // 3) 振り子斧（グリム通過時は前方高空、0.85s後に最下点を通過し後衛を薙ぐ）
      [7.45, 'pendulum', { style: 'axe', length: 126, pivotY: 160, maxAngle: 1.04, period: 280, hitOffset: 0.85 }],
      // 4) 時間差の落石（グリムは走って抜け、後方の呪術師へ落下）
      [10.05, 'drop', { style: 'rock', targetGap: 184, hitSec: 10.05, width: 30, height: 30, gravity: 780 }],
      // 5) 見送り判断（グリム頭上に高空毒矢が飛来。守護者上のトゲに釣られて跳ぶとグリム即死！）
      [12.35, 'shot', { style: 'poisonArrow', y: 60, height: 12, width: 32, vx: -240, lead: 1.10, pierce: true }],
      [12.35, 'roofAt', { near: 176, far: 266, kind: 'roof' }],
      // 6) 地面のトゲ + 守護者用天井（早跳びで守護者に天井ヒット、遅跳び＝生存優先だと空振り）
      [14.80, 'spike', { width: 28, cue: -0.28, survivalCue: -0.10 }],
      [14.52, 'roofAt', { near: 238, far: 278, kind: 'roof', activeTicks: 24 }],
      // 7) 落とし穴 + 槍兵の生存（遅跳びだと槍兵も飛び越す）
      [17.25, 'pit', { width: 64, kind: 'pit', cue: -0.06 }],
      // 8) 密林の食虫植物（今度はグリム前で作動するため跳んで回避＋後ろを天井へ）
      [19.85, 'chomp', { width: 38, activeOffset: -0.06, duration: 0.36, period: 260, cue: -0.26, survivalCue: -0.20 }],
      [19.59, 'roofAt', { near: 178, far: 270, kind: 'roof', activeTicks: 26 }],
      // 9) 終盤の純粋スナイプ（残った守護者・槍兵を確実に仕留める）
      [22.00, 'snipeRoof', { near: 54, far: 266, kind: 'roof', widthPad: 24, cue: true }],
    ],
  },

  // =========================================================================
  // STAGE 3: 中世の地下納骨堂 (死者2体, HP 3・3 = 計6)
  // 特徴: 死者2体だが合計HP6。生存優先では確実にHPが残り、複数の攻撃ジャンプと早跳び判断が必須。STAGE 2より高難度。
  // =========================================================================
  {
    name: '中世の地下納骨堂',
    loot: '騎士の聖杯',
    speed: 308,
    seconds: 25.8,
    color: ['#181521', '#342a44', '#d4a2d5', '#534262'],
    theme: 'crypt',
    lane: 416,
    cast: [
      ['knight', 64, 3],
      ['headless', 156, 3],
    ],
    intro: '宝石の聖杯を抜き取ると、重装甲の騎士と首なし騎士が執念深く迫ってきた。',
    course: [
      // 1) 跳ねる鉄球（第1波: lead=1.50s -> グリム頭上を大アーチで通過、後ろの首なし騎士に着弾！）
      [2.65, 'bounce', { style: 'ironBall', vx: -175, vy0: 420, y: 0, gravity: 840, restitution: 0.92, maxBounces: 5, radius: 14, lead: 1.50, pierce: true }],
      // 2) 狭い通路の頭上回転刃（グリム足元は安全！純粋な攻撃ジャンプで騎士2体を同時に削る）
      [5.10, 'snipeRoof', { near: 62, far: 162, kind: 'blade', moveX: 14, widthPad: 24, cue: true }],
      // 3) 飛来する斧（低空・貫通）: 早跳びで後ろの首なし騎士が直撃！遅跳び（生存優先）だと2体とも跳び越す
      [7.75, 'shot', { style: 'axe', y: 16, height: 18, width: 28, vx: -225, lead: 1.15, pierce: true, cue: -0.36, survivalCue: -0.16 }],
      // 4) 見送り判断（高空の斧がグリム頭上を通過。回転刃に釣られて跳ぶとグリム即死！）
      [10.05, 'shot', { style: 'axe', y: 60, height: 18, width: 28, vx: -245, lead: 1.10, pierce: true }],
      [10.05, 'roofAt', { near: 60, far: 166, kind: 'blade' }],
      // 5) 崩れる石床（跳ばずに走って崩落させ、後衛の首なし騎士を落とす！前衛の骸骨騎士はギリギリ渡り切る）
      [12.35, 'collapse', { width: 96, delay: 0.52, style: 'stone' }],
      // 6) 周期的な地面の槍 + 頭上回転刃（早跳びなら骸骨騎士に回転刃ヒット、遅跳び＝生存優先だと空振り！）
      [15.20, 'pulse', { width: 40, activeOffset: -0.12, duration: 0.38, period: 220, cue: -0.26, survivalCue: -0.06 }],
      [14.94, 'roofAt', { near: 62, far: 164, kind: 'blade', activeTicks: 18 }],
      // 7) 振り子斧（グリムと前衛が抜けた後、0.64s後に最下点を通過し首なし騎士を狙う）
      [17.85, 'pendulum', { style: 'axe', length: 126, pivotY: 160, maxAngle: 1.04, period: 260, hitOffset: 0.64 }],
      // 8) 跳ねる鉄球（第2波: lead=1.00sでグリム足元に着弾！早跳びで回避＋後続ヒット、遅跳びは生存のみ）
      [20.45, 'bounce', { style: 'ironBall', vx: -180, vy0: 420, y: 0, gravity: 840, restitution: 0.90, maxBounces: 5, radius: 14, lead: 1.00, pierce: true, cue: -0.32, survivalCue: -0.16 }],
      // 9) 低い障害物（生存ジャンプでは騎士も越えてしまう）＋ 直後の純粋スナイプでHP3の2体を完全撃破！
      [22.75, 'low', { width: 32, cue: -0.18 }],
      [24.25, 'snipeRoof', { near: 62, far: 164, kind: 'blade', widthPad: 22, cue: true }],
    ],
  },

  // =========================================================================
  // STAGE 4: 海賊たちの船墓場 (死者6体, HP 2・1・1・1・1・1 = 計7)
  // 特徴: 樽と崩れる甲板で集団を一網打尽にする爽快感＋HP2の船長を後半の純粋スナイプで仕留める！
  // =========================================================================
  {
    name: '海賊たちの船墓場',
    loot: '黄金の王冠',
    speed: 314,
    seconds: 25.4,
    color: ['#111b26', '#2c4856', '#efba81', '#68514a'],
    theme: 'wreck',
    lane: 486,
    cast: [
      ['captain', 58, 2],
      ['pirate', 108, 1],
      ['gunner', 160, 1],
      ['navigator', 216, 1],
      ['sailor', 274, 1],
      ['sailor', 332, 1],
    ],
    intro: '難破船の王冠を被った途端、骸骨船長が総員に追撃を命じた。',
    course: [
      // 1) 前方から転がる大樽（貫通！早跳びで後ろの海賊団をまとめてなぎ倒すボーリング爽快感）
      [2.60, 'roller', { style: 'barrel', vx: -170, radius: 15, lead: 1.20, pierce: true, cue: -0.34, survivalCue: -0.18 }],
      // 2) 崩れる甲板（跳ばずに走り抜けて甲板を落とし、海賊団を一気に海へ叩き落とす！船長はHP2→1で霊体復帰）
      [5.55, 'collapse', { width: 122, delay: 0.41, style: 'deck' }],
      // 3) 振り子状の船具（グリム通過時は前方高空、0.70s後に最下点＝後続の生き残りを薙ぐ。船長は手前で通過）
      [8.65, 'pendulum', { style: 'rigging', length: 126, pivotY: 160, maxAngle: 1.04, period: 260, hitOffset: 0.70 }],
      // 4) 高空砲弾（グリムは走ってくぐる）＋ 抜けた直後の純粋スナイプでHP2の船長へトドメ！
      [11.15, 'shot', { style: 'cannonball', y: 60, height: 22, width: 22, vx: -250, lead: 1.12, pierce: true }],
      [11.60, 'snipeRoof', { near: 54, far: 185, kind: 'roof', widthPad: 20, cue: true }],
      // 5) 放物線の跳ねる砲弾（lead=1.50s -> グリム頭上を大アーチで通過！跳ぶと被弾、走れば安全）
      [14.45, 'bounce', { style: 'cannonball', vx: -190, vy0: 420, y: 0, gravity: 840, restitution: 0.88, maxBounces: 5, radius: 13, lead: 1.50, pierce: true }],
      // 6) 見送り判断（グリム頭上に回転刃）
      [17.15, 'vetoSnipe', { near: 54, far: 280 }],
      // 7) 落とし穴（グリムは跳んで越える。手前の船長はグリムと一緒に跳び越す！）
      [19.65, 'pit', { width: 64, kind: 'deck', cue: -0.06 }],
      // 8) 転がる樽 + 船長用スナイプ回転刃（早跳びで船長に回転刃ヒット、遅跳びでは船長が生き残る！）
      [22.45, 'roller', { style: 'barrel', vx: -175, radius: 15, lead: 1.18, pierce: true, cue: -0.32, survivalCue: -0.18 }],
      [22.13, 'roofAt', { near: 54, far: 120, kind: 'blade', activeTicks: 18 }],
    ],
  },

  // =========================================================================
  // STAGE 5: 東洋の皇帝陵 (死者3体, HP 2・3・3 = 計8)
  // 特徴: 死者3体だが高HP＆生存と攻撃の競合が激しい。STAGE 4より高難度。
  // 生存優先ではキョンシー・武将・皇帝のHPが確実に残る。
  // =========================================================================
  {
    name: '東洋の皇帝陵',
    loot: '皇帝の翡翠の玉璽',
    speed: 320,
    seconds: 28.0,
    color: ['#22171c', '#573238', '#edc283', '#86443f'],
    theme: 'palace',
    lane: 442,
    cast: [
      ['jiangshi', 62, 2],
      ['general', 134, 3],
      ['emperor', 216, 3],
    ],
    intro: '玉璽を宝袋へ入れた。赤い柱の向こうで皇帝が静かに目を開けた。',
    course: [
      // 1) 水平に飛来する槍（貫通・低空: 早跳びで武将と皇帝を貫通！遅跳びだと全員助かる）
      [2.50, 'shot', { style: 'spear', y: 17, height: 12, width: 48, vx: -250, lead: 1.10, pierce: true, cue: -0.36, survivalCue: -0.18 }],
      // 2) 矢の連続発射（高空→低空の2連射！1発目は走ってくぐり、2発目を早跳びで皇帝へ叩き込む）
      [5.20, 'shot', { style: 'arrow', y: 60, height: 12, width: 34, vx: -250, lead: 1.08, pierce: false }],
      [5.80, 'shot', { style: 'arrow', y: 16, height: 12, width: 34, vx: -250, lead: 1.08, pierce: true, cue: -0.34, survivalCue: -0.18 }],
      // 3) 落下する石像（皇帝の進路へ落下。グリムは走って抜ける）
      [8.55, 'drop', { style: 'statue', targetGap: 216, hitSec: 8.55, width: 32, height: 42, gravity: 820 }],
      // 4) 見送り判断（高空の槍がグリム頭上を通過。回転刃に釣られて跳ぶとグリム即死！）
      [11.05, 'shot', { style: 'spear', y: 60, height: 12, width: 48, vx: -265, lead: 1.06, pierce: true }],
      [11.05, 'roofAt', { near: 58, far: 224, kind: 'blade' }],
      // 5) 周期的な地面の槍 + 往復回転刃（早跳びでトリオを削る、遅跳びでは空振り）
      [13.80, 'pulse', { width: 40, activeOffset: -0.12, duration: 0.36, period: 210, cue: -0.26, survivalCue: -0.06 }],
      [13.54, 'roofAt', { near: 60, far: 226, kind: 'blade', moveX: 16, activeTicks: 22 }],
      // 6) 崩れる石床（跳ばずに走り抜けてトリオ全員に1ダメージ！）
      [16.65, 'collapse', { width: 118, delay: 0.38, style: 'stone' }],
      // 7) 純粋スナイプ（キョンシー・武将・皇帝のHPを削る攻撃ジャンプ）
      [19.65, 'snipeRoof', { near: 58, far: 224, kind: 'blade', widthPad: 22, cue: true }],
      // 8) 周期的な槍 + 落下する石像（武将への追撃）
      [22.15, 'pulse', { width: 40, activeOffset: -0.12, duration: 0.38, period: 210, cue: -0.22, survivalCue: -0.08 }],
      [22.70, 'drop', { style: 'statue', targetGap: 134, hitSec: 22.70, width: 32, height: 42, gravity: 840 }],
      // 9) 最終波: 水平の槍 + 純粋スナイプ（高HPトリオへトドメ！）
      [25.20, 'shot', { style: 'spear', y: 17, height: 12, width: 48, vx: -255, lead: 1.08, pierce: true, cue: -0.30, survivalCue: -0.18 }],
      [24.90, 'roofAt', { near: 58, far: 224, kind: 'roof', activeTicks: 20 }],
      [26.65, 'snipeRoof', { near: 58, far: 224, kind: 'blade', widthPad: 22, cue: true }],
    ],
  },

  // =========================================================================
  // STAGE 6: 凍りついた古代墳墓 (死者5体, HP 1・1・2・2・3 = 計9)
  // 特徴: 氷柱の雨、転がる雪玉、崩れる氷床、段差＋バネ床による空中分離
  // =========================================================================
  {
    name: '凍りついた古代墳墓',
    loot: '伝説の青い宝石',
    speed: 326,
    seconds: 28.6,
    color: ['#101a2c', '#264861', '#a8d9f3', '#446e86'],
    theme: 'ice',
    lane: 472,
    cast: [
      ['viking', 58, 1],
      ['viking', 110, 1],
      ['warrior', 168, 2],
      ['priest', 230, 2],
      ['chief', 294, 3],
    ],
    intro: '船葬の宝石を氷から抜くと、凍っていたヴァイキングと族長が唸りを上げた。',
    course: [
      // 1) 転がる巨大雪玉（早跳びvs遅跳び: 遅跳び＝生存優先だと全員跳び越して生存！早跳びで後続3体へ大打撃）
      [2.50, 'roller', { style: 'snowball', vx: -360, radius: 14, lead: 1.05, pierce: true, cue: -0.36, survivalCue: -0.11 }],
      // 2) 崩れる氷床（跳ばずに駆け抜けて氷を割り、5体まとめて1ダメージ！）
      [5.50, 'collapse', { width: 124, delay: 0.40, style: 'ice' }],
      // 3) 氷柱の雨（戦士へ落下）
      [8.90, 'drop', { style: 'icicle', targetGap: 168, hitSec: 8.90, width: 22, height: 42, gravity: 840 }],
      // 4) 段差の上昇と下降（明確な発光エッジ！降りた後に空中状態が分離する）
      [11.35, 'step', { heightDelta: 26, cue: -0.22 }],
      [13.05, 'dropStep', {}],
      // 段差落ちの十分な先で純粋スナイプ（生存優先では跳ばないため戦士・祭司・族長が残る！）
      [14.75, 'snipeRoof', { near: 56, far: 304, kind: 'roof', widthPad: 22, cue: true }],
      // 5) バネ床（グリムと死者の空中タイミングを分離！着地後に低空の氷の矢が飛来）
      [17.15, 'spring', { width: 34, impulse: 460 }],
      [18.25, 'shot', { style: 'arrow', y: 12, height: 10, width: 34, vx: -360, lead: 1.02, pierce: false, cue: -0.24, survivalCue: -0.16 }],
      // 6) 見送り判断（頭上の回転刃でグリムを牽制）
      [21.05, 'vetoSnipe', { near: 54, far: 302 }],
      // 7) 転がる雪玉 + 戦士＆族長スナイプ
      [23.75, 'roller', { style: 'snowball', vx: -360, radius: 14, lead: 1.05, pierce: true, cue: -0.36, survivalCue: -0.11 }],
      [23.39, 'roofAt', { near: 156, far: 304, kind: 'roof', activeTicks: 18 }],
      // 8) 終盤の純粋スナイプ（族長・戦士の残りHPを確実に仕留める攻撃ジャンプ）+ 氷柱
      [26.25, 'snipeRoof', { near: 54, far: 304, kind: 'roof', widthPad: 22, cue: true }],
      [27.20, 'drop', { style: 'icicle', targetGap: 110, hitSec: 27.20, width: 24, height: 44, gravity: 860 }],
    ],
  },

  // =========================================================================
  // STAGE 7: 冥界の王墓 (死者4体, HP 2・2・3・3 = 計10)
  // 特徴: 火の玉、放物線溶岩弾、落下する炎、噴き上がる火柱、巨大鉄球の高難度連打
  // =========================================================================
  {
    name: '冥界の王墓',
    loot: '黒曜石の秘宝',
    speed: 340,
    seconds: 30.0,
    color: ['#21151d', '#4c2930', '#f7a363', '#663c43'],
    theme: 'lava',
    lane: 468,
    cast: [
      ['mage', 62, 2],
      ['executioner', 130, 2],
      ['keeper', 200, 3],
      ['king', 276, 3],
    ],
    intro: '黒曜石を手にしたグリムの足元で溶岩がうなりを上げ、冥界の王が立ち上がった。',
    course: [
      // 1) 水平に飛来する火の玉（低空・貫通: 早跳びで番人と王へ通す、遅跳びでは全員助かる）
      [2.40, 'shot', { style: 'fireball', y: 16, height: 20, width: 28, vx: -250, lead: 1.08, pierce: true, cue: -0.36, survivalCue: -0.18 }],
      // 2) 噴き上がる火柱（グリム通過後、後衛の番人・王の進路で噴火）
      [4.95, 'flame', { width: 38, activeOffset: 0.56, duration: 0.44, period: 280 }],
      // 3) 放物線を描く溶岩弾（lead=1.50s: グリム頭上を大アーチで越え、後続へバウンド！）
      [7.75, 'bounce', { style: 'lavaBall', vx: -200, vy0: 420, y: 0, gravity: 840, restitution: 0.88, maxBounces: 5, radius: 13, lead: 1.50, pierce: true }],
      // 4) 落下する炎（王の進路へ落下）
      [10.45, 'drop', { style: 'ember', targetGap: 276, hitSec: 10.45, width: 28, height: 34, gravity: 860 }],
      // 5) 高空の火の玉（ベト競合: 死者の上に回転刃があるが、グリム頭上に火の玉！）
      [12.80, 'shot', { style: 'fireball', y: 60, height: 20, width: 28, vx: -270, lead: 1.05, pierce: true }],
      [12.80, 'roofAt', { near: 58, far: 284, kind: 'blade' }],
      // 6) 巨大鉄球（転がる障害物・貫通）+ 頭上の回転刃（早跳びで多段削り！遅跳びだと空振り）
      [15.45, 'roller', { style: 'ironBall', vx: -195, radius: 16, lead: 1.14, pierce: true, cue: -0.34, survivalCue: -0.18 }],
      [15.11, 'roofAt', { near: 58, far: 284, kind: 'blade', moveX: 16, activeTicks: 20 }],
      // 7) 溶岩の落とし穴（グリムは跳んで越える。前衛の魔術師はグリムと一緒に跳び越す）
      [18.25, 'pit', { width: 72, kind: 'lava', cue: -0.06 }],
      // 8) 崩れる溶岩橋（跳ばずに突破して全員に1ダメージ！）
      [20.85, 'collapse', { width: 124, delay: 0.38, style: 'stone' }],
      // 9) 純粋スナイプ回転刃（魔術師・執行人・番人・王へ一斉攻撃ジャンプ！）
      [24.35, 'snipeRoof', { near: 56, far: 284, kind: 'blade', widthPad: 24, cue: true }],
      // 10) 最終波: 水平火の玉 + 天井トゲ + 最後の純粋スナイプ
      [26.55, 'shot', { style: 'fireball', y: 16, height: 20, width: 28, vx: -260, lead: 1.05, pierce: true, cue: -0.30, survivalCue: -0.18 }],
      [26.25, 'roofAt', { near: 56, far: 284, kind: 'roof', activeTicks: 20 }],
      [28.65, 'snipeRoof', { near: 56, far: 284, kind: 'blade', widthPad: 22, cue: true }],
    ],
  },

  // =========================================================================
  // FINAL STAGE: 死者たちの大逆襲 (死者8体, HP 1・1・1・2・2・2・3・3 = 計15)
  // 特徴: 全トラップ集結。序盤の一撃で全滅せず、雑魚を削りつつ高HPボスを仕留める最終決戦
  // =========================================================================
  {
    name: '死者たちの大逆襲',
    loot: 'グリムの財宝',
    speed: 342,
    seconds: 33.4,
    color: ['#201626', '#49334a', '#f3cc72', '#76566d'],
    theme: 'vault',
    lane: 492,
    cast: [
      ['pharaoh', 56, 2],
      ['mummy', 100, 1],
      ['shaman', 144, 1],
      ['headless', 190, 2],
      ['captain', 238, 2],
      ['chief', 286, 1],
      ['emperor', 336, 3],
      ['king', 390, 3],
    ],
    intro: 'ここは秘密の宝物庫。だが扉の向こうには世界中で恨みを買った8体の死者が集結していた。',
    course: [
      // 1) 序盤の非貫通の矢＋短周期の前衛トゲ（一撃で8体全滅しない！前衛だけ削る導入）
      [2.45, 'shot', { style: 'arrow', y: 16, height: 14, width: 34, vx: -250, lead: 1.08, pierce: false, cue: -0.28, survivalCue: -0.10 }],
      [2.17, 'roofAt', { near: 54, far: 148, kind: 'roof', activeTicks: 22 }],
      // 2) 転がる骸骨の頭（貫通！早跳びで中衛・後衛をまとめて削る爽快感。遅跳びだと全員跳び越す）
      [5.15, 'roller', { style: 'skull', vx: -190, radius: 15, lead: 1.15, pierce: true, cue: -0.36, survivalCue: -0.10 }],
      // 3) 崩れる宝物庫の床（跳ばずに突っ切って後続の集団を落とし穴へ叩き込む！）
      [8.15, 'collapse', { width: 130, delay: 0.40, style: 'stone' }],
      // 4) 振り子斧（グリム通過時は前方高空、0.96s後に最下点＝後衛の皇帝・王を薙ぎ払う）
      [11.30, 'pendulum', { style: 'axe', length: 126, pivotY: 160, maxAngle: 1.04, period: 280, hitOffset: 0.96 }],
      // 5) 見送り判断（高空火の玉がグリム頭上を通過。跳ぶと即死）
      [13.90, 'shot', { style: 'fireball', y: 60, height: 20, width: 28, vx: -275, lead: 1.05, pierce: true }],
      [13.90, 'roofAt', { near: 184, far: 398, kind: 'blade' }],
      // 6) 段差の上昇と下降 + 石像＆炎の落下（後衛の皇帝・王を直撃）
      [16.35, 'step', { heightDelta: 26, cue: -0.22 }],
      [17.95, 'dropStep', {}],
      [18.65, 'drop', { style: 'statue', targetGap: 336, hitSec: 18.65, width: 32, height: 42, gravity: 860 }],
      [18.98, 'drop', { style: 'ember', targetGap: 390, hitSec: 18.98, width: 30, height: 36, gravity: 860 }],
      // 7) 跳ねる砲弾（lead=1.50s -> グリム頭上を大アーチ通過、後続へ連続バウンド！）
      [21.45, 'bounce', { style: 'cannonball', vx: -200, vy0: 420, y: 0, gravity: 840, restitution: 0.88, maxBounces: 5, radius: 13, lead: 1.50, pierce: true }],
      // 8) 噴き上がる火柱（後衛狙い）+ 純粋スナイプ回転刃（前衛ファラオ〜後衛まで一気に刈る攻撃ジャンプ！）
      [24.15, 'flame', { width: 38, activeOffset: 0.96, duration: 0.44, period: 280 }],
      [25.65, 'snipeRoof', { near: 52, far: 398, kind: 'blade', moveX: 14, widthPad: 22, cue: true }],
      // 9) 落とし穴（グリムは跳んで越える。前衛は一緒に飛び越す）
      [28.35, 'pit', { width: 70, kind: 'deck', cue: -0.06 }],
      // 10) 最終波: 水平の槍 + 頭上回転刃（粘り強いボス陣へ最後のトドメ！）
      [30.95, 'shot', { style: 'spear', y: 17, height: 12, width: 48, vx: -265, lead: 1.06, pierce: true, cue: -0.30, survivalCue: -0.10 }],
      [30.65, 'roofAt', { near: 52, far: 398, kind: 'blade', activeTicks: 28 }],
    ],
  },
];

export function buildStage(chapter, index) {
  const land = [];
  const hazards = [];
  const pits = [];
  const collapsibles = [];
  const springs = [];
  const spawners = [];
  const cues = [];
  const judgments = [];

  let height = 0;
  let lastGround = -700;
  let hazardSeq = 0;
  let spawnerSeq = 0;
  let pitSeq = 0;
  let colSeq = 0;
  let springSeq = 0;

  const toTicks = sec => Math.round(sec * PHYSICS.hz);

  const addHazard = obj => {
    const id = `h${hazardSeq++}`;
    hazards.push({ id, ...obj });
    return id;
  };

  const addSpawner = obj => {
    const id = `s${spawnerSeq++}`;
    spawners.push({ id, ...obj });
    return id;
  };

  const addGround = (x, end) => {
    if (end > x) land.push({ x, end, level: height });
  };

  const makePhase = (targetTick, period) =>
    ((period - ((targetTick % period) + period) % period) % period);

  const addRoof = (x, end, kind = 'roof', extra = {}) => {
    addHazard({
      kind,
      x,
      width: Math.max(24, end - x),
      y: height + 58,
      top: height + JUMP_TOP,
      ...(kind === 'blade' ? { period: 168, phase: 39 } : {}),
      ...extra,
    });
  };

  for (const [seconds, kind, p = {}] of chapter.course) {
    const tick = toTicks(seconds);
    const x = (chapter.speed * tick) / PHYSICS.hz;

    switch (kind) {
      case 'snipeRoof': {
        const pad = p.widthPad ?? 24;
        const rx = x - p.far - pad;
        const rend = Math.min(x - 10, x - p.near + pad);
        const extra = {
          ...(p.moveX ? { moveX: p.moveX, movePeriod: p.movePeriod ?? 150, movePhase: 20 } : {}),
        };
        if (p.activeTicks) {
          const period = p.period ?? 260;
          extra.period = period;
          extra.phase = makePhase(tick + 4, period);
          extra.active = p.activeTicks;
        }
        addRoof(rx, rend, p.kind ?? 'roof', extra);
        if (p.cue) {
          cues.push({ kind, tick, terrain: null, role: 'attack' });
        }
        judgments.push({ kind, tick, reason: 'グリムの足元は安全だが、頭上の罠へ死者を跳ね上げる攻撃ジャンプ' });
        break;
      }

      case 'roofAt': {
        const rx = x - p.far - 18;
        const rend = Math.min(x - 10, x - p.near + 18);
        const extra = {
          ...(p.moveX ? { moveX: p.moveX, movePeriod: p.movePeriod ?? 160, movePhase: 10 } : {}),
        };
        if (p.activeTicks) {
          const period = p.period ?? 260;
          extra.period = period;
          extra.phase = makePhase(tick + 4, period);
          extra.active = p.activeTicks;
        }
        addRoof(rx, rend, p.kind ?? 'roof', extra);
        break;
      }

      case 'vetoSnipe': {
        addRoof(x - p.far - 20, Math.min(x - 42, x - p.near + 18), 'roof');
        addRoof(x - 36, x + 130, 'blade');
        judgments.push({ kind, tick, reason: '死者を狙って跳ぶとグリム自身が頭上の回転刃に当たる（見送り判断）' });
        break;
      }

      case 'roller': {
        const radius = p.radius ?? 15;
        const diameter = radius * 2;
        const vx = p.vx ?? -175;
        const lead = p.lead ?? 1.2;
        const fireTick = Math.max(10, tick - toTicks(lead));
        const originX = x - vx * lead;
        addSpawner({
          motion: 'roller',
          style: p.style ?? 'boulder',
          originX,
          y: height,
          width: diameter,
          height: diameter,
          vx,
          vy: 0,
          gravity: PHYSICS.gravity,
          pierce: p.pierce ?? true,
          fireTicks: [fireTick],
          telegraphTicks: p.telegraphTicks ?? 48,
          ttlTicks: 420,
        });
        if (p.cue !== undefined) {
          cues.push({
            kind,
            tick: tick + toTicks(p.cue),
            terrain: tick + toTicks(p.survivalCue ?? p.cue),
            role: 'both',
          });
        }
        break;
      }

      case 'shot': {
        const vx = p.vx ?? -230;
        const lead = p.lead ?? 1.12;
        const fireTick = Math.max(10, tick - toTicks(lead));
        const originX = x - vx * lead;
        addSpawner({
          motion: 'horizontal',
          style: p.style ?? 'arrow',
          originX,
          y: height + (p.y ?? 16),
          width: p.width ?? 34,
          height: p.height ?? 14,
          vx,
          vy: 0,
          gravity: 0,
          pierce: p.pierce ?? false,
          fireTicks: [fireTick],
          telegraphTicks: p.telegraphTicks ?? 46,
          ttlTicks: 380,
        });
        if (p.cue !== undefined) {
          cues.push({
            kind,
            tick: tick + toTicks(p.cue),
            terrain: tick + toTicks(p.survivalCue ?? p.cue),
            role: 'both',
          });
        }
        break;
      }

      case 'bounce': {
        const radius = p.radius ?? 14;
        const diameter = radius * 2;
        const vx = p.vx ?? -185;
        const lead = p.lead ?? 1.50;
        const fireTick = Math.max(10, tick - toTicks(lead));
        const originX = x - vx * lead;
        addSpawner({
          motion: 'bounce',
          style: p.style ?? 'ironBall',
          originX,
          y: height + (p.y ?? 0),
          width: diameter,
          height: diameter,
          vx,
          vy: p.vy0 ?? 420,
          gravity: p.gravity ?? 840,
          restitution: p.restitution ?? 0.88,
          maxBounces: p.maxBounces ?? 5,
          pierce: p.pierce ?? true,
          fireTicks: [fireTick],
          telegraphTicks: p.telegraphTicks ?? 46,
          ttlTicks: 460,
        });
        if (p.cue !== undefined) {
          cues.push({
            kind,
            tick: tick + toTicks(p.cue),
            terrain: tick + toTicks(p.survivalCue ?? p.cue),
            role: 'both',
          });
        }
        break;
      }

      case 'drop': {
        const gravity = p.gravity ?? 820;
        const spawnY = height + (p.spawnY ?? 255);
        const h = p.height ?? 34;
        const w = p.width ?? 28;
        const fallDist = Math.max(40, spawnY - (height + 18));
        const fallSec = Math.sqrt((2 * fallDist) / gravity);
        const hitTick = toTicks(p.hitSec ?? seconds);
        const fireTick = Math.max(10, hitTick - toTicks(fallSec));
        const dropX = (chapter.speed * hitTick) / PHYSICS.hz - (p.targetGap ?? 0) - w / 2;
        addSpawner({
          motion: 'drop',
          style: p.style ?? 'rock',
          originX: dropX,
          y: spawnY,
          width: w,
          height: h,
          vx: 0,
          vy: 0,
          gravity,
          pierce: p.pierce ?? false,
          fireTicks: [fireTick],
          telegraphTicks: p.telegraphTicks ?? 54,
          ttlTicks: 240,
        });
        break;
      }

      case 'press': {
        const period = p.period ?? 240;
        const slamTick = tick + toTicks(p.slamOffset ?? 0.45);
        addHazard({
          kind: 'press',
          x: x - (p.width ?? 46) / 2,
          width: p.width ?? 46,
          y: height,
          top: height + 146,
          ceilTop: height + 146,
          restY: height + (p.restY ?? 118),
          slamY: height + (p.slamY ?? 0),
          period,
          phase: makePhase(slamTick, period),
          warnTicks: 38,
          slamTicks: 14,
          holdTicks: 40,
          riseTicks: 36,
        });
        break;
      }

      case 'pendulum': {
        const period = p.period ?? 240;
        const hitTick = tick + toTicks(p.hitOffset ?? 0.60);
        // hitTick で sin(pi)=0 (下端通過)、その 1/4 周期前は sin(pi/2)=+1 (前方高空でグリム安全)
        const phase = makePhase(hitTick - Math.round(period / 2), period);
        addHazard({
          kind: 'pendulum',
          style: p.style ?? 'axe',
          pivotX: x,
          pivotY: height + (p.pivotY ?? 160),
          length: p.length ?? 126,
          maxAngle: p.maxAngle ?? 1.04,
          headW: p.headW ?? 32,
          headH: p.headH ?? 24,
          x: x - 16,
          width: 32,
          y: height + 16,
          top: height + 40,
          period,
          phase,
        });
        break;
      }

      case 'chomp': {
        const period = p.period ?? 260;
        const startTick = tick + toTicks(p.activeOffset ?? 0.30);
        addHazard({
          kind: 'chomp',
          x: x - (p.width ?? 38) / 2,
          width: p.width ?? 38,
          baseY: height,
          y: height,
          top: height + 54,
          closedH: 12,
          openH: p.openH ?? 54,
          period,
          phase: makePhase(startTick, period),
          active: toTicks(p.duration ?? 0.44),
          warnTicks: 40,
        });
        if (p.cue !== undefined) {
          cues.push({ kind, tick: tick + toTicks(p.cue), terrain: tick + toTicks(p.cue), role: 'both' });
        }
        break;
      }

      case 'flame': {
        const period = p.period ?? 260;
        const startTick = tick + toTicks(p.activeOffset ?? 0.28);
        addHazard({
          kind: 'flame',
          x: x - (p.width ?? 38) / 2,
          width: p.width ?? 38,
          baseY: height,
          y: height,
          top: height + 116,
          maxH: p.maxH ?? 116,
          period,
          phase: makePhase(startTick, period),
          active: toTicks(p.duration ?? 0.56),
          warnTicks: 44,
        });
        break;
      }

      case 'pulse': {
        const period = p.period ?? 210;
        const startTick = tick + toTicks(p.activeOffset ?? -0.10);
        addHazard({
          kind: 'pulse',
          x: x + 12,
          width: p.width ?? 42,
          y: height,
          top: height + 24,
          period,
          phase: makePhase(startTick, period),
          active: toTicks(p.duration ?? 0.38),
          warnTicks: 48,
        });
        if (p.cue !== undefined) {
          cues.push({
            kind,
            tick: tick + toTicks(p.cue),
            terrain: tick + toTicks(p.survivalCue ?? p.cue),
            role: 'both',
          });
        }
        break;
      }

      case 'spike': {
        addHazard({
          kind: 'spike',
          x: x + 14,
          width: p.width ?? 28,
          y: height,
          top: height + (p.height ?? 20),
        });
        if (p.cue !== undefined) {
          cues.push({
            kind,
            tick: tick + toTicks(p.cue),
            terrain: tick + toTicks(p.survivalCue ?? p.cue),
            role: 'both',
          });
        }
        break;
      }

      case 'low': {
        addHazard({
          kind: 'low',
          x: x + 14,
          width: p.width ?? 34,
          y: height,
          top: height + (p.height ?? 22),
        });
        if (p.cue !== undefined) {
          cues.push({
            kind,
            tick: tick + toTicks(p.cue),
            terrain: tick + toTicks(p.survivalCue ?? p.cue),
            role: 'both',
          });
        }
        break;
      }

      case 'pit': {
        const w = p.width ?? 68;
        const edge = x + 28;
        addGround(lastGround, edge);
        pits.push({ id: `pit${pitSeq++}`, x: edge, end: edge + w, kind: p.kind ?? 'pit' });
        lastGround = edge + w;
        if (p.cue !== undefined) {
          cues.push({ kind, tick: tick + toTicks(p.cue), terrain: tick + toTicks(p.cue), role: 'survival' });
        }
        break;
      }

      case 'collapse': {
        const w = p.width ?? 112;
        const edge = x + 10;
        addGround(lastGround, edge);
        const colId = `col${colSeq++}`;
        collapsibles.push({
          id: colId,
          kind: 'collapse',
          style: p.style ?? 'stone',
          x: edge,
          end: edge + w,
          level: height,
          delayTicks: toTicks(p.delay ?? (w / chapter.speed + 0.04)),
        });
        pits.push({
          id: `pit:${colId}`,
          x: edge,
          end: edge + w,
          kind: p.style === 'deck' ? 'deck' : 'pit',
          fromCollapse: true,
        });
        lastGround = edge + w;
        judgments.push({ kind, tick, reason: '跳ばずに崩れる床を走り抜けることで後方の死者を落とせる' });
        break;
      }

      case 'spring': {
        springs.push({
          id: `spr${springSeq++}`,
          x: x + 10,
          width: p.width ?? 34,
          level: height,
          impulse: p.impulse ?? 420,
          style: p.style ?? 'rune',
        });
        break;
      }

      case 'step': {
        const delta = p.heightDelta ?? 26;
        const end = x + 40;
        addGround(lastGround, end);
        addHazard({
          kind: 'wall',
          x: end,
          width: 12,
          y: height,
          top: height + delta,
        });
        height += delta;
        lastGround = end;
        if (p.cue !== undefined) {
          cues.push({ kind, tick: tick + toTicks(p.cue), terrain: tick + toTicks(p.cue), role: 'survival' });
        }
        break;
      }

      case 'dropStep': {
        const edge = x + 16;
        addGround(lastGround, edge);
        height = 0;
        lastGround = edge;
        break;
      }

      default:
        break;
    }
  }

  const goal = chapter.seconds * chapter.speed;
  addGround(lastGround, goal + 1200);

  const actors = chapter.cast.map(([id, gap, hp]) => {
    const [name, color, look] = enemies[id];
    return { id, name, color, look, gap, hp: hp ?? 1 };
  });

  return {
    ...chapter,
    index,
    goal,
    land,
    pits,
    collapsibles,
    springs,
    hazards,
    spawners,
    cues,
    actors,
    judgments,
    totalHp: actors.reduce((s, a) => s + a.hp, 0),
  };
}

export const STAGES = chapters.map(buildStage);
