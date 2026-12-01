import { PHYSICS } from './stages.js?v=20261201-2';
import { trapAt } from './engine.js?v=20261201-2';
import { assets, paintAsset } from './assets.js?v=20261201-2';

export const VIEW = { width:1120, height:520, floor:400 };
const { width:W,height:H,floor:F } = VIEW;

function polygon(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function box(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x,y,w,h);
}

function circle(ctx, color, x, y, radius) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x,y,radius,0,Math.PI*2);
  ctx.fill();
}

function arch(ctx, color, x, y, w, depth) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x,y + depth);
  ctx.lineTo(x,y + w*.65);
  ctx.quadraticCurveTo(x,y + w*.24,x+w/2,y);
  ctx.quadraticCurveTo(x+w,y+w*.24,x+w,y+w*.65);
  ctx.lineTo(x+w,y+depth);
  ctx.closePath();
  ctx.fill();
}

function backdrop(ctx, stage, camera, time, cover) {
  const [dark, base, gold, stone] = stage.color;
  const light = ctx.createLinearGradient(0,0,0,H);
  light.addColorStop(0,dark);
  light.addColorStop(.63,base);
  light.addColorStop(1,dark);
  box(ctx,light,0,0,W,H);
  if (paintAsset(ctx,assets.backgrounds[stage.theme],0,0,W,H,time)) return;
  const glow = ctx.createRadialGradient(W*.71,225,0,W*.71,225,500);
  glow.addColorStop(0,gold+'52');
  glow.addColorStop(.57,gold+'12');
  glow.addColorStop(1,dark+'00');
  box(ctx,glow,0,0,W,H);

  for(let i=-1;i<8;i++) {
    const x=i*226-((camera*.16%226+226)%226);
    arch(ctx, dark+'a6',x+17,cover?47:78,191,F);
    arch(ctx, stone+'63',x+27,cover?62:92,171,F);
    arch(ctx, dark+'df',x+34,cover?76:108,157,F);
    box(ctx,stone+'64',x+10,F-39,212,8);
    box(ctx,dark+'5a',x+4,F-30,225,18);
  }

  const stagger=(camera*.39%289+289)%289;
  for(let i=-1;i<6;i++) {
    const x=i*289-stagger;
    switch (stage.theme) {
      case 'jungle':
        polygon(ctx,dark+'d9',[[x,0],[x+47,0],[x+57,207],[x+143,410],[x+7,410],[x+23,172]]);
        for(let j=0;j<5;j++) circle(ctx,base+'d0',x+43+j*35,52+Math.sin(j+i)*28,43);
        break;
      case 'ice':
        polygon(ctx,stone+'ac',[[x+12,F],[x+45,263],[x+77,320],[x+122,192],[x+159,F]]);
        polygon(ctx,gold+'68',[[x+122,192],[x+109,F],[x+159,F]]);
        polygon(ctx,dark+'ef',[[x+146,0],[x+238,0],[x+195,151]]);
        break;
      case 'wreck':
        polygon(ctx,dark+'de',[[x+18,F],[x+81,235],[x+268,268],[x+229,329],[x+135,F]]);
        box(ctx,stone+'c9',x+153,116,8,177);
        polygon(ctx,stone+'87',[[x+164,118],[x+248,249],[x+160,232]]);
        break;
      default:
        box(ctx,stone+'a8',x+5,122,44,F);
        box(ctx,dark+'a9',x+10,122,9,F);
        box(ctx,gold+'60',x-1,125,55,6);
        box(ctx,gold+'55',x-1,F-34,55,5);
        if(stage.theme==='lava') {
          for(let j=0;j<7;j++) {
            ctx.strokeStyle=dark+'e8'; ctx.lineWidth=4; ctx.beginPath();
            ctx.ellipse(x+116+j*7,26+j*19,6,12,-.3,0,Math.PI*2);ctx.stroke();
          }
        } else if(stage.theme==='palace') {
          box(ctx,gold+'52',x+100,90,87,5);
          box(ctx,stone+'c8',x+119,98,49,92);
          polygon(ctx,gold+'9b',[[x+126,107],[x+162,107],[x+144,132]]);
        } else {
          const symbol = stage.theme==='crypt' ? '✦' : stage.theme==='vault' ? '◇' : '◈';
          ctx.font='48px Georgia'; ctx.fillStyle=gold+'56';ctx.fillText(symbol,x+112,185);
        }
    }
    const torchX=x+stage.lane*.34, torchY=271;
    const aura=ctx.createRadialGradient(torchX,torchY,0,torchX,torchY,86);
    aura.addColorStop(0,gold+'56');aura.addColorStop(1,gold+'00');
    box(ctx,aura,torchX-86,torchY-86,172,172);
    polygon(ctx,stone,[[torchX-8,torchY+6],[torchX+8,torchY+6],[torchX+3,torchY+23],[torchX-3,torchY+23]]);
    const lick=Math.sin(time*10+i)*4;
    polygon(ctx,gold,[[torchX-6,torchY+5],[torchX-7,torchY-4],[torchX+lick,torchY-19],[torchX+7,torchY-4],[torchX+5,torchY+5]]);
    circle(ctx,'#ffe2a1',torchX,torchY,3);
  }

  for(let i=0;i<50;i++) {
    const x=((i*137+79-camera*(i%3+1)*.064-time*(5+i%4))%W+W)%W;
    const y=(i*73)%390+36+4*Math.sin(time+i);
    circle(ctx,gold+(i%3?'54':'91'),x,y,i%4===0?1.6:.8);
  }
}

