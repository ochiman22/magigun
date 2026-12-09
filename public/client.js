'use strict';
(() => {
  const G=Magi,$=id=>document.getElementById(id),cv=$('field'),ctx=cv.getContext('2d'),map=$('map').getContext('2d');
  const art=typeof Image==='function'?new Image():null;
  if(art)art.src=globalThis.MAGI_ASSETS?.hud||'hud.webp';
  const sprites=typeof Image==='function'?new Image():null;
  if(sprites)sprites.src=globalThis.MAGI_ASSETS?.sprites||'sprites.webp';
  if(sprites)sprites.onload=()=>interest.clear();
  const hasSprites=()=>sprites?.complete&&sprites.naturalWidth>0;
  function sprite(g,index,x,y,width,height,flip=false){
    if(!hasSprites())return false;
    g.save();g.translate(x,y);if(flip)g.scale(-1,1);
    g.drawImage(sprites,index%4*256,Math.floor(index/4)*256,256,256,-width/2,-height,width,height);
    g.restore();return true;
  }
  const motion=typeof Image==='function'?new Image():null;
  if(motion)motion.src=globalThis.MAGI_ASSETS?.motion||'motion.webp';
  const monsters=typeof Image==='function'?new Image():null;
  if(monsters)monsters.src=globalThis.MAGI_ASSETS?.monsters||'monsters.webp';
  const scene=typeof Image==='function'?new Image():null;
  const buildings=typeof Image==='function'?new Image():null;
  if(buildings)buildings.src=globalThis.MAGI_ASSETS?.buildings||'buildings.webp';
  const directions=typeof Image==='function'?new Image():null;
  if(scene){scene.onload=()=>interest.clear();scene.src=globalThis.MAGI_ASSETS?.scene||'scene.webp';}
  if(directions)directions.src=globalThis.MAGI_ASSETS?.directions||'directions.webp';
  const poses=new Map(),particles=[],roofs=new Map(),defeated=new Map();
  function scenery(g,index,x,y,w,h){
    if(!scene?.complete||!scene.naturalWidth)return false;
    g.drawImage(scene,index%4*256,Math.floor(index/4)*256,256,256,x,y,w,h);
    return true;
  }
  let activeHouse=null,resultAt=0;
  function monsterFrame(row,frame,x,y,size,flip,stretch){
    if(!monsters?.complete||!monsters.naturalWidth)return false;
    ctx.save();ctx.translate(x,y);ctx.scale(flip?-1:1,stretch);
    ctx.drawImage(monsters,frame*192,row*192,192,192,-size/2,-size,size,size);
    ctx.restore();return true;
  }
  function motionFrame(index,x,y,size,flip=false,stretch=1,sheet=motion,lean=0){
    if(!sheet?.complete||!sheet.naturalWidth)return false;
    ctx.save();ctx.translate(x,y);ctx.rotate(lean);ctx.scale(flip?-1:1,stretch);
    ctx.drawImage(sheet,index%6*192,Math.floor(index/6)*192,192,192,-size/2,-size,size,size);
    ctx.restore();return true;
  }
  function animateEvent(f,now){
    const pose=poses.get(f.who)||{};
    if(f.type==='windup') Object.assign(pose,{kind:'windup',at:now,duration:f.duration,dir:f.a});
    if(f.type==='arc'||f.type==='bow') Object.assign(pose,{
      kind:'release',at:now,duration:f.type==='arc'?.245:.205,dir:f.a,special:f.special
    });
    if(f.type==='hit'){pose.hitAt=now;pose.hitDir=f.a||0;}
    if(f.type==='defeat')defeated.set(f.who,{...f,at:now});
    if(f.type==='dash')pose.dashAt=now;
    if(f.type==='blast')pose.blastAt=now;
    if(f.who)poses.set(f.who,pose);
    if(!['dash','hit','arc','bow','break','land','blast'].includes(f.type))return;
    const colors={dash:'#c3eed7',hit:'#ffe59a',arc:'#ffeca4',bow:'#b1ffdf',break:'#c79b61',land:'#d7cf9b',blast:'#ff9d5a'};
    const count=f.type==='hit'?10:f.type==='arc'?8:6;
    for(let i=0;i<count;i++){
      const a=f.a===undefined?i/count*G.TAU:f.a+(i/count-.5)*1.4;
      const speed=35+Math.random()*83;
      particles.push({x:f.x,y:f.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:.18+Math.random()*.21,z:f.type==='dash'?0:27,
        lift:18+Math.random()*42,color:colors[f.type],dust:f.type==='dash'||f.type==='break'||f.type==='land'});
    }
    if(particles.length>280)particles.splice(0,particles.length-280);
  }
  const names={meadow:'風渡りの草原',woods:'さざめきの森',village:'街道の集落',ridge:'石冠の丘'};
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
  const write=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));}catch{}};
  let local=read('magigun-v2-solo',G.defaultProfile()),profile=local,mode='solo',token=read('magigun-v2-token',''),server=false;
  let cls='blade',state=null,world=null,playing=false,busy=false,seq=0,requestAt=0,netBusy=false,netGeneration=0,offlineErrors=0,drawBusy=false;
  let viewW=0,viewH=0,scale=1,ratio=1,cam=null,prev=0,frameAt=0,interest=new Map(),visual=new Map(),openSet=new Set(),hudAt=0,pickKey='',seenFx=new Set(),sound=null;
  const controls={keys:new Set(),angle:0,shoot:false,tap:false,dash:false,skill:false,choose:null,mouse:null,stick:null,aim:null};
  const put=(id,text)=>{$(id).textContent=text;};
  const armorName=n=>['なし','革の防具','鉄の防具'][n]||'なし';
  $('nickname').value=read('magigun-v2-name','');
  function wallet(){put('tickets',profile.tickets);}
  function renderLoadout(){
    wallet();
    if(!profile.classes.includes(cls))cls='blade';
    $('classes').innerHTML=profile.classes.map(k=>{
      const c=G.classes[k],symbol=G.weapons[c.weapon].type==='bow'?'➶':'⚔';
      return '<button class="class-card" data-class="'+k+'" aria-pressed="'+(k===cls)+'" style="--class-color:'+c.color+'"><span>'+symbol+'</span>'+c.name+'</button>';
    }).join('');
    put('classDesc',G.classes[cls].desc);
    const last=$('weapon').value;
    $('weapon').innerHTML=profile.weapons.filter(k=>G.compatible(cls,k)).map(k=>'<option value="'+k+'">'+G.weapons[k].name+'</option>').join('');
    if([...$('weapon').options].some(o=>o.value===last))$('weapon').value=last;
  }
  $('classes').onclick=e=>{
    const k=e.target.closest('[data-class]')?.dataset.class;
    if(k&&profile.classes.includes(k)){cls=k;renderLoadout();$('classes').querySelector('[data-class="'+k+'"]').focus();}
  };
  function tab(draw){
    $('play').hidden=draw;$('draw').hidden=!draw;
    $('tabPlay').setAttribute('aria-pressed',String(!draw));$('tabDraw').setAttribute('aria-pressed',String(draw));
    if(draw)renderPool();
  }
  $('tabPlay').onclick=()=>tab(false);
  $('tabDraw').onclick=()=>tab(true);
  function renderPool(){
    wallet();
    for(const [pool,book,el] of [['classes',G.classes,'characterPool'],['weapons',G.weapons,'weaponPool']]){
      $(el).innerHTML='<ul>'+Object.entries(book).map(([key,item])=>'<li>'+item.name+'<small>'+(profile[pool].includes(key)?'入手済み':pool==='weapons'?(item.type==='blade'?'剣系':'弓系'):'未入手')+'</small></li>').join('')+'</ul>';
      const button=document.querySelector('[data-pool="'+pool+'"]');
      button.disabled=drawBusy||profile.tickets<1||profile[pool].length>=Object.keys(book).length;
    }
  }
  async function api(path,payload,signal=AbortSignal.timeout(4500)){
    const reply=await fetch('./api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(payload),signal});
    const result=await reply.json();
    if(!reply.ok)throw Error(result.error||'接続エラー');
    return result;
  }
  const saveLocal=()=>write('magigun-v2-solo',local);
  async function connect(){
    const v=await api('connect',{});
    token=v.token;write('magigun-v2-token',token);profile=v.profile;mode='online';wallet();
  }
  if(location.protocol!=='file:'){
    fetch('./api/status',{signal:AbortSignal.timeout(3000)}).then(r=>r.json()).then(v=>{
      if(v.limit!==100)return;
      server=true;put('status','ワールド '+v.online+' / '+v.limit);
      $('online').disabled=false;$('connectLobby').hidden=false;
    }).catch(()=>{});
  }
  $('online').disabled=true;$('connectLobby').hidden=true;
  $('connectLobby').onclick=async()=>{
    if(busy)return;busy=true;
    try{await connect();renderLoadout();put('notice','オンラインのコレクションに切り替えました');put('status','オンライン装備');}
    catch(err){put('notice',err.message);}
    finally{busy=false;}
  };
  $('draw').onclick=async e=>{
    const pool=e.target.closest('[data-pool]')?.dataset.pool;
    if(!pool||drawBusy)return;
    drawBusy=true;renderPool();
    try{
      if(mode==='online')await connect();
      const rec=mode==='online'?await api('draw',{pool}):G.drawReward(local,pool);
      if(rec.error)throw Error(rec.error);
      profile=rec.profile;
      if(mode==='solo')saveLocal();
      put('drawFeedback',rec.name+' を獲得！');tone(620,.16);renderLoadout();
    }catch(err){put('drawFeedback',err.message);}
    finally{drawBusy=false;renderPool();}
  };
  function resize(){
    viewW=innerWidth;viewH=innerHeight;
    ratio=Math.min(2,devicePixelRatio||1);cv.width=Math.round(viewW*ratio);cv.height=Math.round(viewH*ratio);
    scale=Math.max(.43,Math.min(.92,viewW/1250,viewH/730));
  }
  addEventListener('resize',resize);resize();
  function setState(next){
    if(!next.me)return;
    if(!state || state.me.id!==next.me.id || next.me.born!==state.me.born){
      cam={x:next.me.x,y:next.me.y};visual.clear();seenFx.clear();poses.clear();particles.length=0;roofs.clear();defeated.clear();
    }
    if(!next.me.alive&&!resultAt)resultAt=performance.now()+335;
    if(next.me.alive)resultAt=0;
    state=next;profile=next.profile;
    openSet=new Set(next.opened);
    for(const f of next.effects){
      if(seenFx.has(f.id))continue;
      seenFx.add(f.id);
      animateEvent(f,performance.now()/1000);
      if(f.who===next.me.id){
        if(f.type==='level')tone(610,.15);
        if(f.type==='loot'){tone(460,.11);toast('アイテムを回収');}
        if(f.type==='hit')tone(105,.11);
        if(f.type==='dash')tone(225,.075);
        if(f.type==='unlock'){tone(820,.28);toast('森の番人が仲間になった！');}
      }else if(f.type==='bow'||f.type==='break'||f.type==='arc'){
        const distance=Math.hypot(f.x-next.me.x,f.y-next.me.y);
        if(distance<420)tone(f.type==='break'?130:310,.07,.026*(1-distance/470));
      }
    }
    if(seenFx.size>3000)seenFx=new Set(next.effects.map(f=>f.id));
    frameAt=performance.now();

  }
  function toast(msg){
    put('toast',msg);clearTimeout(toast.timer);toast.timer=setTimeout(()=>put('toast',''),2500);
  }
  let gameSettings=null;
  async function start(kind,retry=false){
    if(busy)return;
    busy=true;$('solo').disabled=true;$('online').disabled=true;$('retry').disabled=true;
    try{
      const selection=retry?gameSettings:{name:$('nickname').value.trim()||'旅人',cls,weapon:$('weapon').value};
      if(kind==='online'){
        await connect();
        const actualClass=profile.classes.includes(selection.cls)?selection.cls:'blade';
        selection.cls=actualClass;
        if(!profile.weapons.includes(selection.weapon)||!G.compatible(actualClass,selection.weapon))selection.weapon=G.classes[actualClass].weapon;
        setState(await api('spawn',selection));
      }else{
        if(mode==='online')await api('leave',{}).catch(()=>{});
        mode='solo';profile=local;
        selection.cls=profile.classes.includes(selection.cls)?selection.cls:'blade';
        if(!profile.weapons.includes(selection.weapon)||!G.compatible(selection.cls,selection.weapon))selection.weapon=G.classes[selection.cls].weapon;
        world=G.engine({solo:true,onProfile:saveLocal});
        const p=world.join('you',local,selection);
        world.tick(.001);setState(world.snapshot(p));
      }
      gameSettings={...selection};
      write('magigun-v2-name',selection.name);enableAudio();
      netGeneration++;state && (seq=0);
      playing=true;offlineErrors=0;$('lobby').hidden=true;$('game').hidden=false;
      if($('result').open)$('result').close();
      clear();
      hud(true);resize();toast(mode==='solo'?'西は交易所、橋の先は庭園。ミニマップで周辺を確認しよう':'近くの補給箱やモンスターを探そう');
    }catch(err){if(retry){put('defeat',err.message);}else{put('notice',err.message);}}
    finally{busy=false;$('solo').disabled=false;$('online').disabled=!server;$('retry').disabled=false;}
  }
  $('solo').onclick=()=>start('solo');
  $('online').onclick=()=>start('online');
  $('retry').onclick=()=>start(mode,true);
  function enableAudio(){try{sound ||= new AudioContext();sound.resume().catch(()=>{});}catch{}}
  function tone(hz,seconds,level=.05){
    if(sound?.state!=='running')return;
    const t=sound.currentTime,o=sound.createOscillator(),g=sound.createGain();
    o.type='triangle';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.64,t+seconds);
    g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+seconds);
    o.connect(g).connect(sound.destination);o.start(t);o.stop(t+seconds);
  }
  function openMenu(){
    if(!playing||$('result').open)return;
    clear();
    put('pauseHelp',mode==='solo'?'ソロの進行を一時停止しました。':'オンラインのワールドはメニュー表示中も動きます。');
    $('exit').showModal();
  }
  $('pause').onclick=openMenu;$('resume').onclick=()=>$('exit').close();
  $('exit').addEventListener('close',clear);
  function lobby(){
    netGeneration++;playing=false;state=null;
    if($('exit').open)$('exit').close();if($('result').open)$('result').close();
    $('game').hidden=true;$('lobby').hidden=false;clear();renderLoadout();tab(false);
  }
  async function returnLobby(){
    if(busy)return;
    busy=true;
    try{if(mode==='online')await api('leave',{},AbortSignal.timeout(2000));}
    catch{}finally{
      lobby();
      if(mode==='online'){
        mode='solo';profile=local;renderLoadout();
        put('status','ソロ装備');put('notice','オンラインの所持品は「オンライン装備」で確認できます。');
      }
      busy=false;
    }
  }
  $('leave').onclick=returnLobby;$('back').onclick=returnLobby;
  $('result').addEventListener('cancel',e=>e.preventDefault());
  function showResult(){
    clear();if($('exit').open)$('exit').close();
    const p=state.me,t=Math.max(0,Math.floor((p.finished??state.time)-p.born));
    put('defeat',(p.killer||'相手')+' に倒された');
    $('stats').innerHTML=[['生存',Math.floor(t/60)+':'+String(t%60).padStart(2,'0')],['レベル',p.lv],['撃破',p.kills],['スコア',p.score]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('');
    $('result').showModal();
  }
  function clear(){
    controls.keys.clear();controls.shoot=controls.tap=controls.dash=controls.skill=false;
    controls.stick=controls.aim=controls.mouse=controls.choose=null;
  }
  const usable=()=>playing&&state?.me.alive&&!$('exit').open&&!$('result').open;
  addEventListener('keydown',e=>{
    if(!playing)return;
    const key=e.key.toLowerCase();
    if(key==='escape'&&!$('exit').open){e.preventDefault();openMenu();return;}
    if(!usable()||/INPUT|SELECT/.test(e.target.tagName))return;
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(key)){
      e.preventDefault();controls.keys.add(key);
    }
    if(!e.repeat&&key===' '){controls.dash=true;}
    if(!e.repeat&&key==='q'){controls.skill=true;}
    if(!e.repeat&&'123'.includes(key)&&key.length===1)choose(+key-1);
  });
  addEventListener('keyup',e=>controls.keys.delete(e.key.toLowerCase()));
  addEventListener('blur',clear);
  $('dash').onclick=()=>{if(usable())controls.dash=true;};
  $('skill').onclick=()=>{if(usable())controls.skill=true;};
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointerdown',e=>{
    if(!usable())return;
    cv.setPointerCapture(e.pointerId);
    if(e.pointerType==='mouse'){
      controls.mouse={x:e.clientX,y:e.clientY};
      if(e.button===2)controls.skill=true;
      if(e.button===0)controls.shoot=controls.tap=true;
      return;
    }
    const key=e.clientX<viewW*.5?'stick':'aim';
    if(!controls[key]){
      controls[key]={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
      if(key==='aim')controls.tap=true;
      controls.mouse=null;
    }
  });
  cv.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'){controls.mouse={x:e.clientX,y:e.clientY};return;}
    for(const key of ['stick','aim']){
      const s=controls[key];if(s?.id!==e.pointerId)continue;
      s.dx=e.clientX-s.x;s.dy=e.clientY-s.y;
    }
  });
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(evt,e=>{
    if(e.pointerType==='mouse')controls.shoot=false;
    for(const key of ['stick','aim'])if(controls[key]?.id===e.pointerId)controls[key]=null;
  });
  function choose(n){if(usable()&&state.me.picks[n])controls.choose=state.me.picks[n];}
  $('upgradeList').onclick=e=>{const btn=e.target.closest('[data-choice]');if(btn)choose(+btn.dataset.choice);};
  function sample(){
    const k=controls.keys,v=controls.stick,a=controls.aim,m=controls.mouse;
    let x=Number(k.has('d')||k.has('arrowright'))-Number(k.has('a')||k.has('arrowleft'));
    let y=Number(k.has('s')||k.has('arrowdown'))-Number(k.has('w')||k.has('arrowup'));
    if(v){const len=Math.max(48,Math.hypot(v.dx,v.dy));x+=v.dx/len;y+=v.dy/len;}
    if(m&&cam){
      const p=worldToScreen(state.me.x,state.me.y);
      controls.angle=Math.atan2((m.y-p.y+13*scale)/.75,m.x-p.x);
    }else if(a&&Math.hypot(a.dx,a.dy)>9){controls.angle=Math.atan2(a.dy/.75,a.dx);}
    else if(a||controls.tap){
      const p=state.me;
      const t=state.entities.filter(t=>t.id!==p.id&&!t.guard&&Math.hypot(t.x-p.x,t.y-p.y)<560)
        .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
      if(t)controls.angle=Math.atan2(t.y-p.y,t.x-p.x);
    }else if(x||y)controls.angle=Math.atan2(y,x);
    const allow=usable();
    const data={x:allow?x:0,y:allow?y:0,a:controls.angle,fire:allow&&!!(controls.shoot||controls.tap||a),dash:allow&&controls.dash,skill:allow&&controls.skill,choose:allow?controls.choose:null,seq:++seq};
    controls.tap=controls.dash=controls.skill=false;controls.choose=null;
    return data;
  }
  function net(now){
    if(netBusy||now<requestAt)return;
    netBusy=true;requestAt=now+84;
    const generation=netGeneration,data=sample();
    api('state',data,AbortSignal.timeout(2500)).then(v=>{
      if(generation!==netGeneration)return;
      offlineErrors=0;setState(v);
    }).catch(err=>{
      if(generation!==netGeneration)return;
      if(++offlineErrors>=4){
        netGeneration++;lobby();mode='solo';profile=local;renderLoadout();put('notice',err.message);
      }
    }).finally(()=>{netBusy=false;});
  }
  function worldToScreen(x,y){
    return {x:viewW/2+(x-cam.x)*scale,y:viewH/2+(y-cam.y)*scale*.75};
  }
  const ellipse=(x,y,rx,ry,fill)=>{
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,G.TAU);ctx.fillStyle=fill;ctx.fill();
  };
  const line=(x,y,x2,y2,c,w)=>{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
  };
  function tile(cx,cy){
    const key=cx+','+cy;let terrain=interest.get(key);
    if(terrain)return terrain;
    const c=G.terrain(cx,cy);
    const off=document.createElement('canvas');off.width=480;off.height=360;
    const g=off.getContext('2d');
    const base={meadow:'#99ba65',woods:'#71994f',ridge:'#a9ac70',village:'#9bb866'}[c.kind];
    g.fillStyle=base;g.fillRect(0,0,480,360);
    if(scene?.complete&&scene.naturalWidth){
      g.globalAlpha=c.kind==='woods'?.58:.82;
      const stamp=128;
      for(let ty=-1;ty<4;ty++)for(let tx=-1;tx<5;tx++){
        g.save();g.translate(tx*stamp+(cx%5)*14,ty*stamp+(cy%5)*17);
        g.translate(tx%2?stamp:0,ty%2?stamp:0);g.scale(tx%2?-1:1,ty%2?-1:1);
        scenery(g,4,0,0,stamp+.35,stamp+.35);
        g.restore();
      }
      g.globalAlpha=1;
    }
    for(let i=0;i<325;i++){
      const x=G.hash(cx,cy,i+23)*480,y=G.hash(cx,cy,i+375)*360,d=1+G.hash(cx,cy,i+525)*7;
      g.fillStyle=i%7===0?'#f9de94a9':i%2===0?'#3c722b32':'#e9ec9c37';
      g.fillRect(x,y,d,1+d*.28);if(i%7===0)g.fillRect(x+d*.4,y-2,2,5);
    }
    for(let i=0;i<170;i++){
      const x=G.hash(cx,cy,950+i)*480,y=G.hash(cx,cy,1250+i)*360,d=2+G.hash(cx,cy,1500+i)*9;
      g.fillStyle=i%3===0?'#cfdf7330':i%3===1?'#346d3440':'#f2ec9c23';
      g.beginPath();g.ellipse(x,y,d,d*.55,0,0,G.TAU);g.fill();
      if(i%5===0){
        g.fillStyle=i%2===0?'#fff0c9':'#ffc6d8';
        for(let j=0;j<3;j++)g.fillRect(x+j*2,y+(j%2)*2,1.4,1.5);
      }
    }
    // Small tufts and wildflowers add detail without changing the walkable terrain.
    for(let i=0;i<1000;i++){
      const x=G.hash(cx,cy,3500+i)*480,y=G.hash(cx,cy,4750+i)*360;
      g.fillStyle=i%3===0?'#c8d37980':i%3===1?'#61874159':'#ecde9855';
      g.fillRect(x,y,1+i%4,1);
      if(i%6===0){g.fillRect(x-1,y-2,1,3);g.fillRect(x+2,y-1,1,2);}
    }
    if(c.plaza){
      const [x,y,r]=c.plaza;
      g.save();g.beginPath();g.ellipse(x*.4,y*.3,r*.4,r*.26,0,0,G.TAU);
      g.fillStyle={market:'#d2ba87',river:'#bc9f6d',pass:'#aeaf95',garden:'#d6c38e'}[c.district];g.fill();
      g.clip();
      if(c.district==='market'||c.district==='pass'){
        for(let yy=y*.3-r*.3;yy<y*.3+r*.3;yy+=6){
          for(let xx=x*.4-r*.4+(Math.round(yy)%2)*5;xx<x*.4+r*.4;xx+=10){
            g.fillStyle='#f1dcba46';g.fillRect(xx,yy,8,4);
            g.fillStyle='#796f5b35';g.fillRect(xx,yy+4,8,1);
          }
        }
      }else{g.globalAlpha=.5;scenery(g,5,x*.4-r*.43,y*.3-r*.3,r*.86,r*.6);}
      g.restore();
    }
    if(c.roads.length){
      const track=document.createElement('canvas');track.width=480;track.height=360;
      const path=track.getContext('2d');
      const trace=(g,road)=>{
        const [x,y]=road.points[0];
        g.beginPath();g.moveTo(x*.4,y*.3);
        for(let i=1;i<road.points.length;i++){
          const [px,py]=road.points[i],next=road.points[i+1];
          if(next)g.quadraticCurveTo(px*.4,py*.3,(px+next[0])*.2,(py+next[1])*.15);
          else g.lineTo(px*.4,py*.3);
        }
      };
      for(const road of c.roads){
        trace(g,road);
        g.lineCap='round';g.lineJoin='round';g.lineWidth=road.width*.33+7;
        g.strokeStyle='#988e5c53';g.stroke();
      }
      for(const road of c.roads){
        trace(path,road);
        path.lineCap='round';path.lineJoin='round';path.lineWidth=road.width*.33+1;
        path.strokeStyle=c.district==='pass'?'#c6bd9b':'#dec68e';path.stroke();
      }
      if(scene?.complete&&scene.naturalWidth){
        path.globalCompositeOperation='source-atop';path.globalAlpha=c.district==='pass'?.38:.75;
        for(let yy=0;yy<360;yy+=85)for(let xx=0;xx<480;xx+=85)scenery(path,5,xx,yy,86,86);
      }
      g.drawImage(track,0,0);
    }
    if(!c.district&&G.hash(cx,0,59)<.29){
      g.lineCap='round';g.strokeStyle='#b59764';g.lineWidth=23;g.beginPath();g.moveTo(-12,180);g.lineTo(492,180);g.stroke();
      g.strokeStyle='#d9be81';g.lineWidth=16;g.stroke();
      if(scene?.complete&&scene.naturalWidth){
        g.save();g.beginPath();
        g.moveTo(0,173);
        for(let x=0;x<=480;x+=8)g.lineTo(x,173+Math.sin(x*.06)*1.7);
        for(let x=480;x>=0;x-=8)g.lineTo(x,188+Math.sin(x*.039)*1.6);
        g.closePath();g.clip();g.globalAlpha=.84;
        for(let x=0;x<480;x+=79)scenery(g,5,x,161,80,39);
        g.restore();
      }
      if(c.kind==='village'){
        g.strokeStyle='#ccb17d';g.lineWidth=11;g.beginPath();g.moveTo(240,180);g.lineTo(310,88);g.lineTo(405,51);g.stroke();
      }
    }
    if(c.kind==='village'||G.hash(cx,0,59)<.29){
      for(let i=0;i<140;i++){
        const x=G.hash(cx,cy,2000+i)*480,y=170+G.hash(cx,cy,2200+i)*20;
        g.fillStyle=i%2?'#e6d3a78a':'#936c484d';g.fillRect(x,y,1+i%3,1);
      }
    }
    if(c.river){
      g.fillStyle='#82c49a';g.fillRect(367,0,57,360);
      const water=g.createLinearGradient(372,0,420,0);
      for(const [offset,color] of [[0,'#7bcda9'],[.14,'#379eac'],[.48,'#207f9b'],[.78,'#369eb0'],[1,'#77c9a3']])water.addColorStop(offset,color);
      g.fillStyle=water;g.fillRect(372,0,48,360);
      for(let i=0;i<90;i++){
        const x=373+G.hash(cx,cy,6900+i)*45,y=G.hash(cx,cy,7030+i)*360;
        g.strokeStyle=i%2?'#9de2d144':'#135e8f32';g.lineWidth=1+G.hash(cx,cy,7100+i)*1.4;
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+3,y+3,x+1,y+8);g.stroke();
      }
      g.fillStyle='#76c9c3';g.fillRect(373,0,3,360);g.fillRect(416,0,3,360);
      for(let j=0;j<36;j++){
        const x=376+G.hash(cx,cy,j+744)*37,y=G.hash(cx,cy,j+844)*360;
        g.fillStyle=j%3===0?'#c0f5e59c':'#267f9b85';g.fillRect(x,y,2+G.hash(cx,cy,j+944)*7,1);
      }
      g.fillStyle='#6e5b43';g.fillRect(362,163,69,35);
      g.fillStyle='#c2a873';g.fillRect(362,166,69,29);
      for(let x=365;x<431;x+=6){g.fillStyle='#907847';g.fillRect(x,166,1,29);}
      g.fillStyle='#e3c78f';g.fillRect(362,166,69,2);
      sprite(g,11,397,198,86,52);
      if(hasSprites())for(let i=0;i<18;i++){
        const y=G.hash(cx,cy,6175+i)*360;
        if(Math.abs(y-180)<20)continue;
        sprite(g,5,i%2?365:425,y,11+i%5,10+i%4);
      }
    }
    if(c.kind==='ridge'){
      g.fillStyle='#b5b89866';g.beginPath();g.ellipse(340,110,90,52,.3,0,G.TAU);g.fill();
    }
    if(scene?.complete&&scene.naturalWidth){
      for(let i=0;i<37;i++){
        const x=G.hash(cx,cy,2105+i)*480,y=G.hash(cx,cy,2309+i)*360;
        if(Math.abs(y-180)<16||(c.river&&x>360&&x<432))continue;
        const wx=cx*G.CELL+x/480*G.CELL,wy=cy*G.CELL+y/360*G.CELL;
        if(c.objects.some(o=>o.type==='house'&&Math.abs(o.x-wx)<o.w/2+28&&Math.abs(o.y-wy)<o.h/2+28))continue;
        const size=8+G.hash(cx,cy,2044+i)*19;
        scenery(g,i%4===0?7:6,x,y,size,size*.75);
      }
    }
    terrain={...c,canvas:off};if(interest.size>48)interest.delete(interest.keys().next().value);interest.set(key,terrain);
    return terrain;
  }
  const block=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  function poly(points,color){
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(const point of points.slice(1))ctx.lineTo(...point);
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  function floor(o){
    const w=o.w,h=o.h*.75,l=-w/2,t=-h/2;
    const rug={inn:'#a65342',cottage:'#607c70',watch:'#667b60',market:'#4a867f',chapel:'#875883',fort:'#a75848'}[o.style];
    const tiled=['fort','chapel','glass'].includes(o.style);
    const ground={fort:'#ada886',chapel:'#d1ba9a',glass:'#c7a876',forge:'#a78361',mill:'#a47e50',watch:'#b1aa97'}[o.style]||'#bd945f';
    ellipse(6,h*.22,w*.57,h*.43,'#32442e56');
    block(l-5,t-5,w+10,h+10,'#766345');block(l,t,w,h,ground);
    const stride=tiled?16:8;
    for(let y=t;y<h/2;y+=stride){
      block(l,y,w,1,'#755c3a88');
      for(let x=l+((Math.round((y-t)/8)%2)*13);x<w/2;x+=26)block(x,y,1,stride-1,'#72523560');
    }
    if(rug){
      const long=o.side?h*.34:23,wide=o.side?34:22;
      block(-wide,-long,wide*2,long*2,rug);
      block(-wide+4,-long+4,wide*2-8,long*2-8,'#e1b878');
      block(-wide+7,-long+7,wide*2-14,long*2-14,rug);
      for(let j=-wide+4;j<wide-2;j+=6){block(j,long-2,3,5,'#f1d8ad');block(j,-long-2,3,4,'#f1d8ad');}
    }
    for(const wall of o.walls){
      const x=wall.x0-o.x,y=(wall.y0-o.y)*.75,w=wall.x1-wall.x0,h=(wall.y1-wall.y0)*.75;
      block(x,y-5,w,h+5,'#654d38');block(x+1,y-5,w-2,3,'#e5cea5');
    }
    block(-o.door/2,h/2-4,o.door,8,'#92734c');
    if(o.side)block(w/2-4,-27,8,54,'#aa8754');
    for(const f of o.furniture){
      const x=f.dx,y=f.dy*.75;
      if(f.kind==='furnace'){
        block(x-18,y-13,36,28,'#554035');block(x-14,y-12,28,18,'#99836d');
        ellipse(x,y+5,12,8,'#6f322d');ellipse(x,y+5,8,6,'#ff9c4b');
        ellipse(x,y+4,4,4,'#ffdb82');
      }else if(f.kind==='anvil'){
        block(x-10,y+4,20,7,'#865b40');poly([[x-17,y-5],[x+18,y-5],[x+8,y+3],[x-8,y+3]],'#606d74');
        line(x-13,y-5,x+15,y-5,'#b3bdc1',2);
      }else if(f.kind==='plants'){
        block(x-28,y-11,56,23,'#806245');block(x-25,y-8,50,15,'#503f32');
        if(!scenery(ctx,6,x-28,y-21,56,29))for(let i=0;i<4;i++)ellipse(x-18+i*12,y,8,7,'#6ca65a');
      }else if(f.kind==='logs'){
        for(let i=0;i<4;i++){
          line(x-17,y-9+i*5,x+17,y-9+i*5,'#74503b',6);
          ellipse(x+17,y-9+i*5,4,3,'#ce9c61');
        }
      }else if(['counter','bench','pew','altar'].includes(f.kind)){
        const altar=f.kind==='altar';
        block(x-24,y-8,48,21,altar?'#998071':'#745032');
        block(x-23,y-10,46,14,altar?'#ddc7a3':'#be8d54');
        line(x-24,y-9,x+24,y-9,'#e0b986',2);
        if(f.kind==='counter'||f.kind==='altar'){
          ellipse(x-11,y-6,5,3,'#d6bd77');ellipse(x+8,y-6,4,3,'#a4b87e');
        }
      }else if(f.kind==='bed'){
        block(x-13,y-14,24,32,'#73513b');block(x-10,y-13,18,26,'#f4e2c4');
        block(x-10,y-5,18,17,'#789a74');block(x-10,y+7,18,3,'#a9c48a');
      }else if(f.kind==='rack'){
        block(x-12,y-9,26,16,'#694832');block(x-10,y-6,22,5,'#d3a66b');
        block(x-8,y-7,4,6,'#a4543c');block(x-1,y-7,5,6,'#7c9481');block(x+6,y-7,3,6,'#a88ebb');
      }else if(f.kind==='barrel'){
        ellipse(x,y+3,10,9,'#604b39');ellipse(x,y-2,10,6,'#b7854b');
        line(x-8,y+2,x+8,y+2,'#473e35',2);
      }else{
        ellipse(x+2,y+5,15,9,'#704d34');ellipse(x,y,14,9,'#b47b4d');
        ellipse(x-5,y+2,4,3,'#f3d6a5');ellipse(x+5,y-1,3,2,'#e5e1b2');
      }
    }
  }
  function roof(o,alpha){
    if(alpha<.025)return;
    const l=-o.w/2-9,r=o.w/2+9,t=-o.h*.375-12,b=o.h*.375+4,peak=t-29;
    const [light,dark]=({inn:['#b5654e','#874336'],cottage:['#6996a4','#426a7f'],store:['#9675a0','#684873'],watch:['#849077','#566f59']}[o.style]||['#a38d69','#5d624f']);
    ctx.save();ctx.globalAlpha=alpha;
    const index={inn:0,cottage:1,store:2,watch:3}[o.style];
    const grand={market:0,mill:1,fort:2,chapel:3,glass:4,forge:5}[o.style];
    if(grand!==undefined&&buildings?.complete&&buildings.naturalWidth){
      ctx.drawImage(buildings,grand%3*320,Math.floor(grand/3)*320,320,320,l-6,t-58,r-l+12,b-t+71);
      ctx.restore();return;
    }
    if(index!==undefined&&scenery(ctx,index,l-5,t-57,r-l+10,b-t+69)){ctx.restore();return;}
    block(l+7,b-11,r-l-14,22,o.style==='watch'?'#a4ac9a':'#cbb088');
    block(-o.door/2,b-9,o.door,14,'#483629');
    for(const x of [l+20,r-36]){block(x,b-7,16,13,'#514031');block(x+3,b-5,10,8,'#dab876');line(x+8,b-6,x+8,b+3,'#514031',1.5);}
    poly([[l,t+6],[l+18,peak],[r-18,peak],[r,t+6],[r,b-7],[l,b-7]],dark);
    poly([[l,t+6],[l+18,peak],[r-18,peak],[r,t+6]],light);
    block(l,t+8,r-l,b-t-17,light);
    for(let y=t+12,n=0;y<b-8;y+=8,n++){
      line(l+1,y,r-1,y,dark,1.8);
      for(let x=l+7+n%2*8;x<r-5;x+=16)line(x,y,x,y-7,'#e5c2a64d',1);
    }
    line(l+18,peak,r-18,peak,'#f2d7ac',3);line(l,b-7,r,b-7,'#543d3b',4);
    block(r-34,t-24,16,23,'#777973');block(r-36,t-26,20,5,'#a9ac9b');
    if(o.style==='watch'){
      block(l+8,t-11,r-l-16,25,'#78877c');
      for(let x=l+10;x<r-12;x+=14)block(x,t-17,8,7,'#bfc1a9');
      block(-6,t-1,12,14,'#384942');block(-2,t,4,12,'#cdb175');
    }else if(o.style==='inn'){
      poly([[-27,t+18],[0,t-9],[27,t+18]],'#7d4338');poly([[-21,t+17],[0,t-3],[21,t+17]],'#d99a66');
      block(-8,t+8,16,12,'#513a34');block(-5,t+10,10,8,'#ffe293');
    }else if(o.style==='store'){
      for(let x=-28,i=0;x<28;x+=8,i++)block(x,b-9,8,12,i%2?'#dcbf8a':'#88678f');
      line(-28,b+3,28,b+3,'#634465',2);
    }
    ctx.restore();
  }
  function object(o,x,y){
    if(o.type==='stall'){
      ellipse(x,y,26,9,'#53573560');
      block(x-17,y-17,34,17,'#885c3e');block(x-18,y-18,36,5,'#c19558');
      line(x-17,y-9,x-17,y-31,'#8c633f',3);line(x+17,y-9,x+17,y-31,'#8c633f',3);
      const color=['#62aa9c','#d68665','#a996be'][o.variant%3];
      for(let i=0;i<6;i++)block(x-21+i*7,y-32,7,11,i%2?'#f3dfb2':color);
      for(let i=0;i<4;i++)ellipse(x-12+i*8,y-17,3,2,i%2?'#e9c480':'#a9b66e');
      return;
    }
    if(o.type==='planter'){
      block(x-17,y-7,34,12,'#92704d');
      if(!scenery(ctx,6,x-20,y-23,40,22))ellipse(x,y-7,16,8,'#6f9d58');
      return;
    }
    if(o.type==='logs'){
      for(let j=0;j<4;j++){
        line(x-18,y-12+j*6,x+16,y-12+j*6,'#865b3d',6);
        ellipse(x+16,y-12+j*6,4,3,'#d9a870');
      }
      return;
    }
    if(o.type==='well'){
      ellipse(x+3,y+3,31,17,'#735e44');ellipse(x,y-4,29,17,'#bcb3a3');
      ellipse(x,y-5,20,11,'#506e74');ellipse(x-3,y-4,13,6,'#6ab6b6');
      line(x-23,y-4,x-23,y-31,'#74533a',5);line(x+23,y-4,x+23,y-31,'#74533a',5);
      poly([[x-29,y-27],[x,y-45],[x+29,y-27]],'#98614b');return;
    }
    if(o.type==='fence'){
      line(x-15,y-11,x+15,y-11,'#77533a',5);line(x-15,y-3,x+15,y-3,'#a77a52',4);
      line(x-10,y+4,x-10,y-20,'#6d5039',5);return;
    }
    if(o.type==='sign'){
      line(x,y+4,x,y-25,'#6e4d34',4);block(x-9,y-26,23,13,'#a97547');block(x-7,y-25,20,2,'#ddba7d');
      line(x-4,y-19,x+9,y-19,'#f1ce92',1);return;
    }
    const art={tree:[0,100],rock:[3,79],crate:[4,46],brush:[5,54]}[o.type];
    if(art&&hasSprites()){
      ellipse(x+7,y+2,art[1]*.29,art[1]*.095,'#253e3359');
      sprite(ctx,art[0],x,y+4,art[1],art[1],o.type==='tree'&&o.variant>.5);
      return;
    }
    if(o.type==='tree'){
      ellipse(x+9,y+2,27,10,'#1c492751');
      ctx.fillStyle='#795037';ctx.fillRect(x-4,y-29,8,29);
      const leaf=o.variant>.51?'#479657':'#39834f';
      ellipse(x,y-26,26,24,'#286844');ellipse(x-10,y-32,18,17,leaf);ellipse(x+10,y-32,17,17,leaf);
      ellipse(x-1,y-42,19,15,leaf);ellipse(x-6,y-46,12,6,'#aad26366');
      return;
    }
    if(o.type==='rock'){
      ellipse(x+7,y+4,29,10,'#32532b50');
      ctx.beginPath();ctx.moveTo(x-23,y+1);ctx.lineTo(x-17,y-20);ctx.lineTo(x-4,y-27);ctx.lineTo(x+16,y-23);ctx.lineTo(x+26,y-9);ctx.lineTo(x+19,y+2);ctx.closePath();ctx.fillStyle='#838e83';ctx.fill();
      line(x-17,y-20,x+15,y-22,'#c0c6a5',3);line(x-22,y+1,x+19,y+2,'#536a60',3);return;
    }
    if(o.type==='crate'){
      ellipse(x+2,y+3,18,6,'#32552b66');
      ctx.fillStyle='#6d4d2d';ctx.fillRect(x-15,y-22,30,24);
      ctx.fillStyle='#ce9e59';ctx.fillRect(x-12,y-20,24,19);
      line(x-11,y-2,x+11,y-18,'#946436',4);line(x-12,y-19,x+12,y-19,'#ebc57e',2);return;
    }
    ellipse(x,y,17,7,'#427f4080');ellipse(x-5,y-7,10,8,'#569347');ellipse(x+6,y-7,11,9,'#4c9049');
  }
  function caption(text,x,y,color,size=11){
    ctx.font='bold '+size+'px Arial,sans-serif';ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=3.4;ctx.strokeStyle='#102923';ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  function character(p,x,y,own){
    const isPlayer=p.kind==='player';
    if(hasSprites()){
      const c=G.classes[p.cls],left=Math.cos(p.dir)<0;
      const index=isPlayer?(G.weapons[c.weapon].type==='bow'?7:6):p.kind==='dragon'?9:8;
      const size=isPlayer?73:p.kind==='dragon'?148:41;
      const moving=Math.abs(p.vx||0)+Math.abs(p.vy||0)>7;
      const now=performance.now()/1000,pose=poses.get(p.id);
      const bow=isPlayer&&G.weapons[c.weapon].type==='bow';
      const step= p.stride||0;
      const bob=!isPlayer&&moving?Math.abs(Math.sin(now*13))*3:0;
      const onHit=now-(pose?.hitAt??-1)<.15;
      const roll=isPlayer&&p.rolling>0;
      const activePose=isPlayer&&pose?.kind&&now-pose.at<pose.duration;
      let frame=-1,face=left,offset=0,stretch=1,sheet=motion,lean=0,lift=0;
      if(activePose){
        const progress=G.clamp((now-pose.at)/pose.duration,0,.999);
        face=Math.cos(pose.dir)<0;
        const row=bow?18:6;
        if(pose.kind==='windup')frame=row+Math.min(bow?4:2,Math.floor(progress*(bow?5:3)));
        else{
          frame=bow?(progress<.56?row+5:progress<.82?row+1:row):row+Math.min(5,3+Math.floor(progress*3));
          offset=(face?-1:1)*(bow?-2:pose.special?15:8)*Math.sin(Math.PI*progress);
          lean=(face?-1:1)*(bow?-.09:.18)*Math.sin(Math.PI*progress);
          stretch+=.065*Math.sin(Math.PI*progress);
        }
      }else if(isPlayer&&(roll||moving)){
        frame=(bow?12:0)+Math.floor(step)%6;
        face=Math.abs(p.vx)>16?p.vx<0:left;
        if(!roll&&Math.abs(p.vy)>Math.abs(p.vx)*1.22&&directions?.complete&&directions.naturalWidth){
          sheet=directions;
          frame=(bow?12:0)+(p.vy<0?6:0)+Math.floor(step)%6;
          face=false;
        }
        const takeoff=G.clamp((p.moveAge||0)/.11,0,1);
        lean=G.clamp(p.vx/720,-.25,.25)*(.40+.6*takeoff);
        if(roll){lean=G.clamp((p.dx||0)*.27,-.27,.27);stretch=.87+Math.sin((1-p.rolling/.18)*Math.PI)*.12;lift=4;}
        else lift=Math.abs(Math.sin(step*Math.PI/3))*2.5;
      }else{
        if(isPlayer)frame=bow?18:6;
        stretch=1+Math.sin(now*3+p.x*.01)*.025;
        const braking=G.clamp(1-(p.idleAge||0)/.16,0,1);
        stretch-=.086*Math.sin(braking*Math.PI);
        lean=(p.lastDirection||0)*braking*.13;
      }
      ellipse(x,y+1,size*.2,size*.066,'#173c5a60');
      if(own||p.guard>0){
        ellipse(x,y+2,26,10,'#79ffdb99');ellipse(x,y+2,22,7,'#1a655bba');
        if(own){ctx.beginPath();ctx.moveTo(x-6,y-size-29);ctx.lineTo(x+6,y-size-29);ctx.lineTo(x,y-size-19);ctx.closePath();ctx.fillStyle='#bbfff0';ctx.fill();}
      }
      if(roll&&frame>=0){
        for(let i=2;i>=1;i--){
          ctx.globalAlpha=.18-i*.045;
          motionFrame(frame,x-(p.dx||0)*18*i,y+6-(p.dy||0)*12*i,size*1.13,face,.85);
        }
        ctx.globalAlpha=1;
      }
      ctx.save();
      if(onHit){
        const hit=G.clamp(1-(now-pose.hitAt)/.15,0,1);
        offset+=Math.cos(pose.hitDir)*hit*7;
        lean+=Math.cos(pose.hitDir)*hit*.20;stretch-=hit*.055;
        if('filter' in ctx)ctx.filter='brightness(1.55) saturate(.72)';
      }
      if(!isPlayer){
        const time=p.renderTime,dragon=p.kind==='dragon';
        const hop=p.hopAt===undefined?-1:(time-p.hopAt)/.38;
        const blast=now-(pose?.blastAt??-1);
        let stage=0,lift=0,shape=1;
        if(dragon){
          if(p.wind)stage=Math.min(2,Math.floor(G.clamp(1-(p.wind.at-time)/.9,0,.99)*3));
          else if(blast<.46)stage=3+Math.min(2,Math.floor(blast/.155));
          else if(moving){lift=Math.abs(Math.sin(time*14))*3;shape=1+Math.sin(time*14)*.055;}
          else shape=1+Math.sin(time*3)*.037;
        }else if(hop>=0&&hop<1){
          stage=Math.min(5,Math.floor(hop*6));
          lift=Math.sin(Math.PI*G.clamp((hop-.20)/.80,0,1))*19;
        }else shape=1+Math.sin(time*4+p.x)*.075;
        if(!monsterFrame(dragon?1:0,stage,x+offset,y+6-lift,dragon?size*1.11:size*1.3,face,shape))
          sprite(ctx,index,x+offset,y+6-lift,size,size*shape,face);
      }else if(frame<0||!motionFrame(frame,x+offset,y+6-lift,size*1.18,face,stretch,sheet,lean))
        sprite(ctx,index,x+offset,y+6-bob,size,size*stretch,face);
      ctx.restore();
      if(isPlayer||p.hp<p.max){
        const labelY=y-size+1-bob;
        const title=isPlayer?p.name+'   Lv '+p.lv:p.name;
        ctx.font='bold 13px Arial,sans-serif';
        const w=Math.max(62,ctx.measureText(title).width+14);
        ctx.beginPath();ctx.roundRect(x-w/2,labelY-16,w,26,7);ctx.fillStyle='#152925ef';ctx.fill();
        caption(title,x,labelY-3,own?'#dcfff0':'#fffbe7',13);
        ctx.beginPath();ctx.roundRect(x-w/2+5,labelY+2,(w-10)*G.clamp(p.hp/p.max,0,1),5,2);
        ctx.fillStyle=own?'#8cf784':'#c4ee72';ctx.fill();
      }
      return;
    }
    if(!isPlayer){
      const b=p.kind==='dragon',r=b?41:15,body=b?'#d85e59':'#7ddb7a';
      ellipse(x,y+2,r,9,'#263c2c69');
      if(b){ellipse(x-28,y-32,23,13,'#a83f3a');ellipse(x+28,y-32,23,13,'#a83f3a');}
      ellipse(x,y-r*.57,r,r*.68,'#245744');
      ellipse(x,y-r*.63,r-2,r*.62,body);
      ellipse(x-5,y-r*.69,2,3,'#182b2d');ellipse(x+5,y-r*.69,2,3,'#182b2d');
      if(b||p.hp<p.max)bar(p.hp/p.max,x-r,y-r*1.5-8,r*2,'#f08b76');
      return;
    }
    const c=G.classes[p.cls],left=Math.cos(p.dir)<0,sign=left?-1:1;
    if(own||p.guard>0){ellipse(x,y+1,20,7,own?'#75ffd67e':'#f4ffce66');}
    ellipse(x,y+1,14,5,'#1e443572');
    const stride=(Math.abs(p.vx||0)+Math.abs(p.vy||0)>7?Math.sin(performance.now()/65)*3:0);
    line(x-6,y-7,x-8+stride,y,'#223c39',5);line(x+5,y-8,x+8-stride,y,'#223c39',5);
    ellipse(x,y-13,10,10,'#203c3a');ellipse(x,y-15,8,8,c.color);
    ellipse(x-2*sign,y-24,10,9,'#473c33');ellipse(x+2*sign,y-23,7,7,'#f5cb97');
    ellipse(x+5*sign,y-24,1.25,1.5,'#203136');
    if(G.weapons[c.weapon].type==='blade'){
      line(x+6*sign,y-13,x+23*sign,y-25,'#233844',5);line(x+8*sign,y-15,x+23*sign,y-25,'#e6e9da',3);
      line(x+8*sign,y-19,x+12*sign,y-13,'#daa156',3);
    }else{
      ctx.beginPath();ctx.ellipse(x+11*sign,y-15,8,12,0,left?.5:-Math.PI/2,left?Math.PI*1.5:Math.PI/2);ctx.strokeStyle='#835334';ctx.lineWidth=2.5;ctx.stroke();
      line(x+10*sign,y-27,x+10*sign,y-3,'#efe3b1',1);
    }
    bar(p.hp/p.max,x-20,y-38,40,own?'#94f5bb':'#f2a87d');
    caption(p.name+' · '+p.lv,x,y-44,own?'#bdffe3':'#fff7dd');
  }
  function bar(r,x,y,w,c){
    ctx.fillStyle='#17302c';ctx.fillRect(x-1,y-1,w+2,5);ctx.fillStyle=c;ctx.fillRect(x,y,w*G.clamp(r,0,1),3);
  }
  function effect(f,age){
    const v=worldToScreen(f.x,f.y);ctx.save();ctx.translate(v.x,v.y);ctx.scale(scale,scale);
    ctx.globalAlpha=G.clamp(age/.24,0,1);
    if(f.type==='arc'){
      const phase=G.clamp((.33-age)/.19,0,1);
      if(phase>=1){ctx.restore();return;}
      ctx.scale(1,.75);
      const start=f.a-1.24+phase*.65,end=Math.min(f.a+1.24,start+.55+phase*1.65);
      ctx.lineCap='round';
      ctx.beginPath();ctx.arc(0,0,f.r*(.82+phase*.17),start,end);
      ctx.strokeStyle=f.special?'#aefdeb':'#ffce78';ctx.lineWidth=13*(1-phase*.65);ctx.stroke();
      ctx.strokeStyle='#fff8d0';ctx.lineWidth=4*(1-phase*.55);ctx.stroke();
      ctx.beginPath();ctx.arc(0,0,f.r*.86,start+.18,end+.08);
      ctx.strokeStyle='#fff0ba99';ctx.lineWidth=2;ctx.stroke();
    }else if(f.type==='hit'){
      const elapsed=.33-age;
      if(elapsed<.13){
        const strength=1-elapsed/.13;
        const r=8+elapsed*105;
        ctx.save();ctx.translate(0,-22);ctx.rotate(f.a||0);
        ctx.globalAlpha*=strength;
        for(let i=0;i<5;i++){
          const a=i*G.TAU/5;
          line(0,0,Math.cos(a)*r,Math.sin(a)*r*.74,'#fff8ca',2.5);
        }
        ellipse(0,0,4,4,'#fffbe8');ctx.restore();
      }
      caption(String(f.n),0,-32-elapsed*62,'#fff0b3',16);
    }
    else if(f.type==='dash'){ellipse(0,0,27,9,'#b5ffdc8c');}
    else if(f.type==='blast'){
      const progress=G.clamp((.33-age)/.33,0,1),r=f.r*(.46+progress*.62);
      ellipse(0,0,r,r*.75,'#ff714d72');
      ctx.beginPath();ctx.ellipse(0,0,r,r*.75,0,0,G.TAU);
      ctx.strokeStyle='#ffe090';ctx.lineWidth=4*(1-progress)+1;ctx.stroke();
      const start=worldToScreen(f.fromX,f.fromY);
      line((start.x-v.x)/scale,(start.y-v.y)/scale-32,0,-5,'#ff6e35',21*(1-progress)+3);
      line((start.x-v.x)/scale,(start.y-v.y)/scale-32,0,-5,'#ffe393',7*(1-progress)+1);
    }
    else if(f.type==='level'){ellipse(0,0,38,12,'#adffbc8c');}
    else if(f.type==='break'||f.type==='loot'){ellipse(0,-2,17,6,'#ffe5a280');}
    ctx.restore();
  }
  function paint(now,dt){
    if(!state||!cam)return;
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle='#67884d';ctx.fillRect(0,0,viewW,viewH);
    const me=state.me,smoothing=1-Math.exp(-dt*17);
    const pointer=controls.mouse;
    const followX=pointer?G.clamp((pointer.x-viewW*.5)/scale*.085,-48,48):0;
    const followY=pointer?G.clamp((pointer.y-viewH*.5)/scale*.085,-38,38):0;
    const follow=1-Math.exp(-dt*10);
    cam.x+=(me.x+followX-cam.x)*follow;cam.y+=(me.y+followY-cam.y)*follow;
    const ox=viewW/(2*scale)+90,oy=viewH/(2*scale*.75)+120;
    const drawables=[],houses=[];
    for(let y=Math.max(0,Math.floor((cam.y-oy)/G.CELL));y<=Math.min(G.SIZE/G.CELL-1,Math.floor((cam.y+oy)/G.CELL));y++)
      for(let x=Math.max(0,Math.floor((cam.x-ox)/G.CELL));x<=Math.min(G.SIZE/G.CELL-1,Math.floor((cam.x+ox)/G.CELL));x++){
        const t=tile(x,y),s=worldToScreen(x*G.CELL,y*G.CELL);
        ctx.drawImage(t.canvas,s.x,s.y,G.CELL*scale+.45,G.CELL*scale*.75+.45);
        if(t.river)for(let i=0;i<15;i++){
          const sx=s.x+(942+G.hash(x,y,1830+i)*85)*scale;
          const travel=(now*.061+G.hash(x,y,183+i)*900)%900;
          if(travel>398&&travel<500)continue;
          const sy=s.y+travel*scale;
          line(sx,sy,sx+3*scale,sy+12*scale,i%3?'#c1f1db80':'#12698370',1.6*scale);
        }
        for(const o of t.objects)if(Math.abs(o.x-cam.x)<ox+(o.w||0)/2&&Math.abs(o.y-cam.y)<oy+(o.h||0)/2&&!openSet.has(o.id)){
          if(o.type==='house')houses.push(o);
          else drawables.push({o,kind:'object'});
        }
      }
    activeHouse=houses.find(o=>G.inside(o,me.x,me.y));
    for(const o of houses){
      const at=worldToScreen(o.x,o.y),goal=o===activeHouse?0:1;
      const opacity=roofs.get(o.id)??goal;
      roofs.set(o.id,opacity+(goal-opacity)*(1-Math.exp(-dt*18)));
      const uncovered=1-roofs.get(o.id);
      if(uncovered>.015){
        ctx.save();ctx.globalAlpha=uncovered;ctx.translate(at.x,at.y);ctx.scale(scale,scale);floor(o);ctx.restore();
      }
      drawables.push({o,kind:'roof',z:o.y+o.h/2+5});
    }
    if(roofs.size>80){const visible=new Set(houses.map(o=>o.id));for(const k of roofs.keys())if(!visible.has(k))roofs.delete(k);}
    const time=state.time+(now-frameAt)/1000;
    const ids=new Set();
    for(const p of state.entities){
      ids.add(p.id);
      let v=visual.get(p.id);
      if(!v){v={x:p.x,y:p.y};visual.set(p.id,v);}
      const oldX=v.x,oldY=v.y;
      v.x+=(p.x-v.x)*smoothing;v.y+=(p.y-v.y)*smoothing;
      const dx=v.x-oldX,dy=v.y-oldY;
      const stepDistance=Math.hypot(dx,dy),walking=stepDistance>dt*16;
      v.moveAge=walking?(v.moveAge||0)+dt:0;
      v.idleAge=walking?0:(v.idleAge||0)+dt;
      if(Math.abs(dx)>dt*25)v.lastDirection=Math.sign(dx);
      v.stride=((v.stride||0)+stepDistance/18)%6;
      const strideMark=Math.floor(v.stride);
      if(p.kind==='player'&&walking&&(strideMark===0||strideMark===3)&&v.lastStep!==strideMark&&particles.length<245){
        particles.push({x:v.x,y:v.y,vx:-dx*5,vy:-dy*5,life:.22,z:1,lift:14,color:'#ded5a9',dust:true});
      }
      v.lastStep=strideMark;
      drawables.push({o:{...p,x:v.x,y:v.y,vx:dx/Math.max(.001,dt),vy:dy/Math.max(.001,dt),stride:v.stride,moveAge:v.moveAge,idleAge:v.idleAge,lastDirection:v.lastDirection,renderTime:time},kind:'entity'});
      if(p.wind){
        const s=worldToScreen(p.wind.x,p.wind.y),r=p.wind.r*scale,fill=G.clamp(1-(p.wind.at-time)/.9,0,1);
        ellipse(s.x,s.y,r,r*.75,'#c52c4170');
        ellipse(s.x,s.y,r*fill,r*fill*.75,'#f46c5f78');
        ctx.beginPath();ctx.ellipse(s.x,s.y,r,r*.75,0,0,G.TAU);ctx.lineWidth=2;ctx.strokeStyle='#ffad8a';ctx.stroke();
      }
    }
    for(const [id,f] of defeated){
      const elapsed=now/1000-f.at;
      if(elapsed>.32){defeated.delete(id);continue;}
      if(!ids.has(id))drawables.push({o:{...f,progress:G.clamp(elapsed/.32,0,1)},kind:'defeat'});
    }
    for(const id of visual.keys())if(!ids.has(id)){visual.delete(id);poses.delete(id);}
    for(const o of state.drops)drawables.push({o,kind:'drop'});
    drawables.sort((a,b)=>(a.z??a.o.y)-(b.z??b.o.y));
    for(const {o,kind} of drawables){
      const s=worldToScreen(o.x,o.y);ctx.save();ctx.translate(s.x,s.y);ctx.scale(scale,scale);
      if(kind==='roof')roof(o,roofs.get(o.id));
      else if(kind==='object')object(o,0,0);
      else if(kind==='entity')character(o,0,0,o.id===me.id);
      else if(kind==='defeat'){
        ctx.globalAlpha=1-o.progress;
        ctx.rotate(Math.cos(o.a)*o.progress*.65);
        const bow=o.cls&&G.weapons[G.classes[o.cls].weapon].type==='bow';
        if(o.entityKind==='player')motionFrame(bow?18:6,0,6,85,Math.cos(o.a)<0,1-o.progress*.45);
        else monsterFrame(o.entityKind==='dragon'?1:0,5,0,5,o.entityKind==='dragon'?150:56,false,1-o.progress*.45);
      }
      else{
        const color=o.type==='armor'?'#c2a9fc':o.type==='heal'?'#fc8d9d':'#ffdf8b';
                const lift=10+Math.sin(time*5+o.x)*3;
        ellipse(0,0,15,7,color+'55');ellipse(0,0,10,4,color+'6a');
        line(0,-1,0,-lift-18,color+'8c',1.4);
        caption(o.type==='armor'?'⬟':o.type==='heal'?'♥':'✦',0,-lift,color,18);
      }
      ctx.restore();
    }
    for(const b of state.shots){
      const delay=Math.min(.09,Math.max(0,time-state.time)),c=Math.cos(b.a),s=Math.sin(b.a);
      const v=worldToScreen(b.x+c*b.v*delay,b.y+s*b.v*delay);
      const y=v.y-14*scale;
      line(v.x-c*47*scale,y-s*35*scale,v.x-c*11*scale,y-s*8*scale,'#fff3a260',2*scale);
      line(v.x-c*20*scale,y-s*15*scale,v.x,y,'#60462d',4*scale);
      line(v.x-c*16*scale,y-s*12*scale,v.x,y,'#fff0a3',2.5*scale);
    }
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];p.life-=dt;
      if(p.life<=0){particles.splice(i,1);continue;}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=Math.max(0,p.z+p.lift*dt);p.lift-=160*dt;
      const v=worldToScreen(p.x,p.y);
      ctx.globalAlpha=Math.min(1,p.life*5);
      if(p.dust)ellipse(v.x,v.y-p.z*scale,5*scale,3*scale,p.color);
      else line(v.x-p.vx*.052*scale,v.y-(p.z+p.vy*.034)*scale,v.x,v.y-p.z*scale,p.color,2.2*scale);
    }
    ctx.globalAlpha=1;
    for(const f of state.effects)effect(f,Math.max(0,f.until-time));
    if(state.me.alive&&(controls.mouse||controls.aim)){
      const p=worldToScreen(me.x,me.y),x=p.x+Math.cos(controls.angle)*42*scale,y=p.y+Math.sin(controls.angle)*32*scale;
      ctx.beginPath();ctx.arc(x,y,3.5,0,G.TAU);ctx.strokeStyle='#e7ffdc';ctx.lineWidth=1.5;ctx.stroke();
    }
    for(const s of [controls.stick,controls.aim])if(s){
      ellipse(s.x,s.y,24,24,'#132e3066');ellipse(s.x+G.clamp(s.dx,-32,32),s.y+G.clamp(s.dy,-32,32),10,10,'#d6ffe0a6');
    }
  }
  const mapZoom=[1050,1800,2900];
  let mapLevel=1;
  for(const [id,delta] of [['zoomIn',-1],['zoomOut',1]]) $(id).onclick=()=>{
    mapLevel=G.clamp(mapLevel+delta,0,mapZoom.length-1);
    if(state)mini();
  };
  function mini(){
    const me=state.me,w=map.canvas?.width||512,h=map.canvas?.height||320,r=mapZoom[mapLevel];
    const ry=r*h/w;
    $('zoomIn').disabled=mapLevel===0;$('zoomOut').disabled=mapLevel===mapZoom.length-1;
    map.clearRect(0,0,w,h);map.fillStyle='#274c46';map.fillRect(0,0,w,h);
    const at=(x,y)=>[(x-me.x+r)/r*w/2,(y-me.y+ry)/ry*h/2];
    const tileSize=G.CELL/r*w/2;
    for(let cy=Math.floor((me.y-ry)/G.CELL);cy<=Math.floor((me.y+ry)/G.CELL);cy++)
      for(let cx=Math.floor((me.x-r)/G.CELL);cx<=Math.floor((me.x+r)/G.CELL);cx++){
        if(cx<0||cy<0||cx>=G.SIZE/G.CELL||cy>=G.SIZE/G.CELL)continue;
        const t=tile(cx,cy),[x,y]=at(cx*G.CELL,cy*G.CELL);
        map.drawImage(t.canvas,x,y,tileSize+.5,tileSize+.5);
        for(const o of t.objects){
          if(o.type==='crate'||o.type==='brush')continue;
          const [ox,oy]=at(o.x,o.y);
          if(o.type==='house'){
            const bw=o.w/r*w/2,bh=o.h/r*w/2,colors={market:'#70b9ac',mill:'#c2935c',fort:'#a5aaa1',chapel:'#ac89b5',glass:'#8acf91',forge:'#cb8865'};
            map.fillStyle='#54462e';map.fillRect(ox-bw/2-1,oy-bh/2-1,bw+2,bh+2);
            map.fillStyle=colors[o.style]||'#e2c581';map.fillRect(ox-bw/2,oy-bh/2,bw,bh);
          }else{
            map.beginPath();map.arc(ox,oy,o.type==='tree'?8:5,0,G.TAU);
            map.fillStyle=o.type==='tree'?'#326a37':'#879783';map.fill();
          }
        }
      }
    if(state.boss){
      const [x,y]=at(state.boss.x,state.boss.y);
      if(art?.complete&&art.naturalWidth)
        map.drawImage(art,448,0,64,64,G.clamp(x,24,w-24)-21,G.clamp(y,24,h-24)-21,42,42);
    }
    map.beginPath();map.arc(w/2,h/2,16,0,G.TAU);map.fillStyle='#104658';map.fill();map.strokeStyle='#baffed';map.lineWidth=3;map.stroke();
    map.save();map.translate(w/2,h/2);map.rotate(me.dir+Math.PI/2);
    map.beginPath();map.moveTo(0,-11);map.lineTo(8,8);map.lineTo(0,5);map.lineTo(-8,8);map.closePath();map.fillStyle='#baffed';map.fill();
    map.restore();
  }
  function hud(force=false){
    if(!state)return;
    const now=performance.now();if(!force&&now<hudAt)return;hudAt=now+120;
    const p=state.me,c=G.classes[p.cls];
    put('role',c.name);put('lvl','Lv '+p.lv);put('hpNumber','HP '+Math.ceil(p.hp)+' / '+p.max);
    $('game').dataset.style=G.weapons[p.weapon].type;
    $('healthMeter').setAttribute('aria-valuemax',String(p.max));
    $('healthMeter').setAttribute('aria-valuenow',String(Math.ceil(p.hp)));
    $('hp').style.width=p.hp/p.max*100+'%';
    $('xp').style.width=p.xp/p.next*100+'%';put('xpNumber','XP '+p.xp+' / '+p.next);
    put('region',activeHouse?G.styles[activeHouse.style].name:state.district?G.districts[state.district].name:names[state.region]);put('population',mode==='solo'?state.ranks.length:state.online);
    put('held',G.weapons[p.weapon].name);put('skillName',c.skill);
    for(const [id,t,key] of [['dash',p.dash,'Space'],['skill',p.skill,'Q']]){
      $(id).classList.toggle('cool',t>.01);put(id+'Cd',t>.01?t.toFixed(1)+'s':key);
    }
    put('objective',state.boss?'ドラゴン出現中':'ドラゴンの気配なし');
    $('hpNumber').title='防具 '+armorName(p.armor);
    const nextKey=p.picks.map(k=>k+String(p.perks[k]||0)).join();
    if(force||nextKey!==pickKey){
      pickKey=nextKey;$('upgrades').hidden=!p.picks.length||!p.alive;
      $('upgradeList').innerHTML=p.picks.map((k,i)=>'<button data-choice="'+i+'"><b>'+G.perks[k].mark+' '+G.perks[k].name+' · '+(i+1)+'</b><small>'+G.perks[k].desc+'</small></button>').join('');
    }
    const rows=state.ranks.slice(0,3).map((r,i)=>{
      const li=document.createElement('li');
      if(r.id===p.id)li.className='self';
      for(const v of ['♛ '+(i+1),r.name,r.score.toLocaleString('ja-JP')]){const cell=document.createElement('span');cell.textContent=v;li.append(cell);}
      return li;
    });
    $('rank').replaceChildren(...rows);mini();
  }
  function loop(now){
    const dt=Math.min(.045,(now-prev)/1000||.016);prev=now;
    if(playing&&state){
      if(mode==='solo'&&usable()){
        const p=world.players.get('you'),data=sample();
        if(data.choose)world.choose(p,data.choose);
        world.input(p,data);world.tick(dt);setState(world.snapshot(p));
      }else if(mode==='online')net(now);
      paint(now,dt);hud();
      if(!state.me.alive&&resultAt&&now>=resultAt&&!$('result').open)showResult();
    }
    requestAnimationFrame(loop);
  }
  renderLoadout();requestAnimationFrame(loop);
})();
