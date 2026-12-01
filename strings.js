export const ui = {
  version: 'Ver.4.0',
  title: 'PROJECT GRIM',
  genre: 'ワンボタン・パズルアクション / Ver.4.0',
  hook: '跳べば、死者も跳ぶ。\n多彩な罠と耐久力を見極め、死者を全員撃退して逃げ切れ。',
  start: 'ゲームを始める',
  resume: '続きから始める',
  run: '走り出す',
  retry: 'もう一度走る',
  retryWait: '態勢を立て直し中…',
  next: '次のステージへ',
  back: 'タイトルへ',
  clear: 'ステージクリア',
  failed: '逃走失敗',
  ending: '宝物庫からの脱出',
  epilogue: '崩れ落ちる宝物庫から逃げ切ったグリム。残ったのは数枚の金貨だけ。\nだが、新しい墓を示す地図を拾うと、また目が輝いた。\n「今度こそ楽な仕事だ！」',
  tip: '死者の頭上の♥が耐久力。回避だけのジャンプでは倒しきれない。足元が安全でも死者を罠へ誘おう。',
  jump: '呪いが発動',
  airborne: 'グリムは空中',
  landed: '着地',
  resumeAt: (index, name) => '再開地点　' + ui.stage(index) + '・' + name,
  progress: (cleared, total) => 'クリア済み ' + cleared + ' / ' + total,
  replay: '最初から挑む',
  loot: name => '財宝　' + name,
  stage: index => (index === 7 ? 'FINAL STAGE' : 'STAGE ' + String(index + 1).padStart(2, '0')),
  defeated: count => '撃退 ' + count + ' 体',
  damageCombo: count => count + ' HIT!',
  tally: (count, totalHp) => `追跡者 ${count} 体 / 合計HP ${totalHp}`,
  reasons: {
    spike: '地面のトゲに触れた。',
    pit: '落とし穴に落ちた。',
    deck: '崩れた甲板の隙間へ落ちた。',
    lava: '溶岩の裂け目に落ちた。',
    collapse: '崩落した床から落ちた。',
    roof: '頭上のトゲにぶつかった。',
    blade: '頭上の回転刃に切り裂かれた。',
    low: '低い障害物にぶつかった。',
    wall: '段差を越えられなかった。',
    pulse: '飛び出した槍に触れた。',
    press: '落下してきた石柱に押し潰された。',
    pendulum: '振り子の罠に巻き込まれた。',
    chomp: '食虫植物に噛みつかれた。',
    flame: '噴き上がる火柱に焼かれた。',
    arrow: '前方から飛来した矢に射抜かれた。',
    poisonArrow: '飛来した毒矢に当たった。',
    spear: '水平に飛来した槍に貫かれた。',
    axe: '飛来した戦斧に当たった。',
    cannonball: '飛来した砲弾に吹き飛ばされた。',
    fireball: '飛来した火の玉に焼かれた。',
    boulder: '転がる大岩に轢かれた。',
    ironBall: '鉄球に叩き潰された。',
    barrel: '転がる大樽に巻き込まれた。',
    snowball: '転がる巨大雪玉に飲み込まれた。',
    skull: '転がる骸骨にぶつかった。',
    lavaBall: '弾む溶岩弾に直撃した。',
    rock: '上空からの落石に当たった。',
    icicle: '降り注ぐ氷柱に貫かれた。',
    arrowRain: '矢の雨に射抜かれた。',
    statue: '落下した石像に押し潰された。',
    ember: '落下した炎に焼かれた。',
    remaining: '出口に着いたが、死者が生き残っていた。',
  },
  formatDebrief(summary) {
    const lines = [ui.reasons[summary.cause] || '罠にかかってしまった。'];
    if (summary.cause === 'remaining') {
      const remList = summary.survivors
        .slice(0, 4)
        .map(s => `${s.name}(♥${s.hp}/${s.maxHp})`)
        .join('・');
      const more = summary.survivors.length > 4 ? ` ほか${summary.survivors.length - 4}体` : '';
      lines.push(`残存: ${remList}${more}（残HP ${summary.remainingHp}/${summary.totalHp}）`);
      if (summary.hitCount > 0) {
        const hitLocs = summary.recentHits.map(h => `${h.pct}% ${h.label}`).join(' / ');
        lines.push(`与ダメージ ${summary.hitCount}回（終盤: ${hitLocs}）`);
      } else {
        lines.push('与ダメージ 0回（死者を罠に誘導できていない）');
      }
      const passed = [];
      for (const s of summary.survivors) {
        for (const t of s.passedTraps) {
          const text = `${t.pct}% ${t.label}`;
          if (!passed.includes(text)) passed.push(text);
        }
      }
      if (passed.length) {
        lines.push(`残存者が通過した罠: ${passed.slice(-3).join(' / ')}`);
      }
    } else {
      lines.push(`進行度 ${summary.progressPct}% / 残り死者 ${summary.remainingCount}体（残HP ${summary.remainingHp}/${summary.totalHp}）`);
      if (summary.hitCount > 0) {
        lines.push(`ここまでの与ダメージ: ${summary.hitCount}回`);
      }
    }
    return lines.join('\n');
  },
};