function titleMotif(ctx, stage, time) {
  const x=872,y=245;
  const c=stage.color[2];
  ctx.save();
  ctx.translate(x,y);
  ctx.strokeStyle=c+'65';
  for(const r of [114,129,145]) {
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
  }
  for(let i=0;i<40;i++) {
    ctx.save();ctx.rotate(i*Math.PI/20);
    box(ctx,c+'9b',-1,-145,2,i%5===0?16:5);
    ctx.restore();
  }
  arch(ctx,'#13151bdd',-75,-120,150,246);
  arch(ctx,'#846b4f',-65,-108,130,231);
  arch(ctx,'#211a27',-61,-101,122,228);
  polygon(ctx,'#76502f',[[-65,106],[-61,-11],[-49,-66],[-26,-90],[0,-96],[26,-90],[49,-66],[61,-11],[65,106]]);
  polygon(ctx,'#2a232d',[[-49,96],[-47,-14],[-33,-66],[0,-88],[33,-66],[47,-14],[49,96]]);
  ctx.save();
  ctx.translate(0,-16 + 5*Math.sin(time*2));
  polygon(ctx,'#f5d18d',[[0,-34],[25,-13],[20,14],[0,33],[-20,14],[-25,-13]]);
  polygon(ctx,'#8e623d',[[0,-27],[13,-10],[10,13],[0,24],[-10,13],[-13,-10]]);
  polygon(ctx,'#58a89b',[[0,-17],[8,-6],[4,13],[0,18],[-4,13],[-8,-6]]);
  ctx.restore();
  ctx.restore();
}

