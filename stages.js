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
  // STAGE 1: ファラオの地下墓室 [Ver.5.0] (死者3体, HP 2・1・1 = 計4)
  // 主力: 巨大岩、飛来する矢、石柱プレス、ドミノ石柱、ミミック、踏みスイッチ、崩れる床
  // 天井トゲ依存0%！踏みスイッチ→ドミノ連鎖＆巨大岩→ドミノ連鎖で「跳ぶ／跳ばない」を体感。
  // =========================================================================
  {
    name: 'ファラオの地下墓室',
    loot: '呪われた黄金のスカラベ',
    speed: 300,
    seconds: 26.8,
    color: ['#151626', '#234341', '#e4bc64', '#3a6960'],
    theme: 'tomb',
    lane: 422,
    cast: [
      ['pharaoh', 66, 2],
      ['mummy', 148, 1],
      ['soldier', 206, 1],
    ],
    intro: '金のスカラベをつかんだ。ファラオと衛兵が追ってくる。スイッチやドミノ石柱も味方につけろ！',
    course: [
      // 1) 高空・非貫通の矢（早跳び＝グリム死、走れば全員無傷、通過直後の跳躍でファラオ1体だけ空中狙撃！）
      [2.50, 'shot', { style: 'arrow', y: 58, height: 14, width: 38, vx: -280, lead: 1.08, pierce: false, cue: 0.08, survivalCue: null }],
      // 2) 宝箱ミミック（接近でガタガタ震えて牙を剥く！通常回避で全員跳び越す、早跳びでミイラ1体だけ噛ませる）
      [5.45, 'mimic', { width: 36, openH: 38, triggerLead: 150, warnTicks: 30, duration: 0.40, cue: -0.38, survivalCue: -0.22 }],
      // 3) 高速低空の矢 ＋ 着地先の踏みスイッチ → 後方ドミノ石柱(2本)連鎖！（早跳びでスイッチを踏み骸骨兵士を撃破！）
      [8.55, 'shot', { style: 'arrow', y: 12, height: 11, width: 32, vx: -360, lead: 1.05, pierce: false, cue: -0.44, survivalCue: -0.14 }],
      [8.89, 'dominoChain', { id: 's1_domA', count: 2, gapFromHere: 138, spacing: 56, dir: -1, height: 70, width: 16, fallTicks: 24, chainDelayTicks: 14 }],
      [8.89, 'switch', { width: 48, heroOnly: true, targets: [{ kind: 'domino', id: 's1_domA_0' }] }],
      // 4) 巨大岩 → ドミノ石柱激突連鎖！（巨大岩が石柱に激突し後方へドミノ連鎖！）
      [11.65, 'dominoChain', { id: 's1_domB', count: 3, gapFromHere: 74, spacing: 58, dir: -1, height: 74, width: 16, fallTicks: 24, chainDelayTicks: 14 }],
      [11.65, 'roller', { style: 'boulder', vx: -350, radius: 14, lead: 1.12, pierce: true, cue: -0.44, survivalCue: -0.14 }],
      // 5) 石柱プレス（グリム通過後に落下。走れば隙間に落下、タイミング次第で後衛を迎撃）
      [14.70, 'press', { width: 44, slamOffset: 0.36, period: 250, restY: 118, slamY: 0 }],
      // 6) 低空矢の回避（駆け引きのアクセント）
      [17.65, 'shot', { style: 'arrow', y: 12, height: 11, width: 32, vx: -360, lead: 1.05, pierce: false, cue: -0.16, survivalCue: -0.16 }],
      // 7) 見送り判断（高空の矢がグリム頭上を通過。跳ぶとグリム即死！）
      [19.95, 'shot', { style: 'arrow', y: 60, height: 14, width: 38, vx: -300, lead: 1.05, pierce: false }],
      // 8) 終盤の崩れる石床 ＋ 直後の低空矢（跳ばずに床を割ってファラオにトドメのチャンス！）
      [21.85, 'collapse', { width: 88, delay: 0.34, style: 'stone' }],
      [22.48, 'shot', { style: 'arrow', y: 12, height: 11, width: 32, vx: -360, lead: 1.05, pierce: false, cue: -0.16, survivalCue: -0.16 }],
      // 9) 早跳び落とし穴（通常回避はファラオも渡る。早跳びでグリムだけ越えファラオを落とす！）
      [24.30, 'pit', { width: 54, kind: 'pit', cue: -0.38, survivalCue: -0.10 }],
      // 10) 脱出の低空矢（短い劇的フィニッシュ）
      [25.80, 'shot', { style: 'arrow', y: 12, height: 11, width: 32, vx: -360, lead: 1.05, pierce: false, cue: -0.16, survivalCue: -0.16 }],
    ],
  },

  // =========================================================================
  // STAGE 2: 呪われた密林神殿 [Ver.5.0] (死者4体, HP 1・1・1・2 = 計5)
  // 主力: 落石の雨、毒矢、食虫植物、巨大蛇、流砂、崩れる橋
  // 天井トゲ依存0%！流砂で隊列が変化し、巨大蛇・食虫植物・落石の雨・毒矢で4体を翻弄！
  // =========================================================================
  {
    name: '呪われた密林神殿',
    loot: '翡翠の偶像',
    speed: 304,
    seconds: 27.6,
    color: ['#101d1b', '#284839', '#a8d889', '#476746'],
    theme: 'jungle',
    lane: 446,
    cast: [
      ['spear', 62, 1],
      ['mask', 124, 1],
      ['shaman', 190, 1],
      ['guardian', 266, 2],
    ],
    intro: '翡翠の偶像を抱えた瞬間、密林の食虫植物と巨大蛇が目を覚ました。流砂で隊列を乱せ！',
    course: [
      // 1) 高空・非貫通の毒矢（通過直後のジャンプで先頭1体だけ狙撃！序盤の大量撃退を防ぐ）
      [2.50, 'shot', { style: 'poisonArrow', y: 58, height: 13, width: 36, vx: -280, lead: 1.08, pierce: false, useTriggerX: true, cue: 0.08, survivalCue: null }],
      // 2) 流砂ゾーン①（地上を走ると減速し隊列が詰まる！直後の食虫植物の命中結果が変化）
      [4.75, 'quicksand', { width: 115, speedDelta: -85 }],
      // 3) 食虫植物（流砂通過後の噛みつき！早跳びで後続を噛ませる、通常回避は全員クリア）
      [6.10, 'chomp', { width: 36, openH: 40, activeOffset: 0.04, duration: 0.36, period: 270, cueAtX: -120, survAtX: -72 }],
      // 4) 落石の雨（時間差落下！走れば最小被害、ジャンプすると空中で落石を直撃させられる！）
      [9.10, 'drop', { style: 'rock', targetGap: 155, hitSec: 9.10, width: 28, height: 28, gravity: 780, fireOffsets: [0], offsetStepX: -72, useTriggerX: true, cueAtX: -120, survivalCue: null }],
      // 5) 地中から飛び出す巨大蛇（通常回避で全員跳び越す、早跳びで後続を噛ませる！）
      [12.20, 'snake', { width: 34, openH: 42, activeOffset: 0.04, duration: 0.36, period: 260, cueAtX: -122, survAtX: -70 }],
      // 6) 流砂ゾーン② ＋ 崩れる吊り橋 ＋ 毒矢（流砂で遅れた後衛を崩落する橋の穴へ叩き落とす！）
      [14.80, 'quicksand', { width: 105, speedDelta: -85 }],
      [15.85, 'collapse', { width: 88, delay: 0.38, style: 'bridge' }],
      [16.50, 'shot', { style: 'poisonArrow', y: 12, height: 11, width: 34, vx: -360, lead: 1.05, pierce: false, useTriggerX: true, cueAtX: -52, survAtX: -52 }],
      // 7) 高空毒矢の狙撃（通過直後に跳んで呪術師＆守護者を撃ち抜く！）
      [19.35, 'shot', { style: 'poisonArrow', y: 60, height: 13, width: 36, vx: -290, lead: 1.06, pierce: true, useTriggerX: true, cueAtX: 98, survivalCue: null }],
      // 8) 巨大蛇②（終盤の早跳び分断！）
      [22.35, 'snake', { width: 34, openH: 42, activeOffset: 0.14, duration: 0.36, period: 260, cueAtX: -122, survAtX: -70 }],
      // 9) 終盤の高空毒矢（守護者の残HP1を確実に射抜くクライマックス空中迎撃！）
      [24.70, 'shot', { style: 'poisonArrow', y: 58, height: 13, width: 36, vx: -290, lead: 1.06, pierce: true, useTriggerX: true, cueAtX: 118, survivalCue: null }],
      // 10) 脱出の低空毒矢（短い脱出フィニッシュ）
      [26.45, 'shot', { style: 'poisonArrow', y: 12, height: 11, width: 34, vx: -360, lead: 1.05, pierce: false, useTriggerX: true, cueAtX: -48, survAtX: -48 }],
    ],
  },

  // =========================================================================
  // STAGE 3: 中世の地下納骨堂 [Ver.5.0] (死者2体, HP 3・3 = 計6)
  // 主力: 跳ねる鉄球、飛来する戦斧、巨大歯車、振り子ハンマー(床破壊連鎖)、回転刃、ベルトコンベア
  // 高耐久2体を6つの別手段で削り切る！振り子ハンマーが床を叩き割って落とし穴を生む連鎖を搭載。
  // =========================================================================
  {
    name: '中世の地下納骨堂',
    loot: '騎士の聖杯',
    speed: 308,
    seconds: 28.4,
    color: ['#181521', '#342a44', '#d4a2d5', '#534262'],
    theme: 'crypt',
    lane: 426,
    cast: [
      ['knight', 68, 3],
      ['headless', 162, 3],
    ],
    intro: '聖杯を抜き取ると、HP3の重装甲騎士と首なし騎士が迫る。歯車・鉄球・ハンマーを使い分けろ！',
    course: [
      // 1) 跳ねる鉄球①（大アーチでグリム頭上を通過！走れば全員無傷、通過後の跳躍で首なし騎士を空中迎撃！）
      [2.65, 'bounce', { style: 'ironBall', vx: -310, vy0: 420, y: 0, gravity: 840, restitution: 0.90, maxBounces: 5, radius: 14, lead: 1.40, pierce: false, useTriggerX: true, cueAtX: 36, survivalCue: null }],
      // 2) ベルトコンベア(加速) ＋ 高速・低空の戦斧（コンベア加速後の早跳びで重装甲騎士へ1ダメ！）
      [5.05, 'conveyor', { width: 115, speedDelta: 88 }],
      [6.15, 'shot', { style: 'axe', y: 14, height: 18, width: 28, vx: -360, lead: 1.08, pierce: false, useTriggerX: true, cueAtX: -135, survAtX: -48 }],
      // 3) 移動する巨大歯車（頭上を往復する巨大歯車！足元は安全、通過直後のジャンプで1体を削る！）
      [8.90, 'gear', { width: 36, height: 42, y: 62, moveX: 16, moveY: 0, movePeriod: 170, cueAtX: 36, survivalCue: null }],
      // 4) 跳ねる鉄球②（中盤のバウンド！通過後の空中迎撃で1体削る！）
      [12.00, 'bounce', { style: 'ironBall', vx: -310, vy0: 420, y: 0, gravity: 840, restitution: 0.90, maxBounces: 5, radius: 14, lead: 1.40, pierce: false, useTriggerX: true, cueAtX: 40, survivalCue: null }],
      // 5) 高空の戦斧（通過後の空中迎撃で1体を狙撃！）
      [15.20, 'shot', { style: 'axe', y: 60, height: 18, width: 28, vx: -290, lead: 1.08, pierce: false, useTriggerX: true, cueAtX: 34, survivalCue: null }],
      // 6) ベルトコンベア(逆走) ＋ 地面の槍（逆走ベルトで隊列が詰まり、早跳びで騎士を串刺し！）
      [17.55, 'conveyor', { width: 105, speedDelta: -82 }],
      [18.70, 'pulse', { width: 38, activeOffset: -0.06, duration: 0.36, period: 220, cueAtX: -102, survAtX: -42 }],
      // 7) クライマックス: 振り子ハンマー → 床破壊連鎖！（グリム通過直後、ハンマーが石床を叩き割り騎士を奈落へ！）
      [21.30, 'collapse', { id: 's3_hamFloor', width: 88, delay: 0.25, style: 'stone', hammerOnly: true }],
      [21.45, 'pendulum', { style: 'hammer', length: 110, pivotY: 164, maxAngle: 1.04, period: 260, hitOffset: 0.44, breakTarget: 's3_hamFloor', breakDelayTicks: 26, breakY: 62 }],
      // 8) 移動する巨大歯車②（高耐久2体への追い打ち空中迎撃！）
      [24.30, 'gear', { width: 44, height: 44, y: 60, moveX: 24, moveY: 0, movePeriod: 160, cueAtX: 60, survivalCue: null }],
      // 9) 最終波: 高速・低空の戦斧（早跳びで残った騎士へトドメを刺して脱出！）
      [26.75, 'shot', { style: 'axe', y: 14, height: 18, width: 28, vx: -360, lead: 1.08, pierce: true, useTriggerX: true, cueAtX: -135, survAtX: -48 }],
    ],
  },

  // =========================================================================
  // STAGE 4: 海賊たちの船墓場 [Ver.5.0] (死者6体, HP 2・1・1・1・1・1 = 計7)
  // 主力: 大砲、放物線砲弾、転がる樽、爆発する樽、誘爆連鎖、崩れる甲板、シーソー床
  // 旧ST4の集団撃退＋船長戦の爽快感を継承＆大幅拡張！天井トゲ0%！
  // =========================================================================
  {
    name: '海賊たちの船墓場',
    loot: '黄金の王冠',
    speed: 314,
    seconds: 27.2,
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
    intro: '難破船の王冠を被った途端、骸骨船長が砲撃を命じた。樽の誘爆とシーソー甲板で大暴れだ！',
    course: [
      // 1) 前方から転がる大樽（通常回避は全員跳び越す、早跳びで後衛1〜2体をボーリング！）
      [2.65, 'roller', { style: 'barrel', vx: -365, radius: 14, lead: 1.12, pierce: false, useTriggerX: true, cueAtX: -130, survAtX: -46 }],
      // 2) シーソー甲板 ＋ 大砲の高空砲弾！（グリムが走ってシーソーを踏むと左端が跳ね上がり、後続を砲弾へ打ち上げる！）
      [5.75, 'seesaw', { width: 124, maxLift: 34, launchVy: 425, torqueGain: 12.5, heroWeight: 1.7 }],
      [6.18, 'shot', { style: 'cannonball', sourceLook: 'cannon', y: 64, height: 22, width: 22, vx: -290, lead: 1.12, pierce: true, useTriggerX: true }],
      // 3) 大砲の放物線砲弾 → 爆発樽① → 誘爆樽②連鎖！（砲弾がグリム頭上を越えて爆発樽①に直撃→海賊団を一網打尽！）
      [9.55, 'barrelBomb', { id: 's4_b1', xOffset: -116, y: 0, width: 30, height: 34, blastRadius: 72, chainRadius: 148, touchDetonate: false }],
      [9.55, 'barrelBomb', { id: 's4_b2', xOffset: -222, y: 0, width: 30, height: 34, blastRadius: 78, chainRadius: 148, chainDelayTicks: 10, touchDetonate: false }],
      [9.55, 'bounce', { style: 'cannonball', sourceLook: 'cannon', vx: -275, vy0: 410, y: 0, gravity: 840, restitution: 0.85, maxBounces: 4, radius: 14, lead: 1.38, pierce: false, useTriggerX: true }],
      // 4) 崩れる甲板 ＋ 直後の高速砲弾（跳ばずに甲板を落として残存船員を海へ！船長はHP2→1で霊体復帰！）
      [12.90, 'collapse', { width: 102, delay: 0.36, style: 'deck' }],
      [13.56, 'shot', { style: 'cannonball', sourceLook: 'cannon', y: 12, height: 18, width: 20, vx: -360, lead: 1.05, pierce: false, useTriggerX: true, cueAtX: -50, survAtX: -50 }],
      // 5) 見送り判断（グリム頭上を大砲の砲弾が通過）
      [16.45, 'shot', { style: 'cannonball', sourceLook: 'cannon', y: 60, height: 22, width: 22, vx: -300, lead: 1.08, pierce: true, useTriggerX: true }],
      // 6) 接触起爆の爆発樽（グリムは跳んで回避！早跳びで後続が樽に突っ込んで誘爆！）
      [19.55, 'barrelBomb', { id: 's4_b3', xOffset: 0, y: 0, width: 28, height: 32, blastRadius: 48, chainRadius: 120, touchDetonate: true, cueAtX: -124, survAtX: -58 }],
      [19.55, 'barrelBomb', { id: 's4_b4', xOffset: -94, y: 0, width: 28, height: 32, blastRadius: 76, chainRadius: 135, chainDelayTicks: 10, touchDetonate: false }],
      // 7) 船長決着①: 大砲の高空砲弾（通過直後のジャンプで残った船長を空中で撃ち抜く！）
      [21.85, 'shot', { style: 'cannonball', sourceLook: 'cannon', y: 58, height: 22, width: 22, vx: -285, lead: 1.08, pierce: true, useTriggerX: true, cueAtX: 32, survivalCue: null }],
      // 8) 船長決着②: 早跳び甲板の穴（通常回避は船長も渡る。早跳びで船長を海へ叩き落とす！）
      [24.30, 'pit', { width: 56, kind: 'deck', cueAtX: -115, survAtX: -28 }],
      // 9) 脱出の転がる樽
      [26.05, 'roller', { style: 'barrel', vx: -360, radius: 14, lead: 1.10, pierce: false, useTriggerX: true, cueAtX: -50, survAtX: -50 }],
    ],
  },

  // =========================================================================
  // STAGE 5: 東洋の皇帝陵 [Ver.5.0] (死者3体, HP 2・3・3 = 計8)
  // 主力: 飛来する槍、連続する矢、巨大石像(口発射＆落下)、ドミノ石柱、巨大ブーメラン、罠起動スイッチ
  // 天井トゲ依存0%！複数生存タイミングから攻撃タイミングを選ぶ精密パズルアクション！
  // =========================================================================
  {
    name: '東洋の皇帝陵',
    loot: '皇帝の翡翠の玉璽',
    speed: 320,
    seconds: 29.4,
    color: ['#22171c', '#573238', '#edc283', '#86443f'],
    theme: 'palace',
    lane: 446,
    cast: [
      ['jiangshi', 62, 2],
      ['general', 136, 3],
      ['emperor', 220, 3],
    ],
    intro: '玉璽を奪った途端、皇帝と武将が迫り来る。巨大ブーメランと罠起動スイッチのタイミングを見極めろ！',
    course: [
      // 1) 水平に飛来する槍（高速・非貫通: 通常回避で全員助かる、早跳びで武将を1ダメ削る！）
      [2.55, 'shot', { style: 'spear', y: 14, height: 12, width: 48, vx: -365, lead: 1.08, pierce: false, useTriggerX: true, cueAtX: -140, survAtX: -46 }],
      // 2) 往復する巨大ブーメラン！（高空で往路通過→通過直後ジャンプでキョンシーを1ダメ迎撃！）
      [5.55, 'boomerang', { style: 'boomerang', y: 58, width: 36, height: 22, vx: -430, accelX: 280, returnYDelta: -36, lead: 0.90, pierce: false, useTriggerX: true, cueAtX: 38, survivalCue: null }],
      // 3) 低空の矢 ＋ 罠起動スイッチ → 後方ドミノ石柱連鎖(2本)！（早跳び着地でスイッチを踏み2本ドミノが後衛を直撃！）
      [8.60, 'shot', { style: 'arrow', y: 12, height: 11, width: 34, vx: -365, lead: 1.05, pierce: false, useTriggerX: true, cueAtX: -140, survAtX: -46 }],
      [8.94, 'dominoChain', { id: 's5_domA', count: 2, gapFromHere: 176, spacing: 64, dir: -1, height: 76, width: 16, fallTicks: 24, chainDelayTicks: 12 }],
      [8.94, 'switch', { width: 52, heroOnly: true, targets: [{ kind: 'domino', id: 's5_domA_0' }] }],
      // 4) 連続する矢（3連射！高→低→高の波状攻撃。低空矢の早跳びでキョンシー撃破！）
      [12.10, 'shot', { style: 'arrow', y: 60, height: 12, width: 34, vx: -310, lead: 1.05, pierce: false, useTriggerX: true }],
      [12.65, 'shot', { style: 'arrow', y: 14, height: 12, width: 34, vx: -365, lead: 1.05, pierce: false, useTriggerX: true, cueAtX: -135, survAtX: -46 }],
      [13.45, 'shot', { style: 'arrow', y: 60, height: 12, width: 34, vx: -310, lead: 1.05, pierce: false, useTriggerX: true }],
      // 5) 巨大石像の口から火球 ＋ 落下石像（走れば隙間に落下、跳んで武将・皇帝を石像へ迎撃！）
      [16.35, 'shot', { style: 'fireball', sourceLook: 'statueMouth', y: 58, height: 20, width: 26, vx: -295, lead: 1.08, pierce: false, useTriggerX: true, cueAtX: 32, survivalCue: null }],
      [18.85, 'drop', { style: 'statue', targetGap: 140, hitSec: 18.85, width: 34, height: 44, gravity: 820, fireOffsets: [0, 22], offsetStepX: -82, useTriggerX: true, cueAtX: -120, survivalCue: null }],
      // 6) 巨大ブーメラン第2波（低空で往路→早跳び回避で後続を薙ぎ、復路は高空へ戻る！）
      [21.75, 'boomerang', { style: 'boomerang', y: 16, width: 36, height: 22, vx: -435, accelX: 280, returnYDelta: 44, lead: 0.90, pierce: true, useTriggerX: true, cueAtX: -140, survAtX: -46 }],
      // 7) 崩れる石床 ＋ 直後の高速槍（跳ばずにダメージ → 槍ジャンプ！）
      [24.55, 'collapse', { width: 92, delay: 0.36, style: 'stone' }],
      [25.25, 'shot', { style: 'spear', y: 14, height: 12, width: 48, vx: -365, lead: 1.05, pierce: true, useTriggerX: true, cueAtX: -52, survAtX: -52 }],
      // 8) 終盤の仕上げ: 高空の槍（通過直後ジャンプで粘る皇帝の残りHPを一撃粉砕！）
      [27.40, 'shot', { style: 'spear', y: 58, height: 12, width: 48, vx: -295, lead: 1.08, pierce: true, useTriggerX: true, cueAtX: 78, survivalCue: null }],
    ],
  },

  // =========================================================================
  // STAGE 6: 凍りついた古代墳墓 [Ver.5.0] (死者5体, HP 1・1・2・2・3 = 計9)
  // 主力: 氷柱の雨、巨大雪玉(巻き込み成長)、滑る氷床、崩れる氷床、強風、バネ床
  // 天井トゲ依存0%！氷床の加速、強風の空中押し流し、バネ床の空中分離を駆使する地形パズル！
  // =========================================================================
  {
    name: '凍りついた古代墳墓',
    loot: '伝説の青い宝石',
    speed: 324,
    seconds: 29.4,
    color: ['#101a2c', '#264861', '#a8d9f3', '#446e86'],
    theme: 'ice',
    lane: 478,
    cast: [
      ['viking', 58, 1],
      ['viking', 112, 1],
      ['warrior', 170, 2],
      ['priest', 232, 2],
      ['chief', 298, 3],
    ],
    intro: '青い宝石を抜くと氷の墳墓が吹雪いた。滑る氷床と強風、巨大雪玉でヴァイキング軍団を翻弄しろ！',
    course: [
      // 1) 高空・非貫通の氷の矢（序盤は1体だけ狙撃！いきなり大量全滅しない構成）
      [2.50, 'shot', { style: 'arrow', y: 58, height: 12, width: 36, vx: -290, lead: 1.08, pierce: false, useTriggerX: true, cueAtX: 30, survivalCue: null }],
      // 2) 強風ゾーン①(向かい風) ＋ 氷柱の雨（ジャンプすると強風で空中軌道が変わり氷柱に直撃！）
      [5.35, 'wind', { width: 320, windVx: -105, yMin: 4, yMax: 210 }],
      [6.15, 'drop', { style: 'icicle', targetGap: 148, hitSec: 6.15, width: 22, height: 38, gravity: 840, fireOffsets: [0], offsetStepX: -72, useTriggerX: true, cueAtX: -120, survivalCue: null }],
      // 3) 転がる巨大雪玉①（敵を巻き込むたびに巨大化！通常回避は全員跳び越す、早跳びで後続を巻き込む！）
      [9.40, 'roller', { style: 'snowball', vx: -368, radius: 14, lead: 1.08, pierce: true, growOnHit: true, useTriggerX: true, cueAtX: -145, survAtX: -46 }],
      // 4) 滑る氷床① ＋ 崩れる氷床 ＋ 直後の低空氷矢（通常回避だと後続を救出してしまう駆け引き！）
      [12.15, 'iceSlip', { width: 115, speedDelta: 82 }],
      [13.20, 'collapse', { width: 68, delay: 0.44, style: 'ice' }],
      [13.94, 'shot', { style: 'arrow', y: 12, height: 11, width: 34, vx: -368, lead: 1.04, pierce: false, useTriggerX: true, cueAtX: -50, survAtX: -50 }],
      // 5) バネ床 → 空中分離 ＋ 十分な着地後の低空氷矢！（バネ床がグリムと死者を時間差で打ち上げ、矢が後続を貫く！）
      [16.00, 'spring', { width: 36, impulse: 445 }],
      [17.65, 'shot', { style: 'arrow', y: 14, height: 12, width: 36, vx: -368, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: -142, survAtX: -50 }],
      // 6) 滑る氷床② ＋ 巨大雪玉②（滑る氷で加速しながら巨大雪玉を早跳び！後続の族長・戦士を雪だるまに！）
      [20.15, 'iceSlip', { width: 110, speedDelta: 82 }],
      [21.25, 'roller', { style: 'snowball', vx: -368, radius: 14, lead: 1.08, pierce: true, growOnHit: true, useTriggerX: true, cueAtX: -145, survAtX: -46 }],
      // 7) 強風ゾーン② ＋ 氷柱の雨②（強風で空中の族長を押し戻し氷柱直撃！）
      [23.80, 'wind', { width: 300, windVx: -105, yMin: 4, yMax: 210 }],
      [24.60, 'drop', { style: 'icicle', targetGap: 148, hitSec: 24.60, width: 22, height: 40, gravity: 840, fireOffsets: [0], offsetStepX: -76, useTriggerX: true, cueAtX: -120, survivalCue: null }],
      // 8) 終盤の高空氷矢 ＋ 脱出の低空氷矢（通過後の空中狙撃で残った族長へトドメ！）
      [26.95, 'shot', { style: 'arrow', y: 58, height: 12, width: 36, vx: -295, lead: 1.06, pierce: true, useTriggerX: true, cueAtX: 88, survivalCue: null }],
      [28.35, 'shot', { style: 'arrow', y: 12, height: 11, width: 34, vx: -368, lead: 1.04, pierce: false, useTriggerX: true, cueAtX: -48, survAtX: -48 }],
    ],
  },

  // =========================================================================
  // STAGE 7: 冥界の王墓 [Ver.5.0] (死者4体, HP 2・2・3・3 = 計10)
  // 主力: 火の玉、火柱、放物線溶岩弾、回転火炎棒、地中からの巨大な手、間欠泉、溶岩の波
  // 天井トゲ依存0%！間欠泉の強制浮上、回転火炎棒、溶岩の波、巨大な手が畳み掛ける超疾走ステージ！
  // =========================================================================
  {
    name: '冥界の王墓',
    loot: '黒曜石の秘宝',
    speed: 334,
    seconds: 30.8,
    color: ['#21151d', '#4c2930', '#f7a363', '#663c43'],
    theme: 'lava',
    lane: 472,
    cast: [
      ['mage', 64, 2],
      ['executioner', 132, 2],
      ['keeper', 202, 3],
      ['king', 278, 3],
    ],
    intro: '黒曜石を掴んだ瞬間、冥界が噴火した！間欠泉・回転火炎棒・溶岩の波をくぐり冥界の王を撃破しろ！',
    course: [
      // 1) 水平・高速の火の玉（通常回避は全員跳び越す、早跳びで死刑執行人を1ダメ削る！）
      [2.45, 'shot', { style: 'fireball', y: 15, height: 20, width: 28, vx: -375, lead: 1.08, pierce: false, useTriggerX: true, cueAtX: -145, survAtX: -46 }],
      // 2) 地中から飛び出す巨大な手（通常回避で全員飛び越し、早跳びで後続を掴ませる！）
      [5.35, 'hand', { width: 36, openH: 42, activeOffset: -0.06, duration: 0.36, period: 260, cueAtX: -125, survAtX: -72 }],
      // 3) 間欠泉（短時間噴出でグリムを空中分離！）＋ 直後の高空火の玉（通過後ジャンプで空中迎撃！）
      [8.20, 'geyser', { width: 40, activeOffset: -0.05, duration: 0.14, period: 260, maxH: 132, impulse: 445 }],
      [9.55, 'shot', { style: 'fireball', y: 60, height: 20, width: 28, vx: -305, lead: 1.08, pierce: false, useTriggerX: true, cueAtX: 40, survivalCue: null }],
      // 4) 高空・回転火炎棒（地上走行は全員通過、通過直後のジャンプで後衛を回転炎に当てられる！）
      [12.40, 'firebar', { pivotY: 112, armLen: 58, orbs: 4, orbR: 8, period: 170, hitOffset: 0.44, dir: 1, cueAtX: 34, survivalCue: null }],
      // 5) 放物線を描く溶岩弾（大アーチでグリム頭上通過→通過直後ジャンプで空中迎撃！）
      [15.30, 'bounce', { style: 'lavaBall', vx: -315, vy0: 425, y: 0, gravity: 840, restitution: 0.90, maxBounces: 5, radius: 13, lead: 1.40, pierce: true, useTriggerX: true, cueAtX: 45, survivalCue: null }],
      // 6) 溶岩の波（前方から3連の波状噴火！跳び越せる高さ44px。通常回避で全員越え、早跳びで後続を焼く！）
      [18.25, 'lavaWave', { count: 3, spacing: -66, width: 30, maxH: 44, period: 260, activeOffset: -0.06, stepOffset: 0.08, duration: 0.34, cueAtX: -125, survAtX: -56 }],
      // 7) 溶岩弾の雨（3連落下！走れば隙間に落ちる、跳ぶと空中で魔術師＆冥界の王を迎撃！）
      [21.45, 'drop', { style: 'ember', targetGap: 112, hitSec: 21.45, width: 28, height: 34, gravity: 850, fireOffsets: [0, 14, 28], offsetStepX: -92, useTriggerX: true, cueAtX: -125, survivalCue: null }],
      // 8) 崩れる溶岩橋 ＋ 直後の高速火の玉（通常回避だと後続が穴を跳び越す！）
      [24.20, 'collapse', { width: 88, delay: 0.34, style: 'stone' }],
      [24.84, 'shot', { style: 'fireball', y: 15, height: 20, width: 28, vx: -375, lead: 1.05, pierce: true, useTriggerX: true, cueAtX: -52, survAtX: -52 }],
      // 9) 地中からの巨大な手② ＋ 冥界の王への二連高空火の玉（粘る冥界の王を焼き尽くして脱出！）
      [26.60, 'shot', { style: 'fireball', y: 58, height: 20, width: 28, vx: -305, lead: 1.06, pierce: true, useTriggerX: true, cueAtX: 88, survivalCue: null }],
      [28.05, 'hand', { width: 36, openH: 42, activeOffset: -0.06, duration: 0.36, period: 260, cueAtX: -125, survAtX: -72 }],
      [29.55, 'shot', { style: 'fireball', y: 58, height: 20, width: 28, vx: -305, lead: 1.06, pierce: true, useTriggerX: true, cueAtX: 84, survivalCue: null }],
    ],
  },

  // =========================================================================
  // FINAL STAGE: 死者たちの大逆襲 [Ver.5.0] (死者8体, HP 2・1・1・2・2・1・3・3 = 計15)
  // 全ステージの名物トラップ＆連鎖ギミック総決算！
  // 序盤の数回で全滅しない設計。集団撃退の爽快感＋高HPボス(皇帝・王)との最終決戦＋短い劇的脱出！
  // =========================================================================
  {
    name: '死者たちの大逆襲',
    loot: 'グリムの財宝',
    speed: 338,
    seconds: 34.8,
    color: ['#201626', '#49334a', '#f3cc72', '#76566d'],
    theme: 'vault',
    lane: 494,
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
    intro: 'ここは秘密の宝物庫。世界中で恨みを買った8体の死者が集結した！全ギミック総動員で大逆転だ！',
    course: [
      // 1) 【ST1名物】高空・非貫通の矢（1体だけ狙撃！序盤の一撃全滅を完全防止）
      [2.45, 'shot', { style: 'arrow', y: 58, height: 14, width: 38, vx: -300, lead: 1.08, pierce: false, useTriggerX: true, cueAtX: 28, survivalCue: null }],
      // 2) 【ST1名物】巨大岩 → ドミノ石柱(2本)連鎖！（岩が石柱に激突して後方へドミノ連鎖！序盤の一気全滅を防ぐ）
      [5.35, 'dominoChain', { id: 'f_domA', count: 2, gapFromHere: 44, spacing: 80, dir: -1, height: 68, width: 16, fallTicks: 24, chainDelayTicks: 18 }],
      [5.35, 'roller', { style: 'boulder', vx: -378, radius: 14, lead: 1.12, pierce: false, useTriggerX: true, cueAtX: -148, survAtX: -50 }],
      // 3) 【ST2名物】流砂 ＋ 巨大蛇（隊列を詰めて早跳びで噛ませる！）
      [8.20, 'quicksand', { width: 112, speedDelta: -85 }],
      [9.40, 'snake', { width: 36, openH: 42, activeOffset: 0.04, duration: 0.36, period: 260, cueAtX: -128, survAtX: -72 }],
      // 4) 【ST4名物】大砲砲弾 → 爆発樽① → 誘爆樽②連鎖！（砲弾が樽①を直撃し大誘爆！後衛ボスは生き残る）
      [12.50, 'barrelBomb', { id: 'f_b1', xOffset: -116, y: 0, width: 30, height: 34, blastRadius: 68, chainRadius: 145, touchDetonate: false }],
      [12.50, 'barrelBomb', { id: 'f_b2', xOffset: -222, y: 0, width: 30, height: 34, blastRadius: 70, chainRadius: 145, chainDelayTicks: 10, touchDetonate: false }],
      [12.50, 'bounce', { style: 'cannonball', sourceLook: 'cannon', vx: -285, vy0: 410, y: 0, gravity: 840, restitution: 0.85, maxBounces: 4, radius: 14, lead: 1.38, pierce: true, useTriggerX: true }],
      // 5) 【ST5名物】巨大ブーメラン往復（低空往路を早跳びで後続へ通し、復路は高空へ戻る！）
      [15.85, 'boomerang', { style: 'boomerang', y: 16, width: 36, height: 22, vx: -440, accelX: 280, returnYDelta: 44, lead: 0.90, pierce: true, useTriggerX: true, cueAtX: -148, survAtX: -52 }],
      // 6) 【ST6名物】強風 ＋ 氷柱の雨（走れば隙間に落下、強風ジャンプで空中迎撃！）
      [18.80, 'wind', { width: 300, windVx: -105, yMin: 4, yMax: 210 }],
      [19.55, 'drop', { style: 'icicle', targetGap: 108, hitSec: 19.55, width: 22, height: 40, gravity: 850, fireOffsets: [0, 22], offsetStepX: -72, useTriggerX: true, cueAtX: -128, survivalCue: null }],
      // 7) 【宝物庫名物】波打つ幽霊の群れ（空中を波状に飛来！通過直後の空中迎撃でボス陣を削る！）
      [22.45, 'ghostSwarm', { style: 'ghostSwarm', y: 66, width: 28, height: 26, vx: -290, waveAmp: 16, waveFreq: 0.11, fireOffsets: [0, 18], lead: 1.06, pierce: true, useTriggerX: true, cueAtX: 46, survivalCue: null }],
      // 8) 【ST7名物】間欠泉 ＋ 崩れる宝物庫の床 ＋ 高速槍（通常回避だとボス陣を救出してしまう！）
      [25.30, 'geyser', { width: 40, activeOffset: 0.02, duration: 0.14, period: 260, maxH: 130, impulse: 445 }],
      [26.75, 'collapse', { width: 88, delay: 0.34, style: 'stone' }],
      [27.40, 'shot', { style: 'spear', y: 15, height: 12, width: 48, vx: -380, lead: 1.05, pierce: true, useTriggerX: true, cueAtX: -54, survAtX: -54 }],
      // 9) 【最終決戦】巨大な手 ＋ 跳ねる骸骨の頭（最後尾のHP3皇帝・冥界の王を完全撃破！）
      [30.15, 'hand', { width: 36, openH: 42, activeOffset: 0.04, duration: 0.36, period: 260, cueAtX: -128, survAtX: -72 }],
      [32.15, 'bounce', { style: 'skull', vx: -320, vy0: 420, y: 0, gravity: 840, restitution: 0.90, maxBounces: 5, radius: 14, lead: 1.40, pierce: true, useTriggerX: true, cueAtX: 145, survivalCue: null }],
      // 10) 【劇的脱出】ゴール直前の早跳び落とし穴（全撃退後すぐ出口！）
      [33.70, 'pit', { width: 58, kind: 'deck', cueAtX: -110, survAtX: -28 }],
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
  const zones = [];
  const seesaws = [];
  const geysers = [];
  const switches = [];
  const dominoes = [];
  const barrels = [];
  const cues = [];
  const judgments = [];

  let height = 0;
  let lastGround = -700;
  let hazardSeq = 0;
  let spawnerSeq = 0;
  let pitSeq = 0;
  let colSeq = 0;
  let springSeq = 0;
  let zoneSeq = 0;
  let seesawSeq = 0;
  let geyserSeq = 0;
  let switchSeq = 0;
  let dominoSeq = 0;
  let barrelSeq = 0;

  const toTicks = sec => Math.round(sec * PHYSICS.hz);

  const addHazard = obj => {
    const id = obj.id ?? `h${hazardSeq++}`;
    hazards.push({ ...obj, id });
    return id;
  };

  const addSpawner = obj => {
    const id = obj.id ?? `s${spawnerSeq++}`;
    spawners.push({ ...obj, id });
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

  const pushCue = (kind, tick, x, p) => {
    if (p.cueAtX !== undefined) {
      cues.push({
        kind,
        jumpX: x + p.cueAtX,
        survX: p.survivalCue === null ? null : x + (p.survAtX ?? p.cueAtX),
        role: p.survivalCue === null ? 'attack' : 'both',
      });
      return;
    }
    if (p.cue === undefined) return;
    cues.push({
      kind,
      tick: tick + toTicks(p.cue),
      terrain: p.survivalCue === null ? null : tick + toTicks(p.survivalCue ?? p.cue),
      role: p.survivalCue === null ? 'attack' : 'both',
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
        if (p.cueAtX !== undefined) {
          cues.push({ kind, jumpX: x + p.cueAtX, survX: null, role: 'attack' });
        } else if (p.cue) {
          cues.push({ kind, tick, terrain: null, role: 'attack' });
        }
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
        break;
      }

      case 'roller': {
        const radius = p.radius ?? 15;
        const diameter = radius * 2;
        const vx = p.vx ?? -350;
        const lead = p.lead ?? 1.12;
        const telegraphTicks = p.telegraphTicks ?? 46;
        const fireTick = Math.max(10, tick - toTicks(lead));
        const originX = x - vx * lead;
        const triggerX = p.useTriggerX ? x - chapter.speed * (lead + telegraphTicks / PHYSICS.hz) : undefined;
        addSpawner({
          id: p.id,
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
          growOnHit: p.growOnHit,
          fireTicks: p.useTriggerX || p.waitSwitch ? [] : [fireTick],
          fireOffsets: p.fireOffsets ?? [0],
          triggerX,
          waitSwitch: p.waitSwitch ?? false,
          telegraphTicks,
          ttlTicks: 440,
        });
        pushCue(kind, tick, x, p);
        break;
      }

      case 'shot': {
        const vx = p.vx ?? -280;
        const lead = p.lead ?? 1.08;
        const telegraphTicks = p.telegraphTicks ?? 44;
        const fireTick = Math.max(10, tick - toTicks(lead));
        const originX = x - vx * lead;
        const triggerX = p.useTriggerX ? x - chapter.speed * (lead + telegraphTicks / PHYSICS.hz) : undefined;
        const offsets = p.fireOffsets ?? [0];
        addSpawner({
          id: p.id,
          motion: 'horizontal',
          style: p.style ?? 'arrow',
          sourceLook: p.sourceLook,
          originX,
          y: height + (p.y ?? 16),
          width: p.width ?? 34,
          height: p.height ?? 14,
          vx,
          vy: p.vy ?? 0,
          gravity: 0,
          pierce: p.pierce ?? false,
          fireTicks: p.useTriggerX || p.waitSwitch ? [] : offsets.map(o => fireTick + o),
          fireOffsets: offsets,
          offsetStepX: p.offsetStepX ?? 0,
          offsetStepY: p.offsetStepY ?? 0,
          triggerX,
          waitSwitch: p.waitSwitch ?? false,
          telegraphTicks,
          ttlTicks: 420,
        });
        pushCue(kind, tick, x, p);
        break;
      }

      case 'boomerang': {
        const vx = p.vx ?? -430;
        const accelX = p.accelX ?? 280;
        const lead = p.lead ?? 0.90;
        const telegraphTicks = p.telegraphTicks ?? 44;
        const fireTick = Math.max(10, tick - toTicks(lead));
        const travelX = vx * lead + 0.5 * accelX * lead * lead;
        const originX = x - travelX;
        const triggerX = p.useTriggerX ? x - chapter.speed * (lead + telegraphTicks / PHYSICS.hz) : undefined;
        addSpawner({
          id: p.id,
          motion: 'boomerang',
          style: 'boomerang',
          originX,
          y: height + (p.y ?? 58),
          width: p.width ?? 36,
          height: p.height ?? 22,
          vx,
          vy: 0,
          accelX,
          returnYDelta: p.returnYDelta ?? 0,
          pierce: p.pierce ?? true,
          fireTicks: p.useTriggerX || p.waitSwitch ? [] : [fireTick],
          fireOffsets: [0],
          triggerX,
          waitSwitch: p.waitSwitch ?? false,
          telegraphTicks,
          ttlTicks: 440,
        });
        pushCue(kind, tick, x, p);
        break;
      }

      case 'ghostSwarm': {
        const vx = p.vx ?? -290;
        const lead = p.lead ?? 1.06;
        const telegraphTicks = p.telegraphTicks ?? 44;
        const fireTick = Math.max(10, tick - toTicks(lead));
        const originX = x - vx * lead;
        const triggerX = p.useTriggerX ? x - chapter.speed * (lead + telegraphTicks / PHYSICS.hz) : undefined;
        const offsets = p.fireOffsets ?? [0, 18];
        addSpawner({
          id: p.id,
          motion: 'sine',
          style: 'ghostSwarm',
          originX,
          y: height + (p.y ?? 64),
          width: p.width ?? 28,
          height: p.height ?? 26,
          vx,
          vy: 0,
          waveAmp: p.waveAmp ?? 16,
          waveFreq: p.waveFreq ?? 0.11,
          pierce: p.pierce ?? true,
          fireTicks: p.useTriggerX || p.waitSwitch ? [] : offsets.map(o => fireTick + o),
          fireOffsets: offsets,
          triggerX,
          waitSwitch: p.waitSwitch ?? false,
          telegraphTicks,
          ttlTicks: 420,
        });
        pushCue(kind, tick, x, p);
        break;
      }

      case 'bounce': {
        const radius = p.radius ?? 14;
        const diameter = radius * 2;
        const vx = p.vx ?? -310;
        const lead = p.lead ?? 1.40;
        const telegraphTicks = p.telegraphTicks ?? 44;
        const fireTick = Math.max(10, tick - toTicks(lead));
        const originX = x - vx * lead;
        const triggerX = p.useTriggerX ? x - chapter.speed * (lead + telegraphTicks / PHYSICS.hz) : undefined;
        addSpawner({
          id: p.id,
          motion: 'bounce',
          style: p.style ?? 'ironBall',
          sourceLook: p.sourceLook,
          originX,
          y: height + (p.y ?? 0),
          width: diameter,
          height: diameter,
          vx,
          vy: p.vy0 ?? 420,
          gravity: p.gravity ?? 840,
          restitution: p.restitution ?? 0.90,
          maxBounces: p.maxBounces ?? 5,
          pierce: p.pierce ?? true,
          fireTicks: p.useTriggerX || p.waitSwitch ? [] : [fireTick],
          fireOffsets: [0],
          triggerX,
          waitSwitch: p.waitSwitch ?? false,
          telegraphTicks,
          ttlTicks: 460,
        });
        pushCue(kind, tick, x, p);
        break;
      }

      case 'drop': {
        const gravity = p.gravity ?? 820;
        const spawnY = height + (p.spawnY ?? 255);
        const h = p.height ?? 34;
        const w = p.width ?? 28;
        const fallDist = Math.max(40, spawnY - (height + 18));
        const fallSec = Math.sqrt((2 * fallDist) / gravity);
        const telegraphTicks = p.telegraphTicks ?? 50;
        const hitTick = toTicks(p.hitSec ?? seconds);
        const fireTick = Math.max(10, hitTick - toTicks(fallSec));
        const dropX = (chapter.speed * hitTick) / PHYSICS.hz - (p.targetGap ?? 0) - w / 2;
        const offsets = p.fireOffsets ?? [0];
        const triggerX = p.useTriggerX
          ? (chapter.speed * hitTick) / PHYSICS.hz - chapter.speed * (fallSec + telegraphTicks / PHYSICS.hz)
          : undefined;
        addSpawner({
          id: p.id,
          motion: 'drop',
          style: p.style ?? 'rock',
          originX: dropX,
          y: spawnY,
          width: w,
          height: h,
          vx: p.vx ?? 0,
          vy: 0,
          gravity,
          pierce: p.pierce ?? false,
          fireTicks: p.useTriggerX || p.waitSwitch ? [] : offsets.map(o => fireTick + o),
          fireOffsets: offsets,
          offsetStepX: p.offsetStepX ?? 0,
          triggerX,
          waitSwitch: p.waitSwitch ?? false,
          telegraphTicks,
          ttlTicks: 260,
        });
        pushCue(kind, tick, x, p);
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
        pushCue(kind, tick, x, p);
        break;
      }

      case 'pendulum': {
        const period = p.period ?? 240;
        const hitTick = tick + toTicks(p.hitOffset ?? 0.60);
        const phase = makePhase(hitTick, period);
        addHazard({
          kind: 'pendulum',
          style: p.style ?? 'axe',
          pivotX: x,
          pivotY: height + (p.pivotY ?? 160),
          length: p.length ?? 126,
          maxAngle: p.maxAngle ?? 1.04,
          headW: p.headW ?? (p.style === 'hammer' ? 40 : 32),
          headH: p.headH ?? (p.style === 'hammer' ? 26 : 24),
          x: x - 16,
          width: 32,
          y: height + 16,
          top: height + 40,
          period,
          phase,
          breakTarget: p.breakTarget,
          breakDelayTicks: p.breakDelayTicks ?? 8,
          breakY: height + (p.breakY ?? 56),
        });
        pushCue(kind, tick, x, p);
        break;
      }

      case 'firebar': {
        const period = p.period ?? 170;
        const dir = p.dir ?? 1;
        const hitTick = tick + toTicks(p.hitOffset ?? 0.56);
        const targetPhase = makePhase(hitTick, period);
        addHazard({
          kind: 'firebar',
          pivotX: x,
          pivotY: height + (p.pivotY ?? 74),
          armLen: p.armLen ?? 68,
          orbs: p.orbs ?? 4,
          orbR: p.orbR ?? 8,
          period,
          phase: targetPhase,
          dir,
          startAngle: p.startAngle ?? -Math.PI / 2,
          x: x - 8,
          width: 16,
          y: height,
          top: height + 140,
        });
        pushCue(kind, tick, x, p);
        break;
      }

      case 'gear': {
        const w = p.width ?? 48;
        const h = p.height ?? 48;
        addHazard({
          kind: 'gear',
          x: x - w / 2,
          width: w,
          y: height + (p.y ?? 58),
          top: height + (p.y ?? 58) + h,
          moveX: p.moveX ?? 24,
          moveY: p.moveY ?? 0,
          movePeriod: p.movePeriod ?? 170,
          movePhase: p.movePhase ?? 0,
          spinSpeed: p.spinSpeed ?? 0.09,
          dir: p.dir ?? 1,
        });
        pushCue(kind, tick, x, p);
        break;
      }

      case 'chomp':
      case 'snake':
      case 'hand': {
        const period = p.period ?? 260;
        const startTick = tick + toTicks(p.activeOffset ?? 0.30);
        const w = p.width ?? 36;
        const openH = p.openH ?? 42;
        addHazard({
          kind,
          x: x - w / 2,
          width: w,
          baseY: height,
          y: height,
          top: height + openH,
          closedH: kind === 'hand' ? 4 : 10,
          openH,
          period,
          phase: makePhase(startTick, period),
          active: toTicks(p.duration ?? 0.36),
          warnTicks: 40,
        });
        pushCue(kind, tick, x, p);
        break;
      }

      case 'mimic': {
        const w = p.width ?? 36;
        const openH = p.openH ?? 38;
        addHazard({
          kind: 'mimic',
          x: x - w / 2,
          width: w,
          baseY: height,
          y: height,
          top: height + openH,
          closedH: 20,
          openH,
          triggerX: x - (p.triggerLead ?? 150),
          warnTicks: p.warnTicks ?? 30,
          active: toTicks(p.duration ?? 0.40),
        });
        pushCue(kind, tick, x, p);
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
          top: height + (p.maxH ?? 116),
          maxH: p.maxH ?? 116,
          period,
          phase: makePhase(startTick, period),
          active: toTicks(p.duration ?? 0.56),
          warnTicks: 44,
        });
        pushCue(kind, tick, x, p);
        break;
      }

      case 'lavaWave': {
        const count = p.count ?? 3;
        const spacing = p.spacing ?? -62;
        const period = p.period ?? 260;
        const w = p.width ?? 34;
        for (let i = 0; i < count; i++) {
          const wx = x + i * spacing;
          const startTick = tick + toTicks((p.activeOffset ?? 0.24) + i * (p.stepOffset ?? 0.14));
          addHazard({
            kind: 'flame',
            style: 'lavaWave',
            label: '溶岩の波',
            x: wx - w / 2,
            width: w,
            baseY: height,
            y: height,
            top: height + (p.maxH ?? 96),
            maxH: p.maxH ?? 96,
            period,
            phase: makePhase(startTick, period),
            active: toTicks(p.duration ?? 0.30),
            warnTicks: 38,
          });
        }
        pushCue(kind, tick, x, p);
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
        pushCue(kind, tick, x, p);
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
        pushCue(kind, tick, x, p);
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
        pushCue(kind, tick, x, p);
        break;
      }

      case 'pit': {
        const w = p.width ?? 68;
        const edge = x + 28;
        addGround(lastGround, edge);
        pits.push({ id: `pit${pitSeq++}`, x: edge, end: edge + w, kind: p.kind ?? 'pit' });
        lastGround = edge + w;
        if (p.cueAtX !== undefined) {
          cues.push({
            kind,
            jumpX: edge + p.cueAtX,
            survX: edge + (p.survAtX ?? p.cueAtX),
            role: p.survAtX !== undefined ? 'both' : 'survival',
          });
        } else if (p.cue !== undefined) {
          cues.push({
            kind,
            tick: tick + toTicks(p.cue),
            terrain: tick + toTicks(p.survivalCue ?? p.cue),
            role: p.survivalCue !== undefined ? 'both' : 'survival',
          });
        }
        break;
      }

      case 'collapse': {
        const w = p.width ?? 112;
        const edge = x + 10;
        addGround(lastGround, edge);
        const colId = p.id ?? `col${colSeq++}`;
        collapsibles.push({
          id: colId,
          kind: 'collapse',
          style: p.style ?? 'stone',
          hammerOnly: p.hammerOnly ?? false,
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
        break;
      }

      case 'seesaw': {
        const w = p.width ?? 124;
        const edge = x;
        addGround(lastGround, edge);
        const ssId = p.id ?? `ss${seesawSeq++}`;
        seesaws.push({
          id: ssId,
          x: edge,
          end: edge + w,
          mid: edge + w / 2,
          halfW: w / 2,
          level: height,
          maxLift: p.maxLift ?? 34,
          launchVy: p.launchVy ?? 420,
          torqueGain: p.torqueGain ?? 12,
          springK: p.springK ?? 3.6,
          heroWeight: p.heroWeight ?? 1.6,
        });
        pits.push({
          id: `pit:${ssId}`,
          x: edge,
          end: edge + w,
          kind: 'deck',
          fromSeesaw: true,
        });
        lastGround = edge + w;
        break;
      }

      case 'spring': {
        springs.push({
          id: `spr${springSeq++}`,
          x: x + 10,
          width: p.width ?? 34,
          level: height,
          impulse: p.impulse ?? 430,
          style: p.style ?? 'rune',
        });
        break;
      }

      case 'geyser': {
        const period = p.period ?? 240;
        const startTick = tick + toTicks(p.activeOffset ?? -0.08);
        geysers.push({
          id: `gey${geyserSeq++}`,
          x: x - (p.width ?? 42) / 2,
          width: p.width ?? 42,
          level: height,
          period,
          phase: makePhase(startTick, period),
          active: toTicks(p.duration ?? 0.34),
          warnTicks: 38,
          maxH: p.maxH ?? 130,
          impulse: p.impulse ?? 455,
        });
        break;
      }

      case 'quicksand':
      case 'conveyor':
      case 'iceSlip':
      case 'wind': {
        zones.push({
          id: `z${zoneSeq++}`,
          kind,
          x,
          end: x + (p.width ?? 120),
          level: height,
          speedDelta: p.speedDelta ?? (kind === 'quicksand' ? -90 : 90),
          windVx: p.windVx ?? -115,
          yMin: p.yMin ?? 4,
          yMax: p.yMax ?? 210,
        });
        break;
      }

      case 'dominoChain': {
        const baseId = p.id ?? `dom${dominoSeq++}`;
        const count = p.count ?? 3;
        const dir = p.dir ?? -1;
        const spacing = p.spacing ?? 56;
        const startX = x - (p.gapFromHere ?? 90);
        for (let i = 0; i < count; i++) {
          dominoes.push({
            id: `${baseId}_${i}`,
            groupId: baseId,
            idx: i,
            x: startX + i * dir * spacing,
            width: p.width ?? 16,
            height: p.height ?? 76,
            level: height,
            dir,
            fallTicks: p.fallTicks ?? 24,
            chainDelayTicks: p.chainDelayTicks ?? 14,
            nextId: i + 1 < count ? `${baseId}_${i + 1}` : null,
          });
        }
        break;
      }

      case 'switch': {
        switches.push({
          id: p.id ?? `sw${switchSeq++}`,
          x: x - (p.width ?? 46) / 2,
          width: p.width ?? 46,
          level: height,
          danger: p.danger ?? false,
          heroOnly: p.heroOnly ?? false,
          byRoller: p.byRoller ?? false,
          targets: p.targets ?? [],
        });
        break;
      }

      case 'barrelBomb': {
        const w = p.width ?? 28;
        const h = p.height ?? 32;
        const bx = x + (p.xOffset ?? 0) - w / 2;
        barrels.push({
          id: p.id ?? `bb${barrelSeq++}`,
          x: bx,
          y: height + (p.y ?? 0),
          width: w,
          height: h,
          blastRadius: p.blastRadius ?? 78,
          blastTicks: p.blastTicks ?? 14,
          chainRadius: p.chainRadius ?? 145,
          chainDelayTicks: p.chainDelayTicks ?? 10,
          touchDetonate: p.touchDetonate ?? false,
        });
        pushCue(kind, tick, x, p);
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
    zones,
    seesaws,
    geysers,
    switches,
    dominoes,
    barrels,
    hazards,
    spawners,
    cues,
    actors,
    judgments,
    totalHp: actors.reduce((s, a) => s + a.hp, 0),
  };
}

export const STAGES = chapters.map(buildStage);
