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

// 各仕掛けの時刻は作者が調整する基準点。ゲーム上の罠は距離と周期で作動する。
const chapters = [
  {
    name:'ファラオの地下墓室', loot:'呪われた黄金のスカラベ', speed:292, seconds:15.6,
    color:['#151626','#234341','#e4bc64','#3a6960'], theme:'tomb', lane:429,
    cast:[['mummy',51],['soldier',100],['pharaoh',205]],
    intro:'金のスカラベをつかんだ。石棺の蓋が、ひとりでに開いた。',
    course:[[2.05,'vault',[205,205]],[3.7,'gate'],[4.98,'guard',148],
      [6.52,'ditch',62],[8.15,'gate'],[9.48,'guard',137],[10.93,'gate'],
      [12.88,'snare',[51,51]],[14.35,'low',27]],
  },
  {
    name:'呪われた密林神殿', loot:'翡翠の偶像', speed:300, seconds:17.2,
    color:['#101d1b','#284839','#a8d889','#476746'], theme:'jungle', lane:465,
    cast:[['spear',55],['mask',93],['shaman',172],['guardian',263]],
    intro:'苔を払って翡翠の偶像を抱えると、蔓の奥で仮面が振り返った。',
    course:[[2.18,'vault',[263,263]],[3.64,'gate'],[5.17,'vault',[172,172]],
      [6.55,'guard',166],[7.9,'gate'],[9.22,'cross',[93,93]],[10.79,'gate'],
      [12.16,'guard',156],[14.64,'snare',[55,55]],[15.98,'ditch',66]],
  },
  {
    name:'中世の地下納骨堂', loot:'騎士の聖杯', speed:307, seconds:17.5,
    color:['#181521','#342a44','#d4a2d5','#534262'], theme:'crypt', lane:416,
    cast:[['knight',48],['headless',100]],
    intro:'宝石の聖杯を抜き取ると、首なし騎士が頭を抱え直した。',
    course:[[1.7,'guard',122],[3.35,'gate'],[4.94,'guard',112],
      [7.28,'cross',[100,100]],[8.40,'guard',104],[9.87,'ditch',62],[11.08,'blade',125],
      [13.19,'guard',188],[14.75,'snare',[48,48]],[16.02,'low',42]],
  },
  {
    name:'海賊たちの船墓場', loot:'黄金の王冠', speed:315, seconds:19.5,
    color:['#111b26','#2c4856','#efba81','#68514a'], theme:'wreck', lane:490,
    cast:[['captain',58],['pirate',104],['gunner',167],['navigator',238],['sailor',298],['sailor',350]],
    intro:'難破船の王冠を被った途端、骸骨船長が総員に追撃を命じた。',
    course:[[2.35,'vault',[238,350]],[3.85,'gate'],[5.2,'guard',168],[6.53,'gate'],
      [8.2,'vault',[167,167]],[9.57,'blade',133],[11.00,'deck',54],[12.24,'gate'],
      [13.61,'cross',[104,104]],[15.05,'guard',159],[16.77,'snare',[58,58]],
      [18.12,'deck',92]],
  },
  {
    name:'東洋の皇帝陵', loot:'皇帝の翡翠の玉璽', speed:319, seconds:20.5,
    color:['#22171c','#573238','#edc283','#86443f'], theme:'palace', lane:442,
    cast:[['jiangshi',56],['general',110],['emperor',178]],
    intro:'玉璽を宝袋へ入れた。赤い柱の向こうで皇帝が目を開けた。',
    course:[[2.26,'gate'],[3.19,'gate'],[4.93,'vault',[178,178]],[6.04,'blade',102],
      [7.28,'lateGate'],[8.55,'veto',[110,110]],[9.29,'gate'],[10.37,'guard',92],
      [12.08,'cross',[110,110]],[13.35,'blade',119],[14.82,'ditch',72],[15.85,'lateGate'],
      [16.92,'lateGate'],[18.13,'snare',[56,56]],[19.24,'low',54]],
  },
  {
    name:'凍りついた古代墳墓', loot:'伝説の青い宝石', speed:326, seconds:22.4,
    color:['#101a2c','#264861','#a8d9f3','#446e86'], theme:'ice', lane:492,
    cast:[['viking',60],['viking',109],['warrior',145],['priest',217],['chief',289]],
    intro:'船葬の宝石を氷から抜くと、凍っていた戦士の指が動いた。',
    course:[[2.13,'vault',[217,289]],[3.45,'guard',143],[4.83,'gate'],
      [6.05,'step',[109,145]],[7.51,'split',[145,145]],[8.4,'lateGate'],
      [10.27,'gate'],[12.13,'cross',[109,109]],[13.35,'gate'],
      [15.05,'gate'],[16.25,'step',[60,60]],[17.47,'dropGate'],
       [19.55,'snare',[60,60]],[20.96,'low',60]],
  },
  {
    name:'冥界の王墓', loot:'黒曜石の秘宝', speed:350, seconds:23.4,
    color:['#21151d','#4c2930','#f7a363','#663c43'], theme:'lava', lane:496,
    cast:[['mage',62],['executioner',119],['keeper',166],['king',245]],
    intro:'黒曜石を手にしたグリムの足元で、溶岩がうなりを上げた。',
    course:[[1.6,'gate'],[3.1,'vault',[245,245]],[4.35,'blade',150],[5.70,'lateGate'],
      [7.14,'veto',[166,166]],[8.30,'vault',[166,166]],[9.45,'guard',130],
      [10.83,'lateGate'],[12.00,'lava',67],[13.12,'gate'],[14.48,'cross',[119,119]],
      [15.46,'lateGate'],[16.59,'blade',86],[18.00,'lava',79],[18.95,'gate'],
      [20.52,'lure',68],[22.03,'lava',103]],
  },
  {
    name:'死者たちの大逆襲', loot:'グリムの財宝', speed:348, seconds:29.3,
    color:['#201626','#49334a','#f3cc72','#76566d'], theme:'vault', lane:521,
    cast:[['pharaoh',60],['mummy',113],['shaman',153],['headless',195],['captain',231],['emperor',302],['chief',350],['king',402]],
    intro:'ここは秘密の宝物庫。だが、扉の向こうには世界中で恨みを買った死者たちがいた。',
    course:[[2.45,'vault',[302,402]],[3.67,'lateGate'],[4.92,'gate'],[5.92,'lateGate'],
      [7.53,'vault',[195,231]],[8.86,'longBlade',142],[11.12,'veto',[153,153]],
      [12.18,'gate'],[13.38,'step',[97,153]],[14.79,'split',[153,153]],[15.59,'lateGate'],
      [16.67,'lateGate'],[17.65,'guard',30],[19.26,'cross',[113,113]],[20.37,'lateGate'],
      [21.65,'blade',121],[22.99,'lava',78],[24.05,'guard',75],[25.63,'snare',[60,60]],
      [26.78,'deck',97],[28.04,'low',65]],
  },
];