function course(ctx, stage, camera, tick, time) {
  const [, base, gold, stone]=stage.color;
  for(const pit of stage.pits) {
    if(pit.end<camera || pit.x>camera+W) continue;
    const x=pit.x-camera,w=pit.end-pit.x;
    box(ctx,'#0b0b14',x,F,w,H-F);
    if(pit.kind==='lava') {
      box(ctx,'#912e43',x,F+65,w,H-F-65);
      for(let j=0;j<w;j+=17) circle(ctx,'#ec6b46',x+j,F+70+Math.sin(j+time*7)*5,7);
    } else if(pit.kind==='deck') {
      for(let j=0;j<10;j++) {
        const drop=(time*48+j*9)%90;
        box(ctx,j%2?stone:base,x+(j*49)%w,F+16+drop,7,3);
      }
    }
  }
  for(const p of stage.land) {
    if(p.end<camera || p.x>camera+W) continue;
    const x=Math.max(-5,p.x-camera), end=Math.min(W+5,p.end-camera);
    const top=F-p.level;
    box(ctx,base,x,top,end-x,H-top);
    box(ctx,stone,x,top+4,end-x,18);
    box(ctx,stage.theme==='ice'?'#e1faff':gold,x,top,end-x,stage.theme==='ice'?4:2);
    for(let row=0;row<3;row++) {
      box(ctx,'#0a0a133b',x,top+24+row*32,end-x,3);
      for(let world=Math.floor(Math.max(camera,p.x)/75)*75-(row%2)*37;world<p.end && world<camera+W;world+=75) {
        if(world>p.x) box(ctx,'#1010216e',world-camera,top+25+row*32,3,31);
      }
    }
  }
  for(const trap of stage.hazards) {
    if(trap.x+trap.width<camera || trap.x>camera+W) continue;
    const active=trapAt(trap,tick);
    const r=active??trap;
    const x=r.x-camera, y=F-r.top, w=r.width, h=r.top-r.y;
    const overhead=r.kind==='roof'||r.kind==='blade';
    const warning=r.active!==undefined && (tick+r.phase)%r.period>=r.period-54;
    if (overhead) {
      const outline=active?'#ffbc94':warning?'#ffd777':'#b9a0af';
      for(const edge of [x,x+w]) {
        // 床の標は危険域の境界で、ジャンプの正解位置は示さない。
        ctx.strokeStyle=outline+(active||warning?'b8':'64');
        ctx.lineWidth=1;
        ctx.setLineDash([4,7]);
        const groundMark=F-(trap.y-58);
        ctx.beginPath();ctx.moveTo(edge,y+h);ctx.lineTo(edge,groundMark);ctx.stroke();
        ctx.setLineDash([]);
        box(ctx,outline,edge-2,groundMark-6,4,7);
      }
    }
    if(overhead && !active) {
      box(ctx,'#655266',x,y-5,w,9);
      box(ctx,warning?'#ffca79':'#947a8d',x,y,w,3);
      if(warning) {
        const phase=(tick+r.phase)%r.period;
        box(ctx,'#ffdf8c',x,y+6,w*(phase-(r.period-54))/54,3);
      }
      continue;
    }
    if (active && paintAsset(ctx,assets.traps[trap.kind],x,y,w,h,time)) continue;
    if (r.kind==='roof' || r.kind==='spike' || r.kind==='pulse') {
      const roof=r.kind==='roof';
      const pulse=r.kind==='pulse';
      const teeth=Math.ceil(w/(roof?17:12));
      if(roof) box(ctx,stone,x,y-6,w,10);
      else box(ctx,pulse?'#e9bb76':'#a86459',x,F-r.y-4,w,4);
      if(pulse) {
        const phase=(tick+r.phase)%r.period;
        const lamp=active?'#fff0aa':warning && Math.floor(tick/6)%2===0?'#fff0aa':'#dda36e';
        box(ctx,'#3a2336',x-5,y+h-8,w+10,14);
        box(ctx,lamp,x-5,y+h-8,w+10,3);
        for(let lx=x+3;lx<x+w;lx+=12) box(ctx,lamp,lx,y+h-4,5,5);
        if(warning) box(ctx,'#ffdc7d',x,y+h-12,w*(phase-(r.period-54))/54,3);
      }
      if (!pulse || active) {
        for(let j=0;j<teeth;j++) {
          const a=x+j*w/teeth,b=x+(j+1)*w/teeth,m=(a+b)/2;
          const points=roof?[[a,y],[b,y],[m,y+h]]:[[a,y+h],[b,y+h],[m,y]];
          polygon(ctx,'#f19776',points);
          polygon(ctx,'#b85f59',[points[0],points[2],[(a+b)/2,roof?y:y+h]]);
        }
      }
    } else if (r.kind==='blade') {
      box(ctx,'#665060',x,y-6,w,8);
      const blades=Math.ceil(w/52);
      const span=w/blades;
      for(let i=0;i<blades;i++) {
        const cx=x+span*(i+.5),cy=y+h/2;
        const ring=Math.min(span,h)/2;
        const teeth=[];
        for(let j=0;j<24;j++) {
          const angle=j*Math.PI/12+time*6;
          const radius=ring*(j%2?.77:1);
          teeth.push([cx+Math.cos(angle)*radius,cy+Math.sin(angle)*radius]);
        }
        polygon(ctx,'#f49880',teeth);
        circle(ctx,'#863b4b',cx,cy,ring*.56);
        circle(ctx,'#ffd1a0',cx,cy,ring*.16);
      }
      box(ctx,'#f4988082',x,y+h-2,w,2);
    } else if(r.kind==='low') {
      box(ctx,'#a86a59',x,y,w,h);
      box(ctx,'#f7bf90',x,y,w,3);
      polygon(ctx,'#5c4858',[[x+3,y+h-3],[x+w-4,y+4],[x+w-4,y+h-3]]);
    } else {
      box(ctx,'#fff5c9',x-2,y-1,4,h+2);
      box(ctx,'#fff5c9',x-2,y-1,w+4,3);
      for(let i=5;i<h-2;i+=7) box(ctx,'#eeaf79',x+3,y+i,w-3,3);
    }
  }
  const gx=stage.goal-camera;
  if(gx>=-120 && gx<W+20) {
    arch(ctx,gold,gx-22,F-150,86,150);
    arch(ctx,base,gx-17,F-143,76,143);
    box(ctx,gold,gx,F-139,3,139);
    ctx.fillStyle='#ffdda2';ctx.font='bold 15px system-ui';ctx.fillText('出口',gx+10,F-91);
  }
}

