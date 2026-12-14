// Optional developer fixture. Refuses every DB except the marked local preview.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import DATA from '../lib/game-data.mjs';
import {normalizeNation,validateNation} from '../public/game/civ-engine.mjs';
const base=new URL('../.local-data/',import.meta.url);
if(!readFileSync(new URL('VIRTUAL_DATA_ONLY.txt',base),'utf8').includes('synthetic'))throw Error('Synthetic marker required');
const db=new DatabaseSync(fileURLToPath(new URL('map-preview.sqlite',base)));
try{
  if(db.prepare("SELECT value FROM __local_preview WHERE key='fixtureKind'").get()?.value!=='virtual-21-only-v1')throw Error('Refusing non-virtual database');
  if(db.prepare('SELECT COUNT(*) count FROM players').get().count!==21)throw Error('Expected exactly 21 virtual students');
  if(db.prepare("SELECT value FROM __local_preview WHERE key='cosmeticShowcaseV11'").get()){console.log('Virtual shop fixture already prepared; purchases preserved.');process.exit(0);}
  const row=db.prepare('SELECT id,nickname,nation_json FROM players WHERE nickname=?').get('탐험가08');
  if(!row||row.nickname!=='탐험가08')throw Error('Expected virtual reviewer');
  const before=JSON.parse(row.nation_json);
  if(before.nickname!=='탐험가08'||before.era!==7)throw Error('Unexpected virtual state');
  if(before.cosmetics?.owned?.length)throw Error('Keep existing virtual purchases; use another marked fixture');
  const backup=new URL('before-shop-showcase-virtual08.json',base);
  if(existsSync(backup))throw Error('Keep the existing fixture backup intact');
  writeFileSync(backup,row.nation_json+'\n');
  const state=structuredClone(before),day=Date.now();
  // Distribute existing synthetic reward records over a week; no real attendance.
  Object.entries(state.attempts).forEach(([id,attempt],i)=>{if(state.mastered.includes(id)&&attempt.correct>0)attempt.lastRewardDay=new Date(day+9*3600000-(i%7)*86400000).toISOString().slice(0,10);});
  const groups=new Map();
  for(const [id,attempt] of Object.entries(state.attempts))if(state.mastered.includes(id)&&attempt.correct>0){const ids=groups.get(attempt.lastRewardDay)||[];ids.push(id);groups.set(attempt.lastRewardDay,ids);}
  const today=new Date(day+9*3600000).toISOString().slice(0,10);
  state.cosmeticStudy={version:1,days:[...groups].filter(([,ids])=>ids.length>=3).map(([date])=>date).sort(),today:{day:today,questionIds:groups.get(today)||[]}};
  state.resources.wood=4000;state.resources.grain=3000;state.resources.energy=1500;
  const normalized=normalizeNation(state,DATA),valid=validateNation(normalized,DATA);
  if(!valid.ok)throw Error('Invalid synthetic shop fixture: '+valid.errors.join('; '));
  db.exec('BEGIN IMMEDIATE');
  try{
    db.prepare('UPDATE players SET nation_json=?,version=version+1 WHERE id=?').run(JSON.stringify(normalized),row.id);
    db.prepare('INSERT INTO __local_preview(key,value) VALUES(?,?)').run('cosmeticShowcaseV11','synthetic-seven-day-shopping-review-only');
    db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error;}
  console.log('Only virtual reviewer 08 prepared for shop QA; original fixture backed up.');
}finally{db.close();}