const JUMP_TOP = 120;

export function buildStage(chapter, index) {
  const land=[], hazards=[], pits=[], cues=[], judgments=[];
  let height=0, lastGround=-650;
  let lastStep;
  const ticks = distance => Math.round(distance / chapter.speed * PHYSICS.hz);
  const rect = (kind,x,width,y,top,extra={})=>hazards.push({kind,x,width,y,top,...extra});
  const roof = (x,end,kind='roof',cycle={})=>rect(kind,x,end-x,height+58,height+JUMP_TOP,{
    ...(kind==='blade'?{period:168,phase:39}:{}),...cycle,
  });
  const cycle = (from, to, period=240) => ({
    period, phase:(period-((from%period+period)%period))%period, active:to-from,
  });
  const ground = (x,end) => land.push({x,end,level:height});
  const floor = (kind,x,w,h=22) => rect(kind,x,w,height,height+h);
  for(const [seconds,kind,value] of chapter.course) {
    const tick=Math.round(seconds * PHYSICS.hz);
    const x=chapter.speed * tick / PHYSICS.hz;
    const add=(offset=0,terrain=offset,late=offset)=>cues.push({
      kind,tick:tick+ticks(offset),terrain:terrain===null?null:tick+ticks(terrain),
      late:late===null?null:tick+ticks(late),
    });
      // 同じ周期の槍を全員が異なる位置・時刻に通過する。再走でも位相は固定。
    const gate=(offset=0, width=42)=>{
      const start=x+52+offset;
      const period=210;
      const arm=tick+ticks(27+offset);
      const duration=ticks(61);
      rect('pulse',start,width,height,height+24,{
        period,phase:((period-arm%period)%period),active:duration,
      });
    };
    switch(kind) {
      case 'vault': {
        const [near,far]=value;
        // 手前を歩くグリムは槍に備える。後方の組は同じ入力で天井に届く。
        roof(x-far-24,x-near+31,'roof',cycle(tick+4,tick+25));
        gate(29);
        add(0,47,47);
        break;
      }
      case 'gate':
        gate();
        add(-5,16,16);
        break;
      case 'lateGate':
        gate(27,40);
        add(20,34,34);
        break;
      case 'guard':
      case 'blade':
      case 'longBlade': {
        const ceilingKind=kind==='guard'?'roof':'blade';
        // 先頭が通過するあいだ低く、後続が抜ける前に天井へ戻る。
        roof(x-value,x+4,ceilingKind,cycle(tick-ticks(value)-19,tick-ticks(30)));
        // 終端直後の早跳びでは次の槍への対応が遅れる。
        const delay=kind==='longBlade'?180:149;
        gate(delay);
        add(delay-2,delay+10,delay+10);
        break;
      }
      case 'veto': {
        const [near,far]=value;
        roof(x-far-22,x-near+58,'roof',cycle(tick-4,tick+28));
        roof(x-17,x+125,'blade',cycle(tick-20,tick+22));
        judgments.push({kind,tick,reason:'追跡者の頭上に刃があっても、踏み切るとグリムも刃に当たる'});
        break;
      }
      case 'cross': {
        const [near,far]=value;
        roof(x-far-26,x-near+37,'roof',cycle(tick+5,tick+24));
        gate(27);
        add(6,47,47);
        break;
      }
      case 'snare': {
        const [near,far]=value;
        roof(x-far-48,x-15);
        floor('spike',x+97,22,19);
        add(9,56,56);
        break;
      }
      case 'ditch':
      case 'deck':
      case 'lava': {
        const lead=47;
        if(seconds<chapter.seconds*.77) {
          roof(x-80,x-24,'roof',cycle(tick-ticks(71),tick-ticks(23)));
        }
        const edge=x+lead;
        ground(lastGround,edge);
        pits.push({x:edge,end:edge+value,kind:kind==='ditch'?'pit':kind});
        lastGround=edge+value;
        add(index===0 && seconds<10 ? -16 : 0,13,13);
        break;
      }
      case 'step': {
        const end=x+97;
        roof(x-109,x+4,'roof',cycle(tick-ticks(109),tick+ticks(3)));
        ground(lastGround,end);
        floor('wall',end,12,25);
        height+=25;
        lastGround=end;
        lastStep=end;
        add(chapter.theme==='ice' && seconds<10?47:30,43,43);
        break;
      }
      case 'split':
      case 'dropGate': {
        const edge=Math.max(lastStep+50,x-87);
        // 低い床のグリムと、段上・段下で接地状態が違う追跡者を分離する。
        if(kind==='split') {
          const [near,far]=value;
          roof(x-far-25,Math.min(edge-5,x-near+38),'roof',cycle(tick+5,tick+25));
        }
        ground(lastGround,edge);
        height=0;
        lastGround=edge;
        if(kind==='split') add(0,null,null);
        else { gate(28); add(23,31,31); }
        break;
      }
      case 'lure':
        floor('spike',x+127,value);
        add(0,80,80);
        break;
      default:
        floor('low',x+61,value);
        add(0,20,20);
        break;
    }
  }
  const goal=chapter.seconds*chapter.speed;
  ground(lastGround,goal+1200);
  const actors=chapter.cast.map(([id,gap])=>{
    const [name,color,look]=enemies[id];
    return {id,name,color,look,gap};
  });
  return {...chapter,index,goal,land,pits,hazards,cues,actors,judgments};
}

export const STAGES=chapters.map(buildStage);
