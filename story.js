// =============================================================================
// PROJECT GRIM Ver.9.2 — FINAL RELEASE CANDIDATE
// Official lore, character profile, Curse of Synchrony, 7 Sealed Relics,
// per-stage intro/clear story text, and ending script.
// Single source of truth for narrative text (stage order, theme keys, actors,
// HP, and loot names remain strictly owned by stages.js).
// =============================================================================

export const WORLD = {
  title: 'PROJECT GRIM',
  concept:
    '欲深い墓荒らしが世界各地の古代墳墓から伝説の財宝を盗み出し、怒り狂う死者たちに追われながら、古代の呪いと危険なトラップを逆手に取って逃げ切るハイスピードなワンボタン・カートゥーンアクション。',
  protagonist: {
    name: 'グリム・バックリー',
    englishName: 'Grim Buckley',
    age: 38,
    occupation: '自称世界一のトレジャーハンター（実態は欲深い墓荒らし）',
    appearance: '小柄でずんぐりとした体型、大きな赤い鼻、無精髭、古びた探検帽とゴーグル、茶色の革製ベスト、巨大な財宝袋',
    personality: '欲深い・臆病・無計画・楽天的・少々間抜け・非常に懲りない。危険は嫌いだが黄金や宝石を見ると恐怖を忘れ、財宝だけは絶対に手放さない。機転と悪運で生き延びている。',
    dream: '莫大な財宝を手に入れ、一生働かずに暮らすこと',
    catchphrase: '「今度こそ楽な仕事だ！」',
  },
  relicsAndMap:
    'かつて世界各地の古代文明が秘密の大宝物殿を封印し、その七つの鍵を各地の墳墓の財宝に組み込んだ。グリムは遺跡で古い地図を拾うが、呪いの警告文をろくに読まずに出発した。',
  curseOfSynchrony: {
    name: '同調の呪い',
    englishName: 'The Curse of Synchrony',
    rule: '跳べば、死者も跳ぶ。',
    summary:
      '第一の財宝である呪われた黄金のスカラベに触れた瞬間に発動。盗人の跳躍と守護者たちの跳躍を強制的に同調させる古代の呪い。跳躍のみが同調対象であり、新たな封印財宝を奪うたびにその守護者へも呪いが連なっていく。',
  },
  motivation:
    '最初の墳墓で呪いの仕組みに偶然気づいたグリムは、呪いを逆手に取って死者たちを罠へ誘導できると過信。欲深さと根拠のない自信のまま、七つの財宝すべてを奪う冒険を続ける。',
  deadIncapacitation:
    'ゲーム中でHPがゼロになった死者は一時的に無力化されて追跡不能になるだけで、完全消滅するわけではない。そのため過去の主要死者たちはFINAL STAGEで再び呼び戻され、エンディングでも悔しがる姿を見せる。',
  finalVaultConvergence:
    '七つの封印財宝が揃うと秘密の大宝物殿の封印が解けると同時に最後の防衛機構が発動。強い執念を持つ八体の主要死者（黄金のスカラベに結びつくファラオとミイラの二体を含む）が呼び戻される。',
  endingResolution:
    '八体の死者を全員撃退して出口へ到達すると防衛機構は停止し、同調の呪いは解除される。グリムは莫大な財宝を手に入れるが、財宝の山には別の呪われた頭蓋骨が紛れ込んでいた。',
};

export const TITLE_COPY = {
  main: '跳べば、死者も跳ぶ。',
  sub: '避けた罠に、敵だけを誘い込め。七つの伝説の財宝を奪い、怒り狂う死者たちを罠へ落として逃げ切れ！',
};

export const SEAL_RELIC_TOTAL = 7;

