'use strict';
globalThis.Magi = (() => {
  const SIZE = 1800000, CELL = 1200, SPEED = 250, TAU = Math.PI * 2;
  const classes = {
    blade:{name:'剣士', hp:130, initial:true, color:'#f5bd72', weapon:'iron', skill:'踏み込み', desc:'扇状に敵を斬る。踏み込みで距離を詰め、連撃を叩き込む。'},
    bow:{name:'弓使い', hp:95, initial:true, color:'#86e4c5', weapon:'ash', skill:'強弓', desc:'射線を通して攻撃する。強弓で敵を貫き、距離を保って戦う。'},
    warden:{name:'森の番人', hp:150, color:'#dbcd8e', weapon:'iron', skill:'踏み込み', desc:'高い体力で間合いを制する剣士。剣系を装備できる。'},
    falcon:{name:'隼の射手', hp:85, color:'#8fc8ff', weapon:'ash', skill:'強弓', desc:'移動速度が高い弓使い。弓系を装備できる。'}
  };
  const weapons = {
    iron:{name:'旅人の剣', type:'blade', damage:27, rate:.57, reach:94, initial:true},
    crescent:{name:'三日月の剣', type:'blade', damage:34, rate:.76, reach:122},
    rapier:{name:'風裂き', type:'blade', damage:23, rate:.43, reach:89},
    ash:{name:'トネリコの弓', type:'bow', damage:18, rate:.61, reach:560, initial:true},
    long:{name:'星渡りの長弓', type:'bow', damage:27, rate:.86, reach:740},
    short:{name:'若葉の短弓', type:'bow', damage:14, rate:.4, reach:460}
  };
  const perks = {
    power:{name:'威力', mark:'✦', desc:'攻撃ダメージ +18%', max:5},
    rate:{name:'攻撃速度', mark:'»', desc:'攻撃速度 +15%', max:5},
    extra:{name:'追撃', mark:'×2', desc:'弓は矢 +1本。近接は50%威力の追い斬り +1回', max:3},
    range:{name:'攻撃範囲', mark:'◎', desc:'射程・斬撃範囲 +12%', max:4},
    health:{name:'体力', mark:'♥', desc:'最大HP +18、同じ量を回復', max:5},
    pace:{name:'俊足', mark:'↗', desc:'移動速度 +7%', max:4},
    recovery:{name:'身かわし', mark:'◇', desc:'ダッシュの待ち時間を短縮', max:4}
  };
  const clamp = (n,a,b) => Math.min(b, Math.max(a,n));
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  function hash(x,y,s=0) {
    let n = Math.imul(x ^ 0x51ed, 0x45d9f3b) ^ Math.imul(y ^ 0x1337, 0x119de1f3) ^ Math.imul(s, 0x27d4eb2d);
    n = Math.imul(n ^ n >>> 16, 0x45d9f3b);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
  }
  const chunkKey = (x,y) => x+','+y;
  const riverColumn = cx => hash(cx,0,71)<.16;
  const inRiver = (x,y,pad=0) => riverColumn(Math.floor(x/CELL)) && x%CELL>930-pad && x%CELL<1050+pad && Math.abs(y%CELL-600)>48-pad;
  const styles={
    inn:{name:'風見鶏の宿',w:202,h:138,door:58,props:[[-53,-25,'table'],[53,-20,'table'],[4,-45,'barrel']]},
    cottage:{name:'森番の家',w:132,h:112,door:52,props:[[-37,-20,'bed'],[31,-27,'rack'],[30,19,'table']]},
    store:{name:'街道の倉庫',w:145,h:104,door:58,props:[[-43,-28,'barrel'],[-44,9,'rack'],[24,-29,'table']]},
    watch:{name:'見張り小屋',w:106,h:108,door:48,props:[[-27,-31,'rack']]},
    market:{name:'風渡り交易所',w:390,h:248,door:84,side:true,plan:'stalls',props:[[-133,-64,'counter'],[126,-68,'counter'],[-131,64,'barrel'],[134,60,'table']]},
    mill:{name:'水車製材所',w:330,h:226,door:75,side:true,plan:'workshop',props:[[-112,-46,'logs'],[-95,60,'logs'],[105,-49,'bench'],[105,60,'barrel']]},
    fort:{name:'石冠の関砦',w:408,h:265,door:86,side:true,plan:'stalls',props:[[-132,-68,'rack'],[136,-68,'rack'],[-139,66,'bench'],[136,60,'bench']]},
    chapel:{name:'木漏れ日の礼拝堂',w:310,h:244,door:72,side:true,plan:'aisle',props:[[-85,-30,'pew'],[85,-30,'pew'],[-85,32,'pew'],[85,32,'pew'],[0,-85,'altar']]},
    glass:{name:'若葉の温室',w:346,h:232,door:78,side:true,plan:'aisle',props:[[-100,-56,'plants'],[100,-56,'plants'],[-100,55,'plants'],[100,55,'plants']]},
    forge:{name:'火炉の工房',w:274,h:206,door:66,side:true,plan:'workshop',props:[[-83,-48,'furnace'],[-74,43,'anvil'],[79,-47,'bench'],[83,41,'barrel']]}
  };
  const districts={
    market:{name:'風見の宿場町',layout:[[743,443,'inn'],[305,332,'market'],[732,821,'forge'],[270,815,'cottage']],plaza:[470,584,106]},
    river:{name:'水車の河岸',layout:[[696,349,'mill'],[325,366,'store'],[717,841,'market'],[256,827,'cottage']],plaza:[541,607,85]},
    pass:{name:'石冠峠の砦',layout:[[587,337,'fort'],[239,357,'watch'],[694,848,'forge'],[295,796,'store']],plaza:[508,590,97]},
    garden:{name:'木漏れ日の庭園',layout:[[664,326,'chapel'],[291,340,'cottage'],[670,840,'glass'],[268,821,'inn']],plaza:[476,580,108]}
  };
  let starter={cx:750,cy:750};
  findStarter:for(let cy=750;cy<770;cy++)for(let cx=750;cx<770;cx++){
    if(hash(cx,cy)<.14&&riverColumn(cx)){starter={cx,cy};break findStarter;}
  }
  function building(id,x,y,style){
    const {w,h,door,side,plan,props}=styles[style];
    const l=x-w/2,r=x+w/2,t=y-h/2,b=y+h/2;
    const wall=(x0,y0,x1,y1)=>({x0,y0,x1,y1});
    const walls=[wall(l-5,t,l+5,b),wall(l,t-6,r,t+6),
      wall(l,b-6,x-door/2,b+6),wall(x+door/2,b-6,r,b+6)];
    if(side)walls.push(wall(r-5,t,r+5,y-37),wall(r-5,y+37,r+5,b));
    else walls.push(wall(r-5,t,r+5,b));
    if(plan==='stalls'||plan==='workshop'){
      for(const off of [-w*.22,w*.22]){
        walls.push(wall(x+off-5,t,x+off+5,y-49),wall(x+off-5,y+25,x+off+5,b-35));
      }
      if(plan==='stalls')walls.push(wall(l,y+47,x-w*.32,y+57),wall(x+w*.32,y+47,r-4,y+57));
    }
    return {id,x,y,type:'house',style,w,h,door,side,walls,furniture:props.map(([dx,dy,kind])=>({dx,dy,kind}))};
  }
  const inside=(house,x,y)=>Math.abs(x-house.x)<house.w/2&&Math.abs(y-house.y)<house.h/2;
  const wallAt=(wall,x,y,pad)=>x>wall.x0-pad&&x<wall.x1+pad&&y>wall.y0-pad&&y<wall.y1+pad;
  function terrain(cx,cy) {
    const roll=hash(cx,cy),east=cx-starter.cx,south=cy-starter.cy;
    const kind=roll<.14?'village':roll<.42?'woods':roll<.63?'ridge':'meadow';
    let district=null;
    if(east===0&&south===0)district='market';
    else if(east===0&&south===1)district='river';
    else if(east===-1&&south===0)district='pass';
    else if(east===1&&south===0)district='garden';
    else if(kind==='village')district=riverColumn(cx)?'river':hash(cx,cy,355)<.42?'market':'garden';
    else if(kind==='ridge'&&hash(cx,cy,355)<.18)district='pass';
    else if(kind==='woods'&&hash(cx,cy,355)<.11)district='garden';
    const objects=[],roads=[];
    const plaza=district?districts[district].plaza:null;
    if(district){
      const layout=districts[district].layout;
      if(district==='market')roads.push({points:[[815,600],[816,714],[810,926],[810,1200]],width:36});
      if(district==='river')roads.push({points:[[810,0],[813,218],[813,522],[815,600]],width:36});
      roads.push({points:[[0,600],[170,600],plaza,[815,600],[1200,600]],width:54});
      for(const [i,[dx,dy,style]] of layout.entries()){
        const house=building(chunkKey(cx,cy)+':building'+i,cx*CELL+dx,cy*CELL+dy,style);
        objects.push(house);
        const stock=house.side?[[-house.w*.35,2],[house.w*.35,-house.h*.22]]:[[house.w*.29,-8]];
        for(const [n,[ox,oy]] of stock.entries())
          objects.push({id:house.id+':supply'+n,type:'crate',x:house.x+ox,y:house.y+oy,r:15});
        objects.push({type:'sign',x:house.x+house.door*.72,y:house.y+house.h/2+20,style});
        const front=dy+house.h/2;
        roads.push({points:[[dx,front],[dx,front+24],[dx+(plaza[0]-dx)*.35,(front+plaza[1])*.5],plaza],width:34});
        if(house.side)roads.push({points:[[dx+house.w/2,dy],[dx+house.w/2+29,dy],[dx+house.w/2+42,front+44],[dx,front+43]],width:25});
      }
      if(district==='market'){
        objects.push({type:'well',x:cx*CELL+605,y:cy*CELL+510,r:27});
        for(let i=0;i<3;i++)objects.push({type:'stall',x:cx*CELL+386+i*56,y:cy*CELL+511,variant:i,r:16});
      }
      if(district==='river')objects.push({type:'logs',x:cx*CELL+847,y:cy*CELL+482,r:18});
      if(district==='pass')for(let i=0;i<5;i++)objects.push({type:'fence',x:cx*CELL+245+i*25,y:cy*CELL+675,r:11});
      if(district==='garden')for(let i=0;i<4;i++)objects.push({type:'planter',x:cx*CELL+516+i*47,y:cy*CELL+529,r:12});
    }
    const houses=objects.filter(o=>o.type==='house');
    const overlapsHouse=(x,y)=>houses.some(o=>Math.abs(o.x-x)<o.w/2+65&&Math.abs(o.y-y)<o.h/2+56);

    for (let i=0; i<(kind==='woods'?33:23); i++) {
      const x = cx*CELL + 100 + hash(cx,cy,i*3+1)*(CELL-200);
      const y = cy*CELL + 100 + hash(cx,cy,i*3+2)*(CELL-200);
      const distance = Math.hypot(x-(cx+.5)*CELL, y-(cy+.5)*CELL);
      if (distance < 165 || Math.abs(y-(cy+.5)*CELL) < 46 || inRiver(x,y,66)||overlapsHouse(x,y)||(plaza&&Math.hypot(x-cx*CELL-plaza[0],y-cy*CELL-plaza[1])<plaza[2])) continue;
      const r = hash(cx,cy,i*3+3);
      const type = kind === 'ridge' && r<.64 ? 'rock' : r<.7 ? 'tree' : 'brush';
      objects.push({x,y,type,r:type==='tree'?20:type==='rock'?25:0,variant:r});
    }
    for (let i=0;i<(kind==='village'?6:3);i++) {
      const a=hash(cx,cy,100+i)*TAU, d=215+hash(cx,cy,200+i)*260;
      const x=(cx+.5)*CELL+Math.cos(a)*d,y=(cy+.5)*CELL+Math.sin(a)*d;
      if(!inRiver(x,y,22)&&!overlapsHouse(x,y))objects.push({id:chunkKey(cx,cy)+':'+i,x,y,r:15,type:'crate'});
    }
    return {cx,cy,kind,objects,roads,plaza,district,river:riverColumn(cx)};
  }
  const defaultProfile = () => ({tickets:4, classes:['blade','bow'], weapons:['iron','ash'], pulls:0});
  const compatible = (cls,weapon) => classes[cls]?.weapon && weapons[weapon]?.type === weapons[classes[cls].weapon].type;
  const rand = n => Math.floor(Math.random()*n);
  function drawReward(profile, pool) {
    if (pool!=='classes' && pool!=='weapons') return {error:'召喚の種類を選んでください'};
    const book = pool==='classes'?classes:weapons;
    const candidates = Object.keys(book).filter(key=>!profile[pool].includes(key));
    if (!candidates.length) return {error:'すべて入手済み'};
    if (profile.tickets<1) return {error:'チケットが足りません'};
    const key=candidates[rand(candidates.length)];
    profile.tickets--; profile.pulls++; profile[pool].push(key);
    return {key,name:book[key].name,profile};
  }
  function engine({solo=false,onProfile=()=>{}}={}) {
    const players=new Map(), chunks=new Map(), boxes=new Map(), creatures=new Map();
    let time=0, shots=[], effects=[], drops=[], serial=0;
    const id=()=>String(++serial);
    const visible=(a,b,r)=>Math.abs(a.x-b.x)<r && Math.abs(a.y-b.y)<r;
    const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
    const chunk=(cx,cy)=>{
      const key=chunkKey(cx,cy);
      let c=chunks.get(key);
      if (!c) { c=terrain(cx,cy); chunks.set(key,c); }
      if (chunks.size>500) chunks.delete(chunks.keys().next().value);
      return c;
    };
    const surrounding=(x,y,r)=>{
      const out=[];
      for(let cy=Math.max(0,Math.floor((y-r)/CELL));cy<=Math.min(SIZE/CELL-1,Math.floor((y+r)/CELL));cy++)
        for(let cx=Math.max(0,Math.floor((x-r)/CELL));cx<=Math.min(SIZE/CELL-1,Math.floor((x+r)/CELL));cx++)
          out.push(chunk(cx,cy));
      return out;
    };
    function spawnPoint(anchor) {
      if (anchor) return {x:anchor.x,y:anchor.y};
      if(solo)return {x:starter.cx*CELL+743,y:starter.cy*CELL+577};
      const c=SIZE/CELL;
      for (let i=0;i<12;i++) {
        const x=(12+rand(c-24)+.5)*CELL,y=(12+rand(c-24)+.5)*CELL;
        if ([...players.values()].every(p=>!p.alive || p.bot || dist({x,y},p)>CELL*8)) return {x,y};
      }
      return {x:(.5+rand(c))*CELL,y:(.5+rand(c))*CELL};
    }
    function join(playerId,profile,settings,anchor,bot=false) {
      const cls=profile.classes.includes(settings.cls)?settings.cls:'blade';
      const weapon=profile.weapons.includes(settings.weapon)&&compatible(cls,settings.weapon)?settings.weapon:classes[cls].weapon;
      const name=String(settings.name||'旅人').trim().slice(0,12)||'旅人';
      const p={...spawnPoint(anchor),id:playerId,kind:'player',profile,name,cls,weapon,bot,alive:true,
        hp:classes[cls].hp,max:classes[cls].hp,lv:1,xp:0,next:20,score:0,kills:0,guard:3,armor:0,
        born:time,dir:0,cool:0,dash:0,skill:0,rolling:0,inv:0,dx:0,dy:0,perks:{},picks:[],pending:0,
        input:{x:0,y:0,a:0},swing:0,repeat:0,region:null};
      players.set(playerId,p);
      if(solo && !bot) {
        for(let i=0;i<4;i++) {
          const a=.5+i*TAU/4, d=i===0?690:1650+i*370;
          join('bot'+i,defaultProfile(),{cls:i%2?'bow':'blade',name:['レン','セナ','ミナト','ナギ'][i]},
            {x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d},true);
        }
      }
      return p;
    }
    function input(p,data) {
      if (!p?.alive || !data || typeof data!=='object') return;
      for (const k of ['x','y','a']) if (!Number.isFinite(data[k])) return;
      if (Number.isSafeInteger(data.seq)) {
        if (data.seq<= (p.seq??-1)) return;
        p.seq=data.seq;
      }
      p.input={x:clamp(data.x,-1,1),y:clamp(data.y,-1,1),a:Math.atan2(Math.sin(data.a),Math.cos(data.a)),fire:data.fire===true};
      p.inputAt=time;
      p.wantDash ||= data.dash===true;
      p.wantSkill ||= data.skill===true;
    }
    function options(p) {
      const pool=Object.keys(perks).filter(k=>(p.perks[k]||0)<perks[k].max);
      const picks=[];
      if(p.lv===2) picks.push(...['power','rate','extra']);
      else while(picks.length<3 && pool.length) picks.push(pool.splice(rand(pool.length),1)[0]);
      return picks;
    }
    function choose(p,key) {
      if (!p?.alive || !p.picks.includes(key)) return;
      p.perks[key]=(p.perks[key]||0)+1;
      if (key==='health') {p.max+=18;p.hp+=18;}
      p.picks=--p.pending>0?options(p):[];
      if (!p.picks.length) p.pending=0;
    }
    function xp(p,n) {
      if (!p?.alive) return;
      p.xp+=n;p.score+=n;
      while(p.xp>=p.next) {
        p.xp-=p.next;p.lv++;p.next=20+14*(p.lv-1);p.hp=Math.min(p.max,p.hp+12);
        p.pending++;
        if(!p.picks.length) p.picks=options(p);
        if(!p.picks.length) p.pending=0;
        if(p.bot && p.picks.length) choose(p,p.picks[0]);
        if(p.lv%3===0 && !p.bot){p.profile.tickets++;onProfile(p);}
        emit('level',p.x,p.y,{who:p.id});
      }
    }
    const emit=(type,x,y,more={})=>effects.push({id:id(),type,x,y,until:time+.33,...more});
    function damage(t,n,owner) {
      if (t.hp<=0 || t.guard>0 || t.inv>0 || t.id===owner.id) return;
      if (t.kind==='crate') {t.hp-=n;if(t.hp<=0){
        boxes.set(t.id,{hp:0,until:time+90});
        drops.push({id:id(),x:t.x,y:t.y,type:Math.random()<.47?'armor':'heal',until:time+85});
        emit('break',t.x,t.y);xp(owner,4);
      } else boxes.set(t.id,{hp:t.hp,until:time+90});return;}
      const amount=Math.round(n*(1-(t.armor||0)*.14));
      const a=angle(owner,t);
      t.hp=Math.max(0,t.hp-amount);emit('hit',t.x,t.y,{n:amount,who:t.id,a});
      if(t.hp>0)return;
      emit('defeat',t.x,t.y,{who:t.id,entityKind:t.kind,cls:t.cls,a});
      if(t.kind==='player'){
        t.alive=false;t.killer=owner.name;t.finished=time;t.input={x:0,y:0,a:t.dir};
        if(owner.kind==='player'){owner.kills++;xp(owner,25+t.lv*7);}
        drops.push({id:id(),x:t.x,y:t.y,type:'relic',until:time+85});
      } else {
        t.deadAt=time;
        xp(owner,t.kind==='dragon'?90:10);
        if(t.kind==='dragon'){
          if(owner.profile&&!owner.bot){
            owner.profile.tickets+=2;
            if(!owner.profile.classes.includes('warden')){
              owner.profile.classes.push('warden');emit('unlock',owner.x,owner.y,{who:owner.id});
            }
            onProfile(owner);
          }
          drops.push({id:id(),x:t.x,y:t.y,type:'armor',until:time+85});
        }
      }
    }
    function makeCreature(kind,x,y,key) {
      const hp=kind==='dragon'?600:35;
      const m={id:key,kind,x,y,hx:x,hy:y,hp,max:hp,dir:0,cd:.9,name:kind==='dragon'?'森のドラゴン':'森のスライム'};
      creatures.set(key,m);
    }
    function ensure(p) {
      const cx=Math.floor(p.x/CELL),cy=Math.floor(p.y/CELL);
      const key=chunkKey(cx,cy);
      if(p.region===key)return;
      p.region=key;
      for (const c of surrounding(p.x,p.y,CELL)) {
        const prefix=chunkKey(c.cx,c.cy);
        for(let i=0;i<3;i++) {
          const key=prefix+'m'+i;
          if(creatures.has(key))continue;
          const a=i*TAU/3+hash(c.cx,c.cy,82);
          const d=205+i*76;
          const x=(c.cx+.5)*CELL+Math.cos(a)*d,y=(c.cy+.5)*CELL+Math.sin(a)*d;
          if(!inRiver(x,y,20)&&!c.objects.some(o=>o.type==='house'&&inside(o,x,y)))makeCreature('slime',x,y,key);
        }
        if(c.kind==='village' && hash(c.cx,c.cy,92)<.38 && !creatures.has(prefix+'boss'))
          makeCreature('dragon',c.cx*CELL+852,c.cy*CELL+256,prefix+'boss');
      }
    }
    function objectsNear(p,r) {
      return surrounding(p.x,p.y,r+225).flatMap(c=>c.objects.filter(o=>o.type==='house'
        ? Math.abs(o.x-p.x)<r+o.w/2 && Math.abs(o.y-p.y)<r+o.h/2
        : visible(p,o,r)));
    }
    function solid(o) {return o.type==='house'||(o.r&&(o.type!=='crate'||boxes.get(o.id)?.hp!==0));}
    function blocks(o,x,y,pad=0){
      if(o.type==='house')return o.walls.some(w=>wallAt(w,x,y,pad));
      return Math.hypot(o.x-x,o.y-y)<o.r+pad;
    }
    function clearWalls(from,to){
      const middle={x:(from.x+to.x)/2,y:(from.y+to.y)/2};
      const distance=dist(from,to), steps=Math.ceil(distance/8);
      const walls=objectsNear(middle,distance/2+120).filter(o=>o.type==='house');
      if(!walls.length)return true;
      for(let i=1;i<=steps;i++){
        const x=from.x+(to.x-from.x)*i/steps,y=from.y+(to.y-from.y)*i/steps;
        if(walls.some(o=>blocks(o,x,y,1)))return false;
      }
      return true;
    }
    function walk(p,x,y) {
      const radius=p.kind==='dragon'?22:12;
      x=clamp(x,24,SIZE-24);y=clamp(y,24,SIZE-24);
      const dx=x-p.x,dy=y-p.y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/9));
      const obs=objectsNear(p,140+Math.hypot(dx,dy)).filter(solid);
      const free=(x,y)=>!inRiver(x,y,radius*.55)&&obs.every(o=>{
        if(blocks(o,x,y,radius))return false;
        if(o.type!=='house'||!inside(o,x,y))return true;
        if(p.kind==='dragon')return false;
        return !o.furniture.some(f=>Math.hypot(o.x+f.dx-x,o.y+f.dy-y)<radius+(f.kind==='bed'?12:8));
      });
      for(let i=0;i<steps;i++){
        if(free(p.x+dx/steps,p.y))p.x+=dx/steps;
        if(free(p.x,p.y+dy/steps))p.y+=dy/steps;
      }
    }
    function fire(p,special=false,follow=false) {
      const w=weapons[p.weapon],reach=w.reach*(1+.12*(p.perks.range||0));
      const n=w.damage*(1+.18*(p.perks.power||0))*(special?1.55:follow?.5:1);
      p.guard=0;
      if(w.type==='blade'){
        const r=reach*(special?1.28:1);
        emit('arc',p.x,p.y,{a:p.dir,r,who:p.id,special});
        for(const t of targets(p,r+30)){
          const d=dist(p,t),a=angle(p,t)-p.dir;
          if(d<=r+(t.kind==='dragon'?24:12) && (d<27||Math.cos(a)>.32)&&clearWalls(p,t))damage(t,n,p);
        }
      } else {
        const count=special?1:1+(p.perks.extra||0);
        for(let i=0;i<count;i++){
          const a=p.dir+(i-(count-1)/2)*.17;
          shots.push({id:id(),owner:p,x:p.x+Math.cos(a)*16,y:p.y+Math.sin(a)*16,a,v:special?900:760,n,left:reach*(special?1.25:1),pierce:special?4:1,hit:new Set()});
        }
        emit('bow',p.x,p.y,{a:p.dir,who:p.id,special});
      }
    }
    function targets(p,r) {
      return [...players.values(),...creatures.values()].filter(t=>t!==p && t.hp>0 && visible(p,t,r))
        .concat(objectsNear(p,r).filter(o=>o.type==='crate'&&solid(o)).map(o=>({...o,hp:boxes.get(o.id)?.hp??24,kind:'crate'})));
    }
    function applyBot(p) {
      const foe=[...players.values()].find(q=>q!==p&&!q.bot&&q.alive&&dist(p,q)<410);
      const target=foe||targets(p,290).find(t=>t.kind==='slime');
      const danger=[...creatures.values()].find(m=>m.wind&&m.wind.at-time<.4&&dist(p,m.wind)<m.wind.r+15);
      if(danger){
        const a=angle(danger.wind,p);
        p.input={x:Math.cos(a),y:Math.sin(a),a,fire:false};
        p.wantDash=p.dash<=0;
        return;
      }
      const aim=target?angle(p,target):time/4+p.born;
      const d=target?dist(p,target):Infinity,bow=weapons[p.weapon].type==='bow';
      const sees=target&&clearWalls(p,target);
      let move=aim,pace=1;
      if(target&&sees){
        if(bow&&d<155)move=aim+Math.PI;
        else if(bow&&d<270){move=aim+(Math.sin(time*.8+p.born)>0?1:-1)*1.35;pace=.65;}
        else if(!bow&&d<57)pace=0;
      }
      const obstacles=objectsNear(p,190).filter(solid);
      const offset=pace?[0,.7,-.7,1.3,-1.3,2,-2].find(o=>{
        const a=move+o,x=p.x+Math.cos(a)*39,y=p.y+Math.sin(a)*39;
        return !inRiver(x,y,8)&&!obstacles.some(b=>blocks(b,x,y,13));
      }):0;
      if(offset===undefined)pace=0;
      else move+=offset;
      p.input={x:Math.cos(move)*pace,y:Math.sin(move)*pace,a:aim,fire:!!sees&&d<(bow?480:108)};
    }
    function tick(dt) {
      time+=dt;
      const active=[...players.values()].filter(p=>p.alive);
      for(const p of active){
        if(!p.alive)continue;
        ensure(p);
        for(const k of ['cool','dash','skill','rolling','inv','guard','swing'])p[k]=Math.max(0,p[k]-dt);
        if(p.bot)applyBot(p);
        else if(!solo && time-(p.inputAt??0)>.38)p.input={x:0,y:0,a:p.dir};
        const i=p.input, l=Math.hypot(i.x,i.y)||1;
        const mx=i.x/Math.max(1,l),my=i.y/Math.max(1,l);
        p.dir=i.a;
        if(p.wantDash&&p.dash<=0){
          p.dx=l>0&& (i.x||i.y)?mx:Math.cos(p.dir);
          p.dy=l>0&& (i.x||i.y)?my:Math.sin(p.dir);
          p.dash=2.7/(1+.2*(p.perks.recovery||0));p.rolling=.18;p.inv=.22;emit('dash',p.x,p.y,{a:Math.atan2(p.dy,p.dx),who:p.id});
        }
        const v=SPEED*(p.cls==='falcon'?1.12:1)*(1+.07*(p.perks.pace||0));
        if(p.rolling)walk(p,p.x+p.dx*v*3.5*dt,p.y+p.dy*v*3.5*dt);
        else walk(p,p.x+mx*v*dt,p.y+my*v*dt);
        if(p.wantSkill&&p.skill<=0){
          p.skill=6;p.attackAt=0;
          if(weapons[p.weapon].type==='blade'){
            p.dx=Math.cos(p.dir);p.dy=Math.sin(p.dir);p.rolling=.16;p.inv=.18;
            p.specialAt=time+.15;
            emit('windup',p.x,p.y,{who:p.id,a:p.dir,duration:.15});
          }else fire(p,true);
        }
        p.wantSkill=p.wantDash=false;
        if(p.specialAt&&time>=p.specialAt){p.specialAt=0;fire(p,true);}
        if(p.repeat && time>=p.repeatAt){p.repeat--;p.repeatAt=time+.13;fire(p,false,true);}
        if(p.attackAt && time>=p.attackAt){
          p.attackAt=0;
          fire(p);
          if(weapons[p.weapon].type==='blade' && p.perks.extra){p.repeat=p.perks.extra;p.repeatAt=time+.14;}
        }
        if(i.fire&&p.cool<=0&&!p.attackAt&&!p.repeat&&!p.specialAt){
          const duration=weapons[p.weapon].type==='blade'?.075:.115;
          p.attackAt=time+duration;
          p.cool=weapons[p.weapon].rate/(1+.15*(p.perks.rate||0));
          emit('windup',p.x,p.y,{who:p.id,a:p.dir,duration});
        }
        for(const item of drops){
          if(item.taken||dist(p,item)>34)continue;
          if(item.type==='armor' && p.armor<2)p.armor++;
          else if(item.type==='heal' && p.hp<p.max-4)p.hp=Math.min(p.max,p.hp+34);
          else if(item.type==='relic')xp(p,16);
          else continue;
          item.taken=true;emit('loot',p.x,p.y,{who:p.id});
        }
      }
      for(const m of creatures.values()){
        if(m.hp<=0){
          if(time-m.deadAt>(m.kind==='dragon'?220:55)){m.hp=m.max;m.x=m.hx;m.y=m.hy;m.wind=null;}
          continue;
        }
        let target,near=m.kind==='dragon'?460:285;
        for(const p of active){
          if(!p.alive||p.guard>0||!visible(p,m,near))continue;
          const d=dist(p,m);
          if(d<near&&clearWalls(m,p)){near=d;target=p;}
        }
        m.cd-=dt;
        if(m.wind){
          if(time>=m.wind.at){
            for(const p of active)if(p.alive&&dist(m.wind,p)<m.wind.r&&clearWalls(m,p))damage(p,34,m);
            emit('blast',m.wind.x,m.wind.y,{r:m.wind.r,who:m.id,fromX:m.x,fromY:m.y});m.recoverAt=time+.46;m.wind=null;
          }
          continue;
        }
        if(m.recoverAt>time)continue;
        if(m.kind==='slime'&&m.hop){
          const hop=m.hop;
          if(time>=hop.at+.38){
            m.hop=null;m.recoverAt=time+.22;
            const victim=players.get(hop.target);
            if(victim?.alive&&dist(m,victim)<46&&clearWalls(m,victim))damage(victim,8,m);
            emit('land',m.x,m.y,{who:m.id});
          }else if(time>hop.at+.10){
            walk(m,m.x+Math.cos(m.dir)*hop.speed*dt,m.y+Math.sin(m.dir)*hop.speed*dt);
          }
          continue;
        }
        if(m.kind==='slime'&&target){
          m.dir=angle(m,target);
          m.hop={at:time,target:target.id,speed:clamp((near-22)/.27,0,180)};
          continue;
        }
        if (!target) {
          if(dist({x:m.hx,y:m.hy},m)>22) {
            const a=Math.atan2(m.hy-m.y,m.hx-m.x);
            walk(m,m.x+Math.cos(a)*63*dt,m.y+Math.sin(a)*63*dt);
          }
          continue;
        }
        const a=angle(m,target);m.dir=a;
        if(m.kind==='dragon'&&m.cd<=0&&near<380){
          m.wind={x:target.x,y:target.y,r:m.hp<m.max*.45?145:112,at:time+.9};m.cd=2.55;continue;
        }
        if(near>27)walk(m,m.x+Math.cos(a)*78*dt,m.y+Math.sin(a)*78*dt);
        else if(m.cd<=0){damage(target,m.kind==='dragon'?24:8,m);m.cd=.92;}
      }
      for(const b of shots){
        let remaining=Math.min(b.left,b.v*dt);
        while(remaining>0&&b.pierce>0){
          const step=Math.min(13,remaining);remaining-=step;b.left-=step;
          b.x+=Math.cos(b.a)*step;b.y+=Math.sin(b.a)*step;
          if(objectsNear(b,135).some(o=>o.type!=='crate'&&solid(o)&&blocks(o,b.x,b.y,2))){b.pierce=0;break;}
          for(const t of targets(b,44)){
            if(t===b.owner||t.guard>0||t.inv>0||b.hit.has(t.id)||dist(t,b)>(t.kind==='dragon'?32:19)||!clearWalls(b,t))continue;
            damage(t,b.n,b.owner);b.hit.add(t.id);b.pierce--;break;
          }
        }
      }
      shots=shots.filter(b=>b.left>.01&&b.pierce>0&&b.owner.alive);
      drops=drops.filter(d=>!d.taken&&d.until>time);
      effects=effects.filter(f=>f.until>time);
      for(const [key,b] of boxes)if(b.until<time)boxes.delete(key);
      if(creatures.size>3500){
        for(const [key,m] of creatures)if(!active.some(p=>visible(p,m,CELL*2.5)))creatures.delete(key);
        for(const p of active) p.region=null;
      }
    }
    function snapshot(player, area=920) {
      const near=(o,r=area)=>visible(player,o,r);
      const entities=[...players.values(),...creatures.values()].filter(p=>p.hp>0&&near(p)).map(p=>({
        id:p.id,x:p.x,y:p.y,kind:p.kind,cls:p.cls,hp:p.hp,max:p.max,dir:p.dir,lv:p.lv,name:p.name,bot:p.bot,guard:p.guard,wind:p.wind,hopAt:p.hop?.at,recoverAt:p.recoverAt,rolling:p.rolling,dx:p.dx,dy:p.dy
      }));
      const {id,x,y,hp,max,lv,xp,next,score,kills,cls,weapon,armor,alive,killer,born,finished,skill,dash,guard,perks,picks,dir}=player;
      const c=chunk(Math.floor(x/CELL),Math.floor(y/CELL));
      const nearbyBoss=[...creatures.values()].find(m=>m.kind==='dragon'&&m.hp>0&&near(m,CELL*3));
      return {me:{id,x,y,hp,max,lv,xp,next,score,kills,cls,weapon,armor,alive,killer,born,finished,skill,dash,guard,perks,picks,dir},
        time, entities, region:c.kind,district:c.district, online:solo?1:[...players.values()].filter(p=>!p.bot).length,
        shots:shots.filter(b=>near(b)).map(b=>({id:b.id,x:b.x,y:b.y,a:b.a,v:b.v})),drops:drops.filter(d=>near(d)),effects:effects.filter(f=>near(f)),
        opened:objectsNear(player,area).filter(o=>o.type==='crate'&&boxes.get(o.id)?.hp===0).map(o=>o.id),
        ranks:[...players.values()].filter(p=>p.alive&&(!p.bot||solo)).sort((a,b)=>b.score-a.score).slice(0,5).map(p=>({id:p.id,name:p.name,score:p.score})),
        boss:nearbyBoss?{x:nearbyBoss.x,y:nearbyBoss.y}:null,profile:player.profile};
    }
    const leave=key=>{players.delete(key);shots=shots.filter(b=>b.owner.id!==key);};
    return {join,input,tick,choose,snapshot,players,leave};
  }
  return {SIZE,CELL,SPEED,TAU,classes,weapons,perks,terrain,inside,styles,districts,hash,clamp,defaultProfile,compatible,drawReward,engine};
})();
