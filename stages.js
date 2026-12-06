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
  // STAGE 1: ファラオの地下墓室 [Ver.9.0] (死者5体, HP 2・1・1・1・1 = 計6)
  // 初心者導入を維持しつつ、2連ドミノスイッチ＆大岩3連ドミノでHP1雑魚集団を一掃する爽快感を強化！
  // =========================================================================
  {
    name: 'ファラオの地下墓室',
    loot: '呪われた黄金のスカラベ',
    speed: 298,
    seconds: 22.8,
    color: ['#151626', '#234341', '#e4bc64', '#3a6960'],
    theme: 'tomb',
    lane: 472,
    cast: [
      ['pharaoh', 112, 2],
      ['mummy', 172, 1],
      ['mummy', 232, 1],
      ['soldier', 292, 1],
      ['soldier', 352, 1],
    ],
    intro: '金のスカラベをつかんだ。ファラオと衛兵が追ってくる。高い矢は通過後に跳んで狙撃、床スイッチと大岩ドミノで全員撃退しろ！',
    course: [
      // 1) 【攻撃判断区間①・初回学習】前方は完全安全！高空矢の通過を待ってから跳んでファラオを狙撃（広猶予）
      [1.95, 'shot', { style: 'arrow', y: 62, height: 18, width: 40, vx: -120, lead: 1.08, pierce: false, learn: 'highArrow', cue: 0.24, survivalCue: null }],
      // 2) 【初回学習②・集団崩壊】低空矢の回避 → 床スイッチを踏んでミイラ2体へ2連ドミノ石柱落下！
      [4.05, 'shot', { style: 'arrow', y: 12, height: 11, width: 32, vx: -350, lead: 1.02, pierce: false, cue: -0.14, survivalCue: -0.14 }],
      [4.78, 'dominoChain', { id: 's1_domA', count: 2, gapFromHere: 168, spacing: 56, dir: -1, height: 42, width: 16, fallTicks: 24, chainDelayTicks: 12 }],
      [4.78, 'switch', { width: 108, heroOnly: true, learn: 'switch', targets: [{ kind: 'domino', id: 's1_domA_0' }] }],
      // 3) 宝箱ミミック（単独の回避リズム）
      [6.65, 'mimic', { width: 36, openH: 38, triggerLead: 185, warnTicks: 38, duration: 0.40, cue: -0.34, survivalCue: -0.22 }],
      // 4) 【攻撃判断区間②・ヒントなし応用】序盤を逃してもファラオを狙い撃てる安全な高空矢！
      [8.80, 'shot', { style: 'arrow', y: 62, height: 18, width: 40, vx: -145, lead: 1.02, pierce: false }],
      // 5) 【名場面】巨大岩 → 3連ドミノ石柱崩壊連鎖！（骸骨兵士2体＆残党を一掃しファラオとの決戦へ！）
      [10.95, 'dominoChain', { id: 's1_domB', count: 3, gapFromHere: 232, spacing: 50, dir: -1, height: 50, width: 16, fallTicks: 24, chainDelayTicks: 12 }],
      [10.95, 'roller', { style: 'boulder', vx: -345, radius: 14, lead: 1.08, pierce: true, cue: -0.16, survivalCue: -0.14 }],
      // 6) 石柱プレス（ファラオの踵スレスレに叩き落ちる緊張感！）
      [13.15, 'press', { width: 44, slamOffset: 0.56, period: 250, restY: 118, slamY: 0 }],
      // 7) 低空矢の回避 → 【攻撃判断区間③】高空貫通矢の立て直し狙撃チャンス（残党やファラオを一気に仕留められる！）
      [15.05, 'shot', { style: 'arrow', y: 12, height: 11, width: 32, vx: -355, lead: 1.02, pierce: false, cue: -0.16, survivalCue: -0.16 }],
      [16.80, 'shot', { style: 'arrow', y: 62, height: 18, width: 40, vx: -145, lead: 1.02, pierce: true }],
      // 8) 終盤の崩れる石床（後方の残敵を落とす緊張感！早跳び穴へ綺麗に繋ぐ！）
      [18.30, 'collapse', { width: 72, delay: 0.78, style: 'stone' }],
      // 9) 早跳び落とし穴（通常回避はファラオも渡る。早跳びでファラオを叩き落として決着！幅42pxで入門適正化）
      [19.55, 'pit', { width: 42, kind: 'pit', cue: -0.38, survivalCue: -0.02 }],
      // 10) 劇的脱出の低空矢（穴から2.10sの余裕＋緩やかな飛来速度＆長め予兆で入門ステージらしい快感脱出！）
      [21.65, 'shot', { style: 'arrow', y: 12, height: 11, width: 30, vx: -290, lead: 1.15, telegraphTicks: 58, pierce: false, cue: -0.16, survivalCue: -0.16 }],
    ],
  },

  // =========================================================================
  // STAGE 2: 呪われた密林神殿 [Ver.9.0] (死者6体, HP 1・1・1・1・1・2 = 計7)
  // 流砂による隊列伸縮×2連トーテム石柱スイッチ＆2連落石＆高空貫通毒矢で集団撃退の快感を強化！
  // =========================================================================
  {
    name: '呪われた密林神殿',
    loot: '翡翠の偶像',
    speed: 306,
    seconds: 22.2,
    color: ['#101d1b', '#284839', '#a8d889', '#476746'],
    theme: 'jungle',
    lane: 486,
    cast: [
      ['spear', 78, 1],
      ['spear', 132, 1],
      ['mask', 186, 1],
      ['mask', 240, 1],
      ['shaman', 298, 1],
      ['guardian', 356, 2],
    ],
    intro: '翡翠の偶像を抱えた瞬間、密林の食虫植物と巨大蛇が目を覚ました。流砂と石柱スイッチ、高空毒矢で隊列を崩せ！',
    course: [
      // 1) 【攻撃判断区間①】高空・貫通の毒矢（広猶予で先頭の槍兵2体をまとめて貫く！）
      [1.90, 'shot', { style: 'poisonArrow', y: 62, height: 18, width: 38, vx: -155, lead: 1.06, pierce: true, useTriggerX: true, cue: 0.18, survivalCue: null }],
      // 2) 流砂ゾーン①（隊列を圧縮！）＋ 食虫植物 ＋ 神殿スイッチ① → 2連トーテム石柱倒壊！
      [3.75, 'quicksand', { width: 118, speedDelta: -85 }],
      [4.95, 'chomp', { width: 36, openH: 40, activeOffset: 0.04, duration: 0.36, period: 270, warnTicks: 54, cueAtX: -120, survAtX: -72 }],
      [6.05, 'dominoChain', { id: 's2_domA', count: 2, gapFromHere: 138, spacing: 62, dir: -1, height: 60, width: 16, fallTicks: 24, chainDelayTicks: 12 }],
      [6.05, 'switch', { width: 96, heroOnly: true, targets: [{ kind: 'domino', id: 's2_domA_0' }] }],
      // 3) 2連落石（圧縮された中後衛をまとめて粉砕！）
      [7.75, 'drop', { style: 'rock', targetGap: 158, hitSec: 7.75, width: 28, height: 28, gravity: 780, fireOffsets: [0, 14], offsetStepX: -66, useTriggerX: true, cueAtX: -120, survivalCue: null }],
      // 4) 巨大蛇①（長め予兆0.52s＋広めの安全跳躍猶予で理不尽被弾ゼロ！）
      [9.65, 'snake', { width: 26, openH: 34, activeOffset: 0.02, duration: 0.28, period: 260, warnTicks: 62, cueAtX: -122, survAtX: -70 }],
      // 5) 流砂ゾーン② ＋ 崩れる吊り橋 ＋ 低空毒矢
      [11.65, 'quicksand', { width: 108, speedDelta: -85 }],
      [12.60, 'collapse', { width: 76, delay: 0.64, style: 'bridge' }],
      [13.45, 'shot', { style: 'poisonArrow', y: 12, height: 11, width: 34, vx: -355, lead: 1.02, pierce: false, useTriggerX: true, cueAtX: -52, survAtX: -52 }],
      // 6) 【攻撃判断区間②】安全な高空貫通毒矢（流砂後の隊列をまとめて貫く！）
      [15.30, 'shot', { style: 'poisonArrow', y: 62, height: 18, width: 38, vx: -155, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 110, survivalCue: null }],
      // 7) 巨大蛇②（長め予兆0.52s＋広めの安全跳躍猶予！回避後は2秒の安全な攻撃判断区間へ！）
      [17.20, 'snake', { width: 26, openH: 34, activeOffset: 0.12, duration: 0.28, period: 260, warnTicks: 62, cueAtX: -122, survAtX: -70 }],
      // 8) 【終盤決着】高空貫通毒矢（広猶予で守護者・残党へトドメ！）＋ 2連第2トーテムスイッチ！
      [19.30, 'shot', { style: 'poisonArrow', y: 62, height: 18, width: 38, vx: -145, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 135, survivalCue: null }],
      [20.20, 'dominoChain', { id: 's2_domB', count: 2, gapFromHere: 162, spacing: 64, dir: -1, height: 54, width: 16, fallTicks: 24, chainDelayTicks: 12 }],
      [20.20, 'switch', { width: 88, heroOnly: true, targets: [{ kind: 'domino', id: 's2_domB_0' }] }],
      // 9) 脱出の低空毒矢
      [21.35, 'shot', { style: 'poisonArrow', y: 12, height: 11, width: 34, vx: -355, lead: 1.02, pierce: false, useTriggerX: true, cueAtX: -48, survAtX: -48 }],
    ],
  },

  // =========================================================================
  // STAGE 3: 中世の地下納骨堂 [Ver.9.0] (死者5体, HP 3・1・1・3・1 = 計9)
  // 下級骸骨騎士3体を追加！3連ドミノスイッチ・歯車・崩落床・ハンマー床破壊・高空貫通戦斧で集団撃退と主要2騎士決着を両立！
  // =========================================================================
  {
    name: '中世の地下納骨堂',
    loot: '騎士の聖杯',
    speed: 312,
    seconds: 23.8,
    color: ['#181521', '#342a44', '#d4a2d5', '#534262'],
    theme: 'crypt',
    lane: 478,
    cast: [
      ['knight', 86, 3],
      ['knight', 142, 1, '下級骸骨騎士'],
      ['knight', 198, 1, '下級骸骨騎士'],
      ['headless', 256, 3],
      ['knight', 316, 1, '下級骸骨騎士'],
    ],
    intro: '聖杯を抜き取ると、重装甲の騎士と首なし騎士、そして下級騎士団が迫る。床スイッチ・ハンマー床破壊・高空戦斧で蹴散らせ！',
    course: [
      // 1) 序盤の床スイッチ① → 3連ドミノ石柱！（踏むだけで下級騎士団＆首なし騎士をまとめて粉砕！）
      [1.95, 'dominoChain', { id: 's3_domA', count: 3, gapFromHere: 138, spacing: 58, dir: -1, height: 54, width: 16, fallTicks: 24, chainDelayTicks: 12 }],
      [1.95, 'switch', { width: 96, heroOnly: true, targets: [{ kind: 'domino', id: 's3_domA_0' }] }],
      // 2) ベルトコンベア(加速) ＋ 低空戦斧（早跳びで先頭の重装甲騎士に1ダメ！）
      [3.80, 'conveyor', { width: 110, speedDelta: 74 }],
      [4.95, 'shot', { style: 'axe', y: 14, height: 18, width: 28, vx: -355, lead: 1.04, pierce: false, useTriggerX: true, cueAtX: -120, survAtX: -48 }],
      // 3) 【攻撃判断区間①】移動する巨大歯車（前方安全！通過後の跳躍で騎士を削る！）
      [7.15, 'gear', { width: 42, height: 46, y: 60, moveX: 16, moveY: 0, movePeriod: 170, cueAtX: 48, survivalCue: null }],
      // 4) 中盤の崩れる石床（重装甲騎士の後ろの下級騎士・首なし騎士を崩落へ！）＋ ゆとりある低空戦斧
      [9.35, 'collapse', { width: 84, delay: 0.62, style: 'stone' }],
      [10.25, 'shot', { style: 'axe', y: 14, height: 18, width: 28, vx: -355, lead: 1.02, pierce: false, useTriggerX: true, cueAtX: -50, survAtX: -50 }],
      // 5) 跳ねる鉄球（予測軌道付き・空中迎撃で1体削る！）
      [12.25, 'bounce', { style: 'ironBall', vx: -310, vy0: 420, y: 0, gravity: 840, restitution: 0.90, maxBounces: 5, radius: 14, lead: 1.36, pierce: false, useTriggerX: true, cueAtX: 65, survivalCue: null }],
      // 6) ベルトコンベア(逆走) ＋ 地面の槍（逆走後の加速回復距離と槍の安全跳躍猶予を維持！）
      [13.85, 'conveyor', { width: 90, speedDelta: -58 }],
      [15.40, 'pulse', { width: 26, activeOffset: -0.04, duration: 0.26, period: 220, warnTicks: 60, cueAtX: -102, survAtX: -42 }],
      // 7) 【終盤決戦①】振り子ハンマー → 床破壊連鎖！（地上維持で走り抜ければ先頭騎士が崩落！）
      [17.40, 'collapse', { id: 's3_hamFloor', width: 92, delay: 0.25, style: 'stone', hammerOnly: true }],
      [17.54, 'pendulum', { style: 'hammer', length: 110, pivotY: 164, maxAngle: 1.04, period: 260, hitOffset: 0.30, breakTarget: 's3_hamFloor', breakDelayTicks: 10, breakY: 62 }],
      // 8) 【終盤決戦②・攻撃判断専用区間】前方安全の高空貫通戦斧①！（通過後に跳んで騎士団をまとめて削る！）
      [19.50, 'shot', { style: 'axe', y: 62, height: 18, width: 34, vx: -150, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 115, survivalCue: null }],
      // 9) 【終盤挽回】第2納骨堂スイッチ（後方の首なし騎士＆下級騎士への2連保険石柱！）
      [20.70, 'dominoChain', { id: 's3_domB', count: 2, gapFromHere: 182, spacing: 68, dir: -1, height: 54, width: 16, fallTicks: 24, chainDelayTicks: 12 }],
      [20.70, 'switch', { width: 88, heroOnly: true, targets: [{ kind: 'domino', id: 's3_domB_0' }] }],
      // 10) 【終盤決着③・95%確殺フィニッシュ】前方安全の高空貫通戦斧・2連撃！（残HP1の重装甲騎士・首なし騎士どちらでも確実に仕留める！）
      [21.65, 'shot', { style: 'axe', y: 62, height: 18, width: 38, vx: -115, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 85, survivalCue: null }],
      [22.85, 'shot', { style: 'axe', y: 62, height: 18, width: 38, vx: -115, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 85, survivalCue: null }],
    ],
  },

  // =========================================================================
  // STAGE 4: 海賊たちの船墓場 [Ver.5.1] (死者6体, HP 2・1・1・1・1・1 = 計7)
  // 4.14sの空白を完全解消！樽連鎖＆シーソー＆船長決戦を21.8秒に凝縮！
  // =========================================================================
  {
    name: '海賊たちの船墓場',
    loot: '黄金の王冠',
    speed: 322,
    seconds: 21.4,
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
      // 1) 前方から転がる大樽（早跳びで後衛ボーリング！）
      [1.85, 'roller', { style: 'barrel', vx: -370, radius: 14, lead: 1.08, pierce: false, useTriggerX: true, cueAtX: -130, survAtX: -46 }],
      // 2) シーソー甲板 ＋ 大砲の高空砲弾！
      [4.10, 'seesaw', { width: 124, maxLift: 34, launchVy: 425, torqueGain: 12.5, heroWeight: 1.7 }],
      [4.50, 'shot', { style: 'cannonball', sourceLook: 'cannon', y: 64, height: 22, width: 22, vx: -295, lead: 1.08, pierce: true, useTriggerX: true }],
      // 3) 放物線砲弾 → 爆発樽① → 誘爆樽②連鎖！
      [6.85, 'barrelBomb', { id: 's4_b1', xOffset: -102, y: 0, width: 30, height: 34, blastRadius: 72, blastTicks: 12, chainRadius: 148, touchDetonate: false }],
      [6.85, 'barrelBomb', { id: 's4_b2', xOffset: -206, y: 0, width: 30, height: 34, blastRadius: 76, blastTicks: 12, chainRadius: 148, chainDelayTicks: 14, touchDetonate: false }],
      [6.85, 'bounce', { style: 'cannonball', sourceLook: 'cannon', vx: -275, vy0: 410, y: 0, gravity: 840, restitution: 0.85, maxBounces: 4, radius: 14, lead: 1.38, pierce: false, useTriggerX: true }],
      // 4) 崩れる甲板 ＋ 着地後の高速砲弾（船長がリスポーン後に共に跳べる間隔で終盤決戦へ繋ぐ！）
      [8.75, 'collapse', { width: 108, delay: 0.30, style: 'deck' }],
      [10.05, 'shot', { style: 'cannonball', sourceLook: 'cannon', y: 12, height: 18, width: 20, vx: -365, lead: 1.02, pierce: false, useTriggerX: true, cueAtX: -50, survAtX: -50 }],
      // 5) 見送り判断（頭上の砲弾）
      [11.95, 'shot', { style: 'cannonball', sourceLook: 'cannon', y: 60, height: 22, width: 22, vx: -305, lead: 1.04, pierce: true, useTriggerX: true }],
      // 6) 低空の大樽回避（船長との駆け引き！）
      [14.05, 'roller', { style: 'barrel', vx: -365, radius: 14, lead: 1.04, pierce: false, useTriggerX: true, cueAtX: -50, survAtX: -50 }],
      // 7) 終盤の接触起爆・爆発樽連鎖！（通常跳びなら回避、早跳びで誘爆狙いも可能！）
      [16.45, 'barrelBomb', { id: 's4_b3', xOffset: 0, y: 0, width: 28, height: 32, blastRadius: 34, blastTicks: 12, chainRadius: 125, touchDetonate: true, cueAtX: -54, survAtX: -54 }],
      [16.45, 'barrelBomb', { id: 's4_b4', xOffset: -94, y: 0, width: 28, height: 32, blastRadius: 74, blastTicks: 12, chainRadius: 135, chainDelayTicks: 14, touchDetonate: false }],
      // 8) 船長決着: 早跳び甲板の穴（船長を海へ叩き落とす！）
      [18.65, 'pit', { width: 72, kind: 'deck', cueAtX: -128, survAtX: -24 }],
      // 9) 脱出の転がる樽
      [20.20, 'roller', { style: 'barrel', vx: -365, radius: 14, lead: 1.06, pierce: false, useTriggerX: true, cueAtX: -50, survAtX: -50 }],
    ],
  },

  // =========================================================================
  // STAGE 5: 東洋の皇帝陵 [Ver.9.0] (死者7体, HP 2・1・1・3・1・3・1 = 計12)
  // 下級キョンシー4体を追加！貫通往復ブーメラン＆3連/2連スイッチ石柱＆2連落下石像＆終盤の高空貫通槍2連撃で爽快感と戦略性を大幅強化！
  // =========================================================================
  {
    name: '東洋の皇帝陵',
    loot: '皇帝の翡翠の玉璽',
    speed: 320,
    seconds: 24.0,
    color: ['#22171c', '#573238', '#edc283', '#86443f'],
    theme: 'palace',
    lane: 492,
    cast: [
      ['jiangshi', 66, 2],
      ['jiangshi', 114, 1, '下級キョンシー'],
      ['jiangshi', 162, 1, '下級キョンシー'],
      ['general', 214, 3],
      ['jiangshi', 266, 1, '下級キョンシー'],
      ['emperor', 320, 3],
      ['jiangshi', 372, 1, '下級キョンシー'],
    ],
    intro: '玉璽を奪った途端、皇帝と武将、そしてキョンシー軍団が迫り来る。往復ブーメランと罠起動スイッチ、終盤の高空槍で一掃しろ！',
    course: [
      // 1) 水平に飛来する槍（早跳びで先頭キョンシーに初撃！）
      [1.90, 'shot', { style: 'spear', y: 14, height: 12, width: 48, vx: -360, lead: 1.04, pierce: false, useTriggerX: true, cueAtX: -140, survAtX: -46 }],
      // 2) 【攻撃判断区間①・集団薙ぎ払い】往復する巨大ブーメラン①（通過後ジャンプで跳ねるキョンシー軍団を往復一掃！）
      [4.30, 'boomerang', { style: 'boomerang', y: 62, width: 36, height: 22, vx: -420, accelX: 270, returnYDelta: -38, lead: 0.90, pierce: true, useTriggerX: true, cueAtX: 55, survivalCue: null }],
      // 3) 低空矢 ＋ 着地先の広い皇帝陵スイッチ① → 3連ドミノ石柱崩壊！（キョンシー＆武将＆皇帝を巻き込む！）
      [6.75, 'shot', { style: 'arrow', y: 12, height: 11, width: 34, vx: -360, lead: 1.02, pierce: false, useTriggerX: true, cueAtX: -140, survAtX: -46 }],
      [7.45, 'dominoChain', { id: 's5_domA', count: 3, gapFromHere: 132, spacing: 68, dir: -1, height: 58, width: 16, fallTicks: 24, chainDelayTicks: 11 }],
      [7.45, 'switch', { width: 96, heroOnly: true, targets: [{ kind: 'domino', id: 's5_domA_0' }] }],
      // 4) 連続する矢（高→低→高。初弾の高空矢も狙いやすい速度で隊列削りが成立！）
      [9.45, 'shot', { style: 'arrow', y: 62, height: 16, width: 34, vx: -195, lead: 1.02, pierce: false, useTriggerX: true }],
      [10.25, 'shot', { style: 'arrow', y: 14, height: 12, width: 34, vx: -360, lead: 1.02, pierce: false, useTriggerX: true, cueAtX: -48, survAtX: -48 }],
      [11.05, 'shot', { style: 'arrow', y: 62, height: 16, width: 34, vx: -220, lead: 1.02, pierce: false, useTriggerX: true }],
      // 5) 巨大石像の口から高空火球 ＋ 皇帝陵スイッチ② → 2連後方ドミノ石柱！
      [12.95, 'shot', { style: 'fireball', sourceLook: 'statueMouth', y: 62, height: 20, width: 28, vx: -190, lead: 1.04, pierce: false, useTriggerX: true, cueAtX: 64, survivalCue: null }],
      [13.85, 'dominoChain', { id: 's5_domB', count: 2, gapFromHere: 168, spacing: 74, dir: -1, height: 68, width: 16, fallTicks: 24, chainDelayTicks: 11 }],
      [13.85, 'switch', { width: 96, heroOnly: true, targets: [{ kind: 'domino', id: 's5_domB_0' }] }],
      // 6) 2連落下石像（武将と皇帝・後衛キョンシーを粉砕！）
      [15.65, 'drop', { style: 'statue', targetGap: 168, hitSec: 15.65, width: 34, height: 44, gravity: 820, fireOffsets: [0, 18], offsetStepX: -78, useTriggerX: true, cueAtX: -120, survivalCue: null }],
      // 7) 巨大ブーメラン第2波（低空往路を回避し、往復軌道で残存部隊を薙ぐ！）
      [17.70, 'boomerang', { style: 'boomerang', y: 16, width: 36, height: 22, vx: -425, accelX: 270, returnYDelta: 46, lead: 0.90, pierce: true, useTriggerX: true, cueAtX: -135, survAtX: -46 }],
      // 8) 崩れる石床（出口側に急な低空槍を置かず、次の高空決戦へ自然に繋ぐ！）
      [19.65, 'collapse', { width: 96, delay: 0.42, style: 'stone' }],
      // 9) 【終盤決着①・攻撃判断専用区間】前方安全の高空貫通槍！（通過後ジャンプで武将・皇帝・残党をまとめて貫く！）
      [21.05, 'shot', { style: 'spear', y: 62, height: 18, width: 48, vx: -145, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 115, survivalCue: null }],
      // 10) 【終盤決着②・仕上げ】第2の高空貫通槍！（残HP1の武将・皇帝を確実に仕留める！）
      [22.85, 'shot', { style: 'spear', y: 62, height: 18, width: 48, vx: -145, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 120, survivalCue: null }],
    ],
  },

  // =========================================================================
  // STAGE 6: 凍りついた古代墳墓 [Ver.9.0] (死者8体, HP 1・1・1・2・1・2・1・3 = 計12)
  // 骸骨ヴァイキング3体を追加！貫通成長雪玉×2連/3連氷柱ドミノ＆床スイッチ×2＆終盤高空貫通氷矢で狙って崩す爽快感を強化！
  // =========================================================================
  {
    name: '凍りついた古代墳墓',
    loot: '伝説の青い宝石',
    speed: 326,
    seconds: 23.8,
    color: ['#0b1424', '#1b364e', '#9dd6f5', '#2f526c'],
    theme: 'ice',
    lane: 500,
    cast: [
      ['viking', 62, 1],
      ['viking', 108, 1],
      ['viking', 154, 1],
      ['warrior', 202, 2],
      ['viking', 250, 1],
      ['priest', 298, 2],
      ['viking', 346, 1],
      ['chief', 396, 3],
    ],
    intro: '青い宝石を抜くと氷の墳墓が吹雪いた。滑る氷床と強風、床スイッチと巨大雪玉ドミノ連鎖でヴァイキング軍団を一網打尽にしろ！',
    course: [
      // 1) 【攻撃判断区間①】高空・非貫通の氷の矢（広猶予で先頭1体を狙撃）
      [1.85, 'shot', { style: 'arrow', y: 62, height: 18, width: 38, vx: -165, lead: 1.06, pierce: false, useTriggerX: true, cueAtX: 60, survivalCue: null }],
      // 2) 強風ゾーン① ＋ 2連氷柱の雨
      [3.95, 'wind', { width: 290, windVx: -105, yMin: 4, yMax: 210 }],
      [4.55, 'drop', { style: 'icicle', targetGap: 158, hitSec: 4.55, width: 22, height: 38, gravity: 840, fireOffsets: [0, 14], offsetStepX: -70, useTriggerX: true, cueAtX: -120, survivalCue: null }],
      // 3) 【名場面①・雪玉ボーリング】貫通成長する巨大雪玉①（早跳びでヴァイキング集団を転がして撃破！）
      [6.85, 'roller', { style: 'snowball', vx: -360, radius: 14, lead: 1.06, pierce: true, growOnHit: true, useTriggerX: true, cueAtX: -140, survAtX: -46 }],
      // 4) 滑る氷床① ＋ 崩れる氷床 ＋ 低空氷矢 ＋ 着地先の床スイッチ①（中後衛へ2連氷柱ドミノ！）
      [9.05, 'iceSlip', { width: 115, speedDelta: 82 }],
      [10.10, 'collapse', { width: 76, delay: 0.44, style: 'ice' }],
      [10.95, 'shot', { style: 'arrow', y: 12, height: 11, width: 34, vx: -360, lead: 1.02, pierce: false, useTriggerX: true, cueAtX: -50, survAtX: -50 }],
      [11.65, 'dominoChain', { id: 's6_domA', count: 2, gapFromHere: 152, spacing: 68, dir: -1, height: 52, width: 16, fallTicks: 24, chainDelayTicks: 12 }],
      [11.65, 'switch', { width: 92, heroOnly: true, targets: [{ kind: 'domino', id: 's6_domA_0' }] }],
      // 5) バネ床 → 空中分離 ＋ 低空貫通氷矢
      [12.60, 'spring', { width: 36, impulse: 445 }],
      [14.20, 'shot', { style: 'arrow', y: 14, height: 12, width: 36, vx: -360, lead: 1.02, pierce: true, useTriggerX: true, cueAtX: -142, survAtX: -50 }],
      // 6) 【名場面②・集団連鎖】滑る氷床② ＋ 巨大雪玉② → 3連氷柱ドミノ崩壊連鎖！（圧縮した中後衛を一網打尽！）
      [15.80, 'iceSlip', { width: 110, speedDelta: 82 }],
      [16.70, 'dominoChain', { id: 's6_dom', count: 3, gapFromHere: 138, spacing: 64, dir: -1, height: 54, width: 16, fallTicks: 24, chainDelayTicks: 12 }],
      [16.70, 'roller', { style: 'snowball', vx: -360, radius: 15, lead: 1.06, pierce: true, growOnHit: true, useTriggerX: true, cueAtX: -145, survAtX: -46 }],
      // 7) 床スイッチ②（雪玉②スポーンより先で安全に起動する2連氷柱！）＋ 強風ゾーン② ＋ 2連氷柱の雨
      [18.65, 'dominoChain', { id: 's6_domB', count: 2, gapFromHere: 150, spacing: 68, dir: -1, height: 54, width: 16, fallTicks: 24, chainDelayTicks: 12 }],
      [18.65, 'switch', { width: 90, heroOnly: true, targets: [{ kind: 'domino', id: 's6_domB_0' }] }],
      [18.70, 'wind', { width: 280, windVx: -105, yMin: 4, yMax: 210 }],
      [19.45, 'drop', { style: 'icicle', targetGap: 168, hitSec: 19.45, width: 22, height: 40, gravity: 840, fireOffsets: [0, 16], offsetStepX: -82, useTriggerX: true, cueAtX: -120, survivalCue: null }],
      // 8) 【終盤決着・攻撃判断専用区間】高空貫通氷矢（同時ターゲット枠で残党＆族長をまとめて一掃！）
      [21.25, 'shot', { style: 'arrow', y: 62, height: 18, width: 38, vx: -145, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 130, survivalCue: null }],
      // 9) 脱出の低空氷矢
      [22.90, 'shot', { style: 'arrow', y: 12, height: 11, width: 34, vx: -360, lead: 1.02, pierce: false, useTriggerX: true, cueAtX: -48, survAtX: -48 }],
    ],
  },

  // =========================================================================
  // STAGE 7: 冥界の王墓 [Ver.6.2] (死者4体, HP 2・2・3・3 = 計10)
  // 終盤の2連高空貫通火球フィニッシュで冥界の番人・冥界の王への確殺＆挽回ルートを完成！
  // =========================================================================
  {
    name: '冥界の王墓',
    loot: '黒曜石の秘宝',
    speed: 332,
    seconds: 26.4,
    color: ['#21151d', '#4c2930', '#f7a363', '#663c43'],
    theme: 'lava',
    lane: 478,
    cast: [
      ['mage', 84, 2],
      ['executioner', 150, 2],
      ['keeper', 218, 3],
      ['king', 290, 3],
    ],
    intro: '黒曜石を掴んだ瞬間、冥界が噴火した！間欠泉・回転火炎棒・溶岩の波をくぐり、終盤の火球ラッシュで冥界の王を撃破しろ！',
    course: [
      // 1) 水平・高速の火の玉（早跳びで1ダメ）
      [1.80, 'shot', { style: 'fireball', y: 15, height: 20, width: 28, vx: -370, lead: 1.04, pierce: false, useTriggerX: true, cueAtX: -145, survAtX: -46 }],
      // 2) 地中から飛び出す巨大な手①（十分な予兆時間と出現枠表示！）
      [4.25, 'hand', { width: 36, openH: 42, activeOffset: -0.06, duration: 0.36, period: 260, warnTicks: 60, cueAtX: -125, survAtX: -72 }],
      // 3) 間欠泉 ＋ 【攻撃判断区間①】高空火の玉
      [6.35, 'geyser', { width: 40, activeOffset: -0.05, duration: 0.14, period: 260, maxH: 132, impulse: 445 }],
      [7.65, 'shot', { style: 'fireball', y: 62, height: 20, width: 30, vx: -195, lead: 1.04, pierce: false, useTriggerX: true, cueAtX: 72, survivalCue: null }],
      // 4) 【攻撃判断区間②】高空・回転火炎棒
      [9.95, 'firebar', { pivotY: 112, armLen: 58, orbs: 4, orbR: 8, period: 170, hitOffset: 0.44, dir: 1, cueAtX: 52, survivalCue: null }],
      // 5) 放物線溶岩弾
      [12.25, 'bounce', { style: 'lavaBall', vx: -315, vy0: 425, y: 0, gravity: 840, restitution: 0.90, maxBounces: 5, radius: 13, lead: 1.36, pierce: true, useTriggerX: true, cueAtX: 65, survivalCue: null }],
      // 6) 溶岩の波（3連噴火で集団削り！）
      [14.65, 'lavaWave', { count: 3, spacing: -66, width: 30, maxH: 44, period: 260, activeOffset: -0.06, stepOffset: 0.08, duration: 0.34, cueAtX: -125, survAtX: -56 }],
      // 7) 溶岩弾の雨（3連落下）
      [17.15, 'drop', { style: 'ember', targetGap: 126, hitSec: 17.15, width: 28, height: 34, gravity: 850, fireOffsets: [0, 14, 28], offsetStepX: -92, useTriggerX: true, cueAtX: -125, survivalCue: null }],
      // 8) 崩れる溶岩橋（急な低空火球を重ねず、次の攻撃判断区間へ綺麗に繋ぐ！）
      [19.35, 'collapse', { width: 92, delay: 0.36, style: 'stone' }],
      // 9) 【終盤決着①・攻撃判断専用区間】高空貫通火球！（HP1の複数体を一斉撃退できる見せ場！）
      [21.10, 'shot', { style: 'fireball', y: 62, height: 20, width: 30, vx: -160, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 115, survivalCue: null }],
      // 10) 地中から飛び出す巨大な手②（単独回避・長め予兆で理不尽死を防止！）
      [22.90, 'hand', { width: 32, openH: 40, activeOffset: -0.06, duration: 0.34, period: 260, warnTicks: 64, cueAtX: -125, survAtX: -72 }],
      // 11) 【終盤決着②】高空貫通火球（粘る冥界の番人・冥界の王をまとめて撃ち抜く！）
      [24.15, 'shot', { style: 'fireball', y: 62, height: 20, width: 30, vx: -145, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 115, survivalCue: null }],
      // 12) 【終盤決着③・最終挽回】出口直前の高空貫通火球（番人・王がHP1で残っても確実に仕留められる！）
      [25.45, 'shot', { style: 'fireball', y: 62, height: 20, width: 30, vx: -150, lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 110, survivalCue: null }],
    ],
  },

  // =========================================================================
  // FINAL STAGE: 死者たちの大逆襲 [Ver.6.3] (死者8体, HP 2・1・1・2・2・1・3・3 = 計15)
  // 高評価の序盤〜中盤(Beats 1-8)を完全維持し、終盤の「跳ねる骸骨の頭」決戦を近接ファラオ(gap 56)＆冥界の王(gap 390)両対応の確実な決着＆2段構え挽回設計へ昇華！
  // =========================================================================
  {
    name: '死者たちの大逆襲',
    loot: 'グリムの財宝',
    speed: 346,
    seconds: 28.6,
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
      // 1) 【ST1名物】高空・非貫通の矢（ファラオ1体だけ狙撃！）
      [1.85, 'shot', { style: 'arrow', y: 58, height: 14, width: 38, vx: -305, lead: 1.04, pierce: false, useTriggerX: true, cueAtX: 28, survivalCue: null }],
      // 2) 【ST1名物】巨大岩 → ドミノ石柱(2本)連鎖！（前衛を爽快に巻き込みつつ後衛ボスは温存！）
      [4.10, 'dominoChain', { id: 'f_domA', count: 2, gapFromHere: 30, spacing: 46, dir: -1, height: 50, width: 16, fallTicks: 22, chainDelayTicks: 16 }],
      [4.10, 'roller', { style: 'boulder', vx: -382, radius: 14, lead: 1.08, pierce: false, useTriggerX: true, cueAtX: -148, survAtX: -50 }],
      // 3) 【ST2名物】流砂 ＋ 巨大蛇
      [6.35, 'quicksand', { width: 112, speedDelta: -85 }],
      [7.45, 'snake', { width: 36, openH: 42, activeOffset: 0.04, duration: 0.36, period: 260, cueAtX: -128, survAtX: -72 }],
      // 4) 【ST4名物】大砲砲弾 → 爆発樽① → 誘爆樽②連鎖！（時間差誘爆で中衛を一掃、皇帝＆王は終盤へ！）
      [9.75, 'barrelBomb', { id: 'f_b1', xOffset: -78, y: 0, width: 30, height: 34, blastRadius: 50, blastTicks: 12, chainRadius: 132, touchDetonate: false }],
      [9.75, 'barrelBomb', { id: 'f_b2', xOffset: -158, y: 0, width: 30, height: 34, blastRadius: 52, blastTicks: 12, chainRadius: 132, chainDelayTicks: 15, touchDetonate: false }],
      [9.75, 'bounce', { style: 'cannonball', sourceLook: 'cannon', vx: -290, vy0: 410, y: 0, gravity: 840, restitution: 0.85, maxBounces: 4, radius: 14, lead: 1.34, pierce: false, useTriggerX: true }],
      // 5) 【ST5名物】巨大ブーメラン往復
      [11.95, 'boomerang', { style: 'boomerang', y: 16, width: 36, height: 22, vx: -445, accelX: 280, returnYDelta: 44, lead: 0.90, pierce: true, useTriggerX: true, cueAtX: -148, survAtX: -52 }],
      // 6) 【ST6名物】強風 ＋ 氷柱の雨
      [14.20, 'wind', { width: 280, windVx: -105, yMin: 4, yMax: 210 }],
      [14.90, 'drop', { style: 'icicle', targetGap: 108, hitSec: 14.90, width: 22, height: 40, gravity: 850, fireOffsets: [0, 22], offsetStepX: -72, useTriggerX: true, cueAtX: -128, survivalCue: null }],
      // 7) 【宝物庫名物】波打つ幽霊の群れ（皇帝を撃破し、冥界の王を残りHP1の最終決戦へ！）
      [17.05, 'ghostSwarm', { style: 'ghostSwarm', y: 66, width: 28, height: 26, vx: -295, waveAmp: 16, waveFreq: 0.11, fireOffsets: [0], lead: 1.04, pierce: true, useTriggerX: true, cueAtX: 46, survivalCue: null }],
      // 8) 【ST7名物】間欠泉 ＋ 崩れる宝物庫の床 ＋ 高速槍
      [19.35, 'geyser', { width: 40, activeOffset: 0.02, duration: 0.14, period: 260, maxH: 130, impulse: 445 }],
      [20.55, 'collapse', { width: 88, delay: 0.34, style: 'stone' }],
      [21.18, 'shot', { style: 'spear', y: 15, height: 12, width: 48, vx: -385, lead: 1.02, pierce: true, useTriggerX: true, cueAtX: -54, survAtX: -54 }],
      // 9) 【最終決戦①】巨大な手（長め予兆0.50sで跳ねる骸骨の頭への切り替えを明瞭化！）
      [23.15, 'hand', { width: 32, openH: 40, activeOffset: 0.04, duration: 0.34, period: 260, warnTicks: 60, cueAtX: -128, survAtX: -72 }],
      // 10) 【最終決戦②】大弧を描く跳ねる骸骨の頭①（頭上安全通過→下降弧で至近のファラオも後方の王も狙い撃てる広猶予！）
      [24.75, 'bounce', { style: 'skull', vx: -180, vy0: 560, y: 0, gravity: 960, restitution: 0.92, maxBounces: 5, radius: 15, lead: 1.80, pierce: true, useTriggerX: true, cueAtX: 135, survivalCue: null }],
      // 11) 【最終決戦③・挽回フィニッシュ】第2の跳ねる骸骨の頭②（1発目を逃しても粘るファラオ・冥界の王を確実に仕留められる！）
      [26.20, 'bounce', { style: 'skull', vx: -165, vy0: 560, y: 0, gravity: 960, restitution: 0.92, maxBounces: 5, radius: 15, lead: 1.80, pierce: true, useTriggerX: true }],
      // 12) 【劇的脱出】ゴール直前の早跳び落とし穴（2発目決着後もゆとりある脱出リズム！）
      [27.60, 'pit', { width: 54, kind: 'deck', cueAtX: -110, survAtX: -28 }],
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
        const telegraphTicks = p.telegraphTicks ?? 50;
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
        const telegraphTicks = p.telegraphTicks ?? 48;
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
          learn: p.learn ?? null,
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
        const telegraphTicks = p.telegraphTicks ?? 48;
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
        const telegraphTicks = p.telegraphTicks ?? 48;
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
        const telegraphTicks = p.telegraphTicks ?? 48;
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
        const telegraphTicks = p.telegraphTicks ?? 54;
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
          warnTicks: p.warnTicks ?? 46,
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
          warnTicks: p.warnTicks ?? 54,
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
          triggerX: x - (p.triggerLead ?? 165),
          warnTicks: p.warnTicks ?? 36,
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
          warnTicks: p.warnTicks ?? 52,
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
            warnTicks: p.warnTicks ?? 48,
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
          warnTicks: p.warnTicks ?? 52,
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
          warnTicks: p.warnTicks ?? 44,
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
          learn: p.learn ?? null,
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

  const actors = chapter.cast.map(([id, gap, hp, customName]) => {
    const [baseName, color, look] = enemies[id];
    return { id, name: customName ?? baseName, color, look, gap, hp: hp ?? 1 };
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