// Keyed by stage.theme from stages.js (never duplicates actors, HP, or loot names)
export const STAGE_STORIES = {
  tomb: {
    isOpening: true,
    isFinal: false,
    isSealRelic: true,
    recommendedArt: 'intro_tomb.png',
    story:
      '七つの伝説の財宝を求め、墓荒らしのグリム・バックリーは古代墳墓へ。黄金のスカラベを掴んだ瞬間、死者たちが蘇った！ しかも、グリムが跳べば死者たちも跳ぶという奇妙な呪いが発動した。',
    quote: '「今度こそ楽な仕事だ！ ……って、なんだこりゃ！？」',
    controls: 'SPACE・クリック・タップでジャンプ。死者たちも一斉に跳ぶ——避けた罠に敵だけを誘い込み、全員撃退して出口へ逃げ切れ！',
    hint: '高い矢は通過後に跳んで後方の死者を狙おう。床スイッチや大岩の連鎖も利用できる。死者の頭上のハートは耐久力だ。',
    clearStory: '呪いを逆手に取って逃げ切ったグリム。黄金のスカラベを持ち出し、早くも次の財宝へ！',
  },
  jungle: {
    isOpening: false,
    isFinal: false,
    isSealRelic: true,
    recommendedArt: 'intro_jungle.png',
    story:
      '呪いさえ利用すれば怖いものなし！ そう思ったグリムは密林神殿へ。翡翠の偶像を奪った途端、守護者たちと巨大な食虫植物が目を覚ました！',
    quote: '「植物まで怒るなんて聞いてないぞ！」',
    controls: null,
    hint: '流砂、石柱スイッチ、高空の毒矢を利用して死者たちの隊列を崩そう。',
    clearStory: '翡翠の偶像を持ち出すことに成功。グリムは自分を天才的な墓荒らしだと思い始めた。',
  },
  crypt: {
    isOpening: false,
    isFinal: false,
    isSealRelic: true,
    recommendedArt: 'intro_crypt.png',
    story:
      '古い城の地下納骨堂で黄金の聖杯を発見！ グリムが聖杯を抜き取ると、重装甲の騎士と、自分の頭を抱えた首なし騎士が立ち上がった。',
    quote: '「頭がなくても追いかけてくるのかよ！」',
    controls: null,
    hint: '床スイッチ、ハンマー、崩落足場、高空の戦斧を利用し、頑丈な騎士たちを狙い分けよう。',
    clearStory: '騎士たちを振り切り、聖杯を持ち出したグリム。財宝袋はますます重くなる。',
  },
  wreck: {
    isOpening: false,
    isFinal: false,
    isSealRelic: true,
    recommendedArt: 'intro_wreck.png',
    story:
      '難破船に眠る黄金の王冠を見つけたグリム。得意げに頭へ載せてみた瞬間、骸骨船長が蘇り、海賊団に猛烈な砲撃を命じた！',
    quote: '「ちょっと被ってみただけだって！」',
    controls: null,
    hint: '大砲の砲弾、爆薬樽の誘爆、シーソー甲板を利用して海賊団を撃退しよう。',
    clearStory: '黄金の王冠も財宝袋へ。グリムの欲深さには、もはや歯止めが利かない。',
  },
  palace: {
    isOpening: false,
    isFinal: false,
    isSealRelic: true,
    recommendedArt: 'intro_palace.png',
    story:
      '豪華な地下宮殿に忍び込んだグリムは、皇帝の翡翠の玉璽を発見。奪った途端、武将とキョンシーだけでなく、皇帝自身まで蘇った！',
    quote: '「皇帝陛下！ お話は走りながらで！」',
    controls: null,
    hint: '往復ブーメラン、罠起動スイッチ、落下石像、終盤の高空槍を利用しよう。',
    clearStory: '皇帝の怒りから逃れ、翡翠の玉璽を持ち出した。宝物殿への道は近づいている。',
  },
  ice: {
    isOpening: false,
    isFinal: false,
    isSealRelic: true,
    recommendedArt: 'intro_ice.png',
    story:
      '極寒の墳墓で巨大な青い宝石を発見！ グリムが凍りついた祭壇から引き抜くと、吹雪が巻き起こり、ヴァイキングの死者たちが目を覚ました。',
    quote: '「寒い！ 怖い！ でも、この宝石は渡さん！」',
    controls: null,
    hint: '滑る氷床、強風、氷柱、床スイッチ、バネ台、巨大雪玉の連鎖を利用しよう。',
    clearStory: '凍えながらも青い宝石を持ち出したグリム。地図が示す最後の財宝は、なんと冥界にあった。',
  },
  lava: {
    isOpening: false,
    isFinal: false,
    isSealRelic: true,
    recommendedArt: 'intro_lava.png',
    story:
      '最後の財宝を求め、ついに冥界へやって来たグリム。黒曜石の秘宝を掴んだ瞬間、冥界が揺れ、怒り狂う冥界の王が立ち上がった！',
    quote: '「一生遊んで暮らすためなら、地獄だって行ってやる！」',
    controls: null,
    hint: '間欠泉、回転ファイアバー、溶岩波、巨大な骸骨の手、終盤の火球を利用しよう。',
    clearStory:
      '七つの財宝が揃った！ 紫色の光が地図を照らし、秘密の大宝物殿への道が現れた。しかし、財宝袋の中では呪いが不気味に脈打っていた。',
    clearStoryPartial:
      '黒曜石の秘宝を持ち出したグリム！ だが財宝袋の中では、古代の呪いが不気味に脈打っていた。',
    nextAction: '最後の宝物殿へ',
  },
  vault: {
    isOpening: false,
    isFinal: true,
    isSealRelic: false,
    recommendedArt: 'intro_vault.png',
    story:
      '七つの財宝によって、ついに秘密の大宝物殿が開いた！ だが、最後の防衛機構が発動。これまで撃退した八体の死者が再び集結した。財宝もグリムも、今度こそ逃がさないつもりだ！',
    quote: '「今度こそ楽な仕事だ！ ……お前ら、またかよ！？」',
    controls: null,
    hint: 'これまでの罠を使いこなせ！ 八体の死者を全員撃退し、莫大な財宝とともに出口へたどり着け！',
    clearStory: null,
  },
};

export const ENDING_STORY = {
  eyebrow: '全8ステージクリア',
  heading: '懲りない墓荒らし',
  epilogue:
    'ついに呪いを解き、莫大な財宝を手に入れたグリム。これで一生、働かずに暮らせる！ しかし、財宝の中には別の呪いが眠っていた……。',
  quote: '「次もきっと、楽な仕事だ！」',
  finale: 'THE END...?',
  credit: 'Created by NOX LUME STUDIO',
  action: 'タイトルへ',
};

export function getStageStory(theme) {
  return STAGE_STORIES[theme] || null;
}

/**
 * Counts unique cleared stages among the 7 Sealed Relics (ST1-ST7 only).
 * Never uses the current stage number directly and never includes FINAL STAGE (vault).
 */
export function countCollectedRelics(clearedIndices, stages) {
  const unique = new Set();
  for (const idx of clearedIndices ?? []) {
    const st = stages?.[idx];
    if (st && STAGE_STORIES[st.theme]?.isSealRelic) {
      unique.add(idx);
    }
  }
  return { collected: unique.size, total: SEAL_RELIC_TOTAL };
}
