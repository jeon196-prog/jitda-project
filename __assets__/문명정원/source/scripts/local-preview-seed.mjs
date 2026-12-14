import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';
import {createGameHandler} from '../lib/game-server.mjs';

const fakeNationNames=['온새미로','다온','라온','해솔','가온','하늘숲','푸른나래','별하','도담','미리내','한울','아라','여울','나린','누리','솔빛','해오름','달보드레','봄여울','들꽃','새빛'];
const today=()=>new Date(Date.now()+9*60*60*1000).toISOString().slice(0,10);
export async function ensureVirtualClassroom(db){
  db.sql.exec('CREATE TABLE IF NOT EXISTS __local_preview (key TEXT PRIMARY KEY,value TEXT NOT NULL)');
  const existing=db.sql.prepare("SELECT value FROM __local_preview WHERE key='studentSession'").get();
  if(existing)return JSON.parse(existing.value);
  if(Number(db.sql.prepare('SELECT COUNT(*) AS count FROM rooms').get().count)!==0)throw new Error('Preview seeding requires an empty development database.');
  const handle=createGameHandler({db,data:DATA});
  async function call(route,payload){
    const response=await handle(new Request('http://127.0.0.1/api/game/'+route,{
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)
    }));
    const result=await response.json();if(!response.ok)throw new Error('Virtual fixture creation failed: '+result.code);return result;
  }
  const classroom=await call('rooms',{className:'가상 학급 · 21명의 문명정원',teacherName:'로컬 선생님',pin:'831926',startEra:0});
  let first;
  for(let index=0;index<21;index++){
    const nickname='탐험가'+String(index+1).padStart(2,'0');
    const nationName=fakeNationNames[index];
    const joined=await call('join',{code:classroom.room.code,nickname,nationName,pin:'4567'});
    const era=index===0?3:index%8;
    const nation=E.createNation({nickname,nationName,startEra:era},DATA);
    nation.landLevel=index===0?2:Math.min(index%4,era>=4?3:era>=2?2:1);
    nation.mastered=DATA.questions.filter(question=>question.learningTrack!=='playful'&&(question.era<era||question.era===era&&Number(question.id.split('q')[1])<=12)).map(question=>question.id);
    nation.attempts=Object.fromEntries(nation.mastered.map(id=>[id,{count:1,correct:1,wrong:0,lastRewardDay:today()}]));
    nation.xp=nation.mastered.length*20;
    const learnedResources=new Set(['wood','grain',...DATA.eras.filter(item=>item.id<=era).map(item=>item.currency)]);
    for(const resource of learnedResources)nation.resources[resource]=180+index*7;
    const available=DATA.buildings.filter(building=>building.era<=era&&!['hut','farm','path'].includes(building.id));
    const advanced=available.filter(building=>building.era===era);
    const scenery=[...new Map([...advanced,...available.slice().reverse()].map(building=>[building.id,building])).values()].slice(0,7+index%6);
    const spots=[[3,3],[5,3],[7,4],[2,5],[6,6],[4,7],[7,6],[3,6],[6,2],[2,3],[5,7],[7,2]];
    scenery.forEach((building,which)=>nation.buildings.push({uid:'b'+nation.nextBuildingId++,id:building.id,x:spots[which][0],y:spots[which][1],level:1+((index+which)%3),paidCost:{...building.cost}}));
    const foundAt=new Date().toISOString();
    const treasurePool=DATA.treasures.filter(treasure=>treasure.era<=era);
    nation.treasures=treasurePool.slice(0,Math.min(treasurePool.length,3+index%8)).map(treasure=>({id:treasure.id,foundAt}));
    nation.exhibits=nation.treasures.slice(-3).map(treasure=>treasure.id);
    while(nation.exhibits.length<3)nation.exhibits.push(null);
    const validation=E.validateNation(nation,DATA);
    if(!validation.ok)throw new Error('Virtual nation validation failed: '+validation.errors.join('; '));
    db.sql.prepare('UPDATE players SET nation_json=?,version=0 WHERE id=?').run(JSON.stringify(nation),joined.playerId);
    if(index===0)first={token:joined.token,playerId:joined.playerId};
  }
  db.sql.prepare('INSERT INTO __local_preview VALUES (?,?)').run('studentSession',JSON.stringify(first));
  db.sql.prepare('INSERT INTO __local_preview VALUES (?,?)').run('fixtureKind','virtual-21-only-v1');
  return first;
}
