'use strict';
require('./public/world.js');
const {createServer} = require('node:http');
const {randomBytes} = require('node:crypto');
const {readFileSync,mkdirSync,writeFileSync,renameSync} = require('node:fs');
const path = require('node:path');
const {performance} = require('node:perf_hooks');
const game = Magi;
const limit = 100;
const dataDir = process.env.MAGIGUN_DATA || path.join(__dirname,'data');
const savePath = path.join(dataDir,'profiles.json');
const profiles = new Map();
try {
  for (const [key,profile] of JSON.parse(readFileSync(savePath,'utf8'))) profiles.set(key,profile);
} catch (err) { if (err.code!=='ENOENT') throw err; }
const sessions = new Map();
let dirty=false;
const engine = game.engine({onProfile:()=>{dirty=true;}});
const token = ()=>randomBytes(24).toString('hex');
const publicFiles = Object.fromEntries([
  'index.html','style.css','world.js','client.js','landscape.webp','hud.webp','dash.webp',
  'blade.webp','bow.webp','skill-blade.webp','skill-bow.webp','sprites.webp','motion.webp','monsters.webp','scene.webp','directions.webp','buildings.webp',
].map(file=>['/'+file,file]));
publicFiles['/']='index.html';
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp'};
const files = new Map(Object.entries(publicFiles).map(([route,file])=>[route,{body:readFileSync(path.join(__dirname,'public',file)),type:types[path.extname(file)]}]));
function save() {
  if(!dirty)return;
  try {
    mkdirSync(dataDir,{recursive:true});
    writeFileSync(savePath+'.tmp',JSON.stringify([...profiles]),{mode:0o600});
    renameSync(savePath+'.tmp',savePath);
    dirty=false;
  } catch(err) {console.error('Profile save failed',err.message);}
}
function send(res,status,value) {
  if(res.destroyed)return;
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(value));
}
async function body(req) {
  let payload='';
  for await (const chunk of req) {
    payload+=chunk;
    if(payload.length>2048)throw new Error('payload');
  }
  const value=JSON.parse(payload||'{}');
  if(!value||Array.isArray(value)||typeof value!=='object')throw new Error('payload');
  return value;
}
function expire() {
  const now=performance.now();
  for(const [key,s] of sessions)if(now-s.seen>20000){sessions.delete(key);engine.leave(s.playerId);}
}
const server=createServer(async(req,res)=>{
  const route=req.url?.split('?')[0];
  if(req.method==='GET'){
    if(route==='/api/status'){expire();return send(res,200,{online:sessions.size,limit});}
    const file=files.get(route);
    if(!file)return send(res,404,{error:'ページが見つかりません'});
    res.writeHead(200,{'Content-Type':file.type,'X-Content-Type-Options':'nosniff'});
    return res.end(file.body);
  }
  if(req.method!=='POST'||!['/api/connect','/api/spawn','/api/state','/api/draw','/api/leave'].includes(route))return send(res,404,{error:'リクエストが見つかりません'});
  try{
    const data=await body(req),key=req.headers.authorization?.match(/^Bearer ([a-f0-9]{48})$/)?.[1];
    if(route==='/api/connect'){
      expire();
      const account=key&&profiles.has(key)?key:token();
      if(!sessions.has(account)&&sessions.size>=limit)return send(res,409,{error:'ワールドが満員です（100人）'});
      if(!profiles.has(account)){profiles.set(account,game.defaultProfile());dirty=true;}
      const active = sessions.get(account);
      if (active) active.seen = performance.now();
      else sessions.set(account,{playerId:randomBytes(12).toString('hex'),seen:performance.now(),lastState:0});
      return send(res,200,{token:account,profile:profiles.get(account),online:sessions.size,limit});
    }
    const session=sessions.get(key);
    if(!session)return send(res,401,{error:'接続が切れました。もう一度ワールドに接続してください'});
    session.seen=performance.now();
    if(route==='/api/leave'){sessions.delete(key);engine.leave(session.playerId);return send(res,200,{});}
    const profile=profiles.get(key);
    if(route==='/api/draw'){
      const result=game.drawReward(profile,data.pool);
      if(!result.error)dirty=true;
      return send(res,result.error?400:200,result);
    }
    let p=engine.players.get(session.playerId);
    if(route==='/api/spawn'){
      if(p?.alive)return send(res,409,{error:'すでに出撃しています'});
      p=engine.join(session.playerId,profile,data);
    }
    if(route==='/api/state'){
      const now=performance.now();
      if(now-session.lastState<38)return send(res,429,{error:'更新間隔が短すぎます'});
      session.lastState=now;
      if(data.choose)engine.choose(p,data.choose);
      engine.input(p,data);
    }
    if(!p)return send(res,200,{profile,online:sessions.size});
    return send(res,200,{...engine.snapshot(p),online:sessions.size});
  }catch(err){
    if(err instanceof SyntaxError||err.message==='payload')return send(res,400,{error:'入力形式が無効です'});
    console.error(err.message);
    send(res,500,{error:'ワールドサーバーでエラーが発生しました'});
  }
});
let previous=performance.now();
setInterval(()=>{
  const now=performance.now();
  engine.tick(Math.min(.075,(now-previous)/1000));
  previous=now;
},1000/30).unref();
setInterval(expire,1000).unref();
setInterval(save,2000).unref();
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{save();server.close(()=>process.exit(0));});
server.listen(Number(process.env.PORT||8080),process.env.HOST||'0.0.0.0',()=>{
  console.log('MAGIGUN.io on port '+server.address().port);
});
