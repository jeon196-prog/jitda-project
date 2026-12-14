/** Fresh synthetic v11 review fixtures. This module has no production bindings. */
import {randomUUID} from 'node:crypto';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {createGameHandler} from '../lib/game-server.mjs';
import {ensureVirtualClassroom} from './local-preview-seed.mjs';

function mature(nation,name){
 const n=structuredClone(nation);n.nationName=name;n.era=7;n.landLevel=3;
 const learned=DATA.eras.flatMap(era=>DATA.questions.filter(q=>q.era===era.id&&(q.learningTrack||'basic')==='basic').slice(0,18));
 n.mastered=learned.map(q=>q.id);n.attempts=Object.fromEntries(learned.map(q=>[q.id,{count:1,correct:1,wrong:0,lastRewardDay:'2026-10-25'}]));n.xp=learned.length*20;
 for(const key of Object.keys(n.resources))n.resources[key]=1200;
 n.buildings=n.buildings.slice(0,2);n.nextBuildingId=3;
 const places=[[2,2],[4,2],[6,2],[8,2],[10,2],[3,4],[7,4],[9,4],[11,4],[2,6],[4,6],[6,6],[8,6],[10,6],[3,8],[5,8],[7,8],[9,8],[11,8],[4,10],[6,10],[8,10],[10,10]];
 const buildings=DATA.buildings.filter(b=>b.era<=7&&!b.scenarioReward&&!['hut','farm','path'].includes(b.id));
 const scenic=[...buildings.filter(b=>b.era>=5),...buildings].slice(0,places.length);
 scenic.forEach((b,i)=>n.buildings.push({uid:'b'+n.nextBuildingId++,id:b.id,x:places[i][0],y:places[i][1],level:i%3+1,paidCost:{...b.cost}}));
 n.characters=DATA.characters.slice(0,16).map(c=>({id:c.id,level:3,copies:6}));n.activeCharacterId=n.characters[0].id;n.villageCharacterIds=n.characters.slice(0,3).map(c=>c.id);
 n.treasures=DATA.treasures.slice(-20).map(t=>({id:t.id,foundAt:new Date().toISOString()}));n.exhibits=n.treasures.slice(-3).map(t=>t.id);
 n.development.levels={technology:2,agriculture:2,culture:2};
 E.discoverHiddenMissions(n,DATA);
 const v=E.validateNation(n,DATA);if(!v.ok)throw Error('Synthetic review nation invalid: '+v.errors.join(';'));
 return n;
}

export async function ensureRebirthPreview(db){
 const first=await ensureVirtualClassroom(db);
 if(db.sql.prepare("SELECT value FROM __local_preview WHERE key='rebirth-v11-ready'").get())return first;
 const handle=createGameHandler({db,data:DATA});
 const call=async(route,body,token)=>{
  const r=await handle(new Request('http://127.0.0.1/api/game/'+route,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)}));
  const result=await r.json();if(!r.ok)throw Error('Synthetic setup API failed: '+result.code);return result;
 };
 const row=db.sql.prepare('SELECT * FROM players WHERE id=?').get(first.playerId);
 const room=db.sql.prepare('SELECT * FROM rooms WHERE id=?').get(row.room_id);
 const put=(id,n)=>db.sql.prepare('UPDATE players SET nation_json=?,nation_name=?,version=version+1 WHERE id=?').run(JSON.stringify(n),n.nationName,id);
 let state=mature(JSON.parse(row.nation_json),'처음 피어난 문명');put(first.playerId,state);
 for(let cycle=0;cycle<2;cycle++){
  const result=await call('rebirth',{cycle,expectedCycle:cycle,requestId:randomUUID(),tradition:cycle?'collector':'architect',nationName:cycle?'온새미로':'두 번째 봄',keepFace:false,confirmation:'환생'},first.token);
  state=mature(result.nation,cycle?'온새미로':'두 번째 봄');
  if(cycle===0)for(const id of ['new-roots','new-encounters']){const r=E.claimRebirthChallenge(state,{challengeId:id},DATA);if(!r.ok)throw Error('Synthetic challenge failed');}
  put(first.playerId,state);
 }
 const friend=db.sql.prepare('SELECT * FROM players WHERE room_id=? AND id!=? ORDER BY nickname LIMIT 1').get(room.id,first.playerId);
 const joined=await call('join',{code:room.code,nickname:friend.nickname,nationName:friend.nation_name,pin:'4567'});
 put(friend.id,mature(JSON.parse(friend.nation_json),'친구가 남긴 옛 고을'));
 await call('rebirth',{cycle:0,expectedCycle:0,requestId:randomUUID(),tradition:'producer',nationName:friend.nation_name,keepFace:false,confirmation:'환생'},joined.token);
 db.sql.prepare('INSERT INTO __local_preview VALUES (?,?)').run('rebirth-v11-ready','synthetic-only');
 return first;
}