function paintActor(ctx, body, camera, time) {
  const x=body.x-camera, y=F-body.y, color=body.color;
  const phase=time*20+(body.gap??0)/34;
  const state=body.grounded?'run':body.vy>0?'jump':'fall';
  const settle=Math.max(0,1-(time-body.landed/PHYSICS.hz)*10);
  const motion=body.grounded?Math.sin(phase)*3:0;
  ctx.save();
  ctx.translate(x,y);
  if (!paintAsset(ctx,assets.actors[body.id]?.[settle>.2?'land':state],0,0,42,52,time)) {
    circle(ctx,'#d3bc9770',-7-Math.abs(motion)*4,1,body.grounded?2:0);
    const stride=body.grounded ? Math.sin(phase)*8 : -5;
    ctx.strokeStyle=body.look==='grim'?'#ae8062':color;
    ctx.lineWidth=4;
    ctx.lineCap='round';
    for(const dir of [-1,1]) {
      ctx.beginPath();
      ctx.moveTo(dir*4,-12 + settle*2);
      ctx.lineTo(dir*4+stride*dir*.65,-6);
      ctx.lineTo(dir*4+stride*dir, -(body.grounded?1+Math.max(0,stride*dir*.55):4));
      ctx.stroke();
    }
    if(body.look==='grim') {
      polygon(ctx,'#5e3c3c',[[-10,-25],[-22,-22],[-23,-11],[-16,-7],[-8,-10]]);
      polygon(ctx,'#d69a51',[[-13,-24],[-20,-21],[-20,-12],[-12,-10]]);
      box(ctx,'#5e3c3c',-16,-20,7,2);
    }
    const bob=settle*2-(body.grounded?(1+Math.sin(phase*2))*(body.look==='talisman'?1.4:.65):0);
    ctx.translate(0,bob);
    polygon(ctx,body.look==='grim'?'#cc8b59':'#403449',[[-8,-29],[5,-27],[11,-17],[7,-10],[-8,-10],[-11,-19]]);
    box(ctx,color,-6,-19,13,5);
    if(body.look==='wrap') {
      for(let i=0;i<3;i++) box(ctx,color,-8,-26+i*6,14,2);
    }
    if(body.look==='headless') {
      circle(ctx,color,9,-19,8); box(ctx,'#2b202c',10,-21,4,3);
    } else {
      circle(ctx,'#362832',2,-31,10);
      circle(ctx,body.look==='grim'?'#e3a473':color,3,-31,8);
      if(body.look==='grim') {
        box(ctx,'#46303b',-6,-43,17,7); box(ctx,'#765241',-10,-37,25,4);
        box(ctx,'#241f28',7,-32,4,2); box(ctx,'#312631',7,-26,6,2);
      } else {
        box(ctx,'#2b2130',3,-33,4,3); box(ctx,'#2b2130',10,-33,2,3);
        box(ctx, '#ffe3a1', 4,-33,2,1);
      }
    }
    if (body.look==='crown') polygon(ctx,color,[[-6,-37],[-7,-45],[-1,-41],[4,-46],[9,-41],[14,-45],[12,-36]]);
    if (body.look==='hood') polygon(ctx,'#594a72',[[-9,-27],[-8,-37],[1,-44],[12,-38],[15,-34],[0,-36],[-4,-29]]);
    if (body.look==='helm') {
      box(ctx,'#52637a',-6,-41,18,6); box(ctx,'#52637a',-4,-36,8,11);
    }
    if (body.look==='pirate') polygon(ctx,'#693f48',[[-12,-36],[-5,-41],[2,-39],[6,-45],[14,-40],[17,-36]]);
    if (body.look==='horn') {
      polygon(ctx,'#e3dfbe',[[-4,-36],[-12,-39],[-14,-46],[-8,-42],[-2,-41]]);
      polygon(ctx,'#e3dfbe',[[9,-36],[16,-39],[18,-46],[13,-42],[8,-41]]);
    }
    if (body.look==='mask') box(ctx,'#b7756d',-4,-37,4,14);
    if (body.look==='talisman') box(ctx,'#e9c976',9,-39,4,16);
    ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(5,-24);ctx.lineTo(10,-20);ctx.lineTo(12+Math.cos(phase)*3,-24+(body.grounded?0:-5));ctx.stroke();
    if(body.look==='grim') {
      polygon(ctx,'#ffd89c',[[-4,-53],[4,-53],[0,-48]]);
    }
  }
  ctx.restore();
}

