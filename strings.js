export const ui = {
  version: 'Ver.10.0',
  edition: 'GAME JAM EDITION',
  title: 'PROJECT GRIM',
  genre: 'Ver.10.0 GAME JAM EDITION',
  genreLabel: 'ワンボタン・トラップアクション',
  credit: 'Developed by NOX LUME STUDIO',
  copyright: '© 2026 NOX LUME STUDIO',
  hook: '避けた罠に、敵だけを誘い込め。七つの伝説の財宝を奪い、怒り狂う死者たちを罠へ落として逃げ切れ！',
  start: 'ゲームを始める',
  resume: '続きから始める',
  run: '走り出す',
  retry: 'もう一度走る',
  retryWait: '態勢を立て直し中…',
  next: '次のステージへ',
  nextVault: '最後の宝物殿へ',
  back: 'タイトルへ',
  clear: 'ステージクリア',
  failed: '逃走失敗',
  ending: '懲りない墓荒らし',
  pauseTitle: '一時停止',
  pauseStory: 'ちょっと一息。準備ができたら逃走を再開しよう。\n（SPACE / クリック / P / ESC で再開）',
  resumePlay: '逃走を再開',
  grimCatchphrase: '「今度こそ楽な仕事だ！」',
  epilogue: 'ついに呪いを解き、莫大な財宝を手に入れたグリム。これで一生、働かずに暮らせる！ しかし、財宝の中には別の呪いが眠っていた……。',
  tip: '死者の頭上の♥が耐久力。高く飛ぶ矢は見送るだけでなく、通過後に跳べば後方の死者を狙える。スイッチや崩れる床は踏んで走り抜けるのも手だ。',
  jump: '一斉ジャンプ！',
  airborne: '空中（着地待ち）',
  buffered: '着地ジャンプ予約',
  landed: '着地・跳躍OK',
  lastOne: name => `あと1体！ ${name} を仕留めろ！`,
  allDefeated: '死者全滅！出口へ走れ！',
  chainLabel: type => ({
    'switch->domino': 'スイッチ連鎖！',
    'switch->collapse': '氷床崩落連鎖！',
    'switch->spawner': '氷柱落下連鎖！',
    'boulder->domino': '大岩ドミノ連鎖！',
    'snowball->domino': '雪玉ドミノ連鎖！',
    'cannonball->explosion': '砲弾直撃・大爆発！',
    'chainBarrel->explosion': '誘爆連鎖！',
    'deadTouch->explosion': '火薬樽起爆！',
    'hammer->collapse': 'ハンマー床破壊！',
    'seesaw->launch': 'シーソー打ち上げ！',
  }[type] || '連鎖発動！'),
  resumeAt: (index, name) => '再開地点　' + ui.stage(index) + '・' + name,
  progress: (cleared, total) => 'クリア済み ' + cleared + ' / ' + total,
  replay: '最初から挑む',
  loot: name => '財宝　' + name,
  relicProgress: (collected, total) => `伝説の財宝 ${collected}/${total}`,
  stage: index => (index === 7 ? 'FINAL STAGE' : 'STAGE ' + String(index + 1).padStart(2, '0')),
  // Cumulative clear/fail tally (never falsely labeled as simultaneous!)
  totalDefeated: (defeated, total) => `撃退 ${defeated} / ${total}体`,
  // In-game simultaneous/chain defeat callout (only >= 2 in same burst/chain!)
  multiDefeat: (count, causeLabel = '') => {
    if (count >= 2) return causeLabel ? `同時撃退 ${count}体!!（${causeLabel}）` : `同時撃退 ${count}体!!`;
    return causeLabel ? `${causeLabel}で撃破！` : '撃退！';
  },
  finalKillSub: (label, actorName, chainType = null) => {
    if (chainType) return `${label}で撃破！（${ui.chainLabel(chainType)}・${actorName}）`;
    return `${label}で撃破！（${actorName}）`;
  },
  hintAction: kind => ({
    overhead: '通過後に跳ぶ',
    switch: '跳ばずに踏む',
    ground: '早跳び狙い',
  }[kind] || '狙い直し'),
  damageCombo: count => (count >= 2 ? `${count}連続 HIT!` : '1 HIT!'),
  tally: (count, totalHp) => `追跡者 ${count} 体 / 合計HP ${totalHp}`,
  reasons: {
    spike: '地面のトゲに触れた。',
    pit: '落とし穴に落ちた。',
    deck: '崩れた甲板の隙間へ落ちた。',
    lava: '溶岩の裂け目に落ちた。',
    collapse: '崩落した床から落ちた。',
    roof: '頭上のトゲにぶつかった。',
    blade: '頭上の回転刃に切り裂かれた。',
    gear: '巨大な歯車に巻き込まれた。',
    low: '低い障害物にぶつかった。',
    wall: '段差を越えられなかった。',
    pulse: '飛び出した槍に触れた。',
    press: '落下してきた石柱に押し潰された。',
    pendulum: '振り子の罠に巻き込まれた。',
    hammer: '振り子ハンマーに吹き飛ばされた。',
    firebar: '回転する火炎棒に焼かれた。',
    chomp: '食虫植物に噛みつかれた。',
    snake: '地中から飛び出した巨大蛇に噛まれた。',
    hand: '地中から伸びた巨大な手に捕まった。',
    mimic: '宝箱に化けたミミックに噛みつかれた。',
    flame: '噴き上がる火柱に焼かれた。',
    lavaWave: '押し寄せる溶岩の波に飲まれた。',
    arrow: '前方から飛来した矢に射抜かれた。',
    poisonArrow: '飛来した毒矢に当たった。',
    spear: '水平に飛来した槍に貫かれた。',
    axe: '飛来した戦斧に当たった。',
    boomerang: '往復する巨大ブーメランに当たった。',
    cannonball: '飛来した砲弾に吹き飛ばされた。',
    fireball: '飛来した火の玉に焼かれた。',
    boulder: '転がる大岩に轢かれた。',
    ironBall: '跳ねる鉄球に叩き潰された。',
    barrel: '転がる大樽に巻き込まれた。',
    snowball: '転がる巨大雪玉に飲み込まれた。',
    skull: '跳ねる骸骨の頭にぶつかった。',
    lavaBall: '弾む溶岩弾に直撃した。',
    rock: '上空からの落石に当たった。',
    icicle: '降り注ぐ氷柱に貫かれた。',
    arrowRain: '矢の雨に射抜かれた。',
    statue: '落下した石像に押し潰された。',
    ember: '溶岩弾の雨に焼かれた。',
    lightning: '落雷に打たれた。',
    ghostSwarm: '波打つ幽霊の群れに取り憑かれた。',
    domino: '倒れてきたドミノ石柱に押し潰された。',
    explosion: '樽の爆発に巻き込まれた。',
    barrelBomb: '爆発する樽に巻き込まれた。',
    remaining: '出口に着いたが、死者が生き残っていた。',
  },
  formatDebrief(summary) {
    const lines = [ui.reasons[summary.cause] || '罠にかかってしまった。'];
    const remList = summary.survivors
      .slice(0, 3)
      .map(s => `${s.name}(♥${s.hp}/${s.maxHp})`)
      .join('・');
    const more = summary.survivors.length > 3 ? ` ほか${summary.survivors.length - 3}体` : '';

    if (summary.cause === 'remaining') {
      lines.push(`残存: ${remList}${more}（残HP ${summary.remainingHp}/${summary.totalHp}）`);
      if (summary.hitCount > 0) {
        const hitLocs = summary.recentHits.map(h => `${h.pct}% ${h.label}`).join(' / ');
        lines.push(`与ダメージ ${summary.hitCount}回（直近: ${hitLocs}）`);
      } else {
        lines.push('与ダメージ 0回（回避だけでは死者を削り切れない）');
      }
      const passed = [];
      for (const s of summary.survivors) {
        for (const t of s.passedTraps) {
          const action = t.hintKind === 'overhead' ? '（通過後に跳ぶ）' : t.hintKind === 'ground' ? '（早跳び狙い）' : '';
          const text = `${t.pct}% ${t.label}${action}`;
          if (!passed.includes(text)) passed.push(text);
        }
      }
      if (passed.length) {
        lines.push(`残存者が素通り: ${passed.slice(-2).join(' / ')}`);
      }
      if (summary.unpressedSwitches > 0) {
        lines.push(`未作動の床スイッチ ${summary.unpressedSwitches}箇所（跳ばずに踏むと後方へ連鎖）`);
      }
    } else {
      lines.push(`進行度 ${summary.progressPct}% / 残り死者 ${summary.remainingCount}体（残HP ${summary.remainingHp}/${summary.totalHp}）`);
      if (summary.hitCount > 0) {
        const lastHit = summary.recentHits[summary.recentHits.length - 1];
        lines.push(`与ダメージ ${summary.hitCount}回（直近: ${lastHit.pct}% ${lastHit.label}）`);
      } else if (summary.progressPct >= 20) {
        lines.push('与ダメージ 0回（スイッチ・早跳び・高空罠への誘導を試そう）');
      }
      if (summary.unpressedSwitches > 0) {
        lines.push(`跳び越えた踏みスイッチ ${summary.unpressedSwitches}箇所（地上通過で作動）`);
      }
    }
    return lines.join('\n');
  },
};