export function draw(ctx, stage, run, scene, now, effects) {
  const cover=scene==='title'||scene==='ending';
  const worldTime=run ? run.tick / PHYSICS.hz : 0;
  const camera=(run?.hero.x ?? 0)-stage.lane;
  backdrop(ctx,stage,camera,cover?now:worldTime,cover);
  if (cover) titleMotif(ctx,stage,now);
  else {
    course(ctx,stage,camera,run?.tick??0,worldTime);
    if(run) {
      const stripe=stage.color[2]+'4c';
      for(let i=0;i<10;i++) {
        const shift=(worldTime*(110+i*9)+i*67)%W;
        box(ctx,stripe,W-shift,F+18+i*4,16+i*3,1);
      }
      for (const body of [...run.actors].reverse()) if (body.alive) paintActor(ctx,body,camera,worldTime);
    }
  }
  for (const e of effects) {
    const age=now-e.at;
    if (age<0 || age>.55) continue;
    ctx.save();
    ctx.globalAlpha=Math.max(0,1-age/(e.type==='curse'?.24:.55));
    const px=e.x-camera,py=F-e.y-19;
    if(e.type==='curse') {
      ctx.strokeStyle='#cfa5ff';
      ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(px,py+13,7+age*62,3+age*25,0,0,Math.PI*2);ctx.stroke();
      ctx.restore();
      continue;
    }
    if(!paintAsset(ctx,assets.effects[e.type],px,py,32,32,age)) {
      for(let i=0;i<11;i++) {
        const a=i*2.399;
        const d=age*(42+i*9);
        circle(ctx,e.color,px+Math.cos(a)*d,py+Math.sin(a)*d+age*age*40,i%3+1);
      }
    }
    ctx.restore();
  }
  paintAsset(ctx,assets.foregrounds[stage.theme],0,0,W,H,worldTime);
  const vignette=ctx.createRadialGradient(550,265,235,550,265,640);
  vignette.addColorStop(0,'#100d1400'); vignette.addColorStop(1,'#090810a0');
  box(ctx,vignette,0,0,W,H);
  if(scene==='failed' && run?.impact) {
    const {x,y,hazard}=run.impact;
    if(hazard) {
      const left=hazard.x-camera;
      const width=hazard.width??hazard.end-hazard.x;
      const top=hazard.top===undefined?F-2:F-hazard.top;
      const height=hazard.y===undefined?H-top:hazard.top-hazard.y;
      ctx.strokeStyle='#ffe393';ctx.lineWidth=3;
      ctx.strokeRect(left-2,top-2,width+4,height+2);
    }
    const py=Math.min(F+42,F-y-15);
    ctx.strokeStyle='#fff3c0';ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(x-camera,py,15,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-camera-6,py-6);ctx.lineTo(x-camera+6,py+6);
    ctx.moveTo(x-camera+6,py-6);ctx.lineTo(x-camera-6,py+6);ctx.stroke();
  }
}
