// Explicitly synthetic visual-QA fixture. Never imports or connects to production.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const directory=path.join(root,'.local-data');
if(!fs.readFileSync(path.join(directory,'VIRTUAL_DATA_ONLY.txt'),'utf8').includes('synthetic'))throw new Error('Unmarked preview');
const db=new DatabaseSync(path.join(directory,'map-preview.sqlite'));
const rooms=db.prepare('SELECT name FROM rooms').all();
if(rooms.length!==1||!rooms[0].name.startsWith('가상 학급')||db.prepare('SELECT COUNT(*) AS n FROM players').get().n!==21)throw new Error('Expected the synthetic 21-player classroom');
if(db.prepare("SELECT value FROM __local_preview WHERE key='growthShowcaseV9'").get()){console.log('Synthetic v9 showcase already prepared');db.close();process.exit(0);}
const owner=JSON.parse(db.prepare("SELECT value FROM __local_preview WHERE key='studentSession'").get().value);
const original=db.prepare('SELECT nation_json FROM players WHERE id=?').get(owner.playerId);
const old=JSON.parse(original.nation_json),nation=E.createNation({nickname:old.nickname,nationName:old.nationName,startEra:5},DATA);
fs.writeFileSync(path.join(directory,'before-growth-showcase-virtual.json'),original.nation_json,{flag:'wx'});
const date=new Date(Date.now()-86400000).toISOString().slice(0,10);
nation.landLevel=3;
nation.mastered=DATA.questions.filter(q=>q.era<5||q.era===5&&DATA.questions.filter(x=>x.era===5).indexOf(q)<12).map(q=>q.id);
nation.attempts=Object.fromEntries(nation.mastered.map(id=>[id,{count:1,correct:1,wrong:0,lastRewardDay:date}]));
nation.xp=nation.mastered.length*20;
for(const resource of Object.keys(nation.resources))nation.resources[resource]=['summon','excavation'].includes(resource)?18:1800;
nation.characters=['sejong','jangyeongsil','yisunshin','gwanggaeto','munikjeom','seondeok'].map(id=>({id,copies:3,level:2}));
nation.activeCharacterId='sejong';
nation.villageCharacterIds=['sejong','jangyeongsil','yisunshin'];
nation.development.levels={agriculture:1,technology:2,culture:1};
const foundAt=new Date().toISOString();
nation.treasures=DATA.treasures.filter(t=>t.era<5||['treasure-hunminjeongeum','treasure-war-diary'].includes(t.id)).map(t=>({id:t.id,foundAt}));
nation.exhibits=['treasure-gyeongcheonsa','treasure-hunminjeongeum','treasure-baekje-incense'];
nation.avatar.equipment.hand='treasure-hunminjeongeum';
nation.avatar.equipment.head='treasure-silla-crown';
const ids=['bronze','gwanggaeto-stele','observatory','market','treasure-gyeongcheonsa-replica','palace','hangul','kiln','flower','pine','pond','joseon-flower-arch','pavilion','harbor'];
const spots=[[2,3],[7,3],[10,4],[3,7],[8,7],[6,5],[10,8],[5,10],[2,9],[11,6],[8,10],[3,10],[11,10],[10,2]];
const taken=new Set(nation.buildings.map(b=>b.x+','+b.y));
for(const [index,id] of ids.entries()){
  const def=DATA.buildings.find(b=>b.id===id);if(!def)throw new Error('Missing showcase building');
  const [x,y]=spots[index];if(taken.has(x+','+y))throw new Error('Overlapping synthetic scenery');taken.add(x+','+y);
  nation.buildings.push({uid:'b'+nation.nextBuildingId++,id,x,y,level:id==='gwanggaeto-stele'||id==='treasure-gyeongcheonsa-replica'?2:1+index%3,paidCost:{...def.cost}});
}
nation.villageThemeId='goguryeo';
const valid=E.validateNation(nation,DATA);if(!valid.ok)throw new Error(valid.errors.join('; '));
db.prepare('UPDATE players SET nation_json=?,version=version+1 WHERE id=?').run(JSON.stringify(nation),owner.playerId);
db.prepare('INSERT INTO __local_preview VALUES (?,?)').run('growthShowcaseV9',JSON.stringify({synthetic:true,createdAt:foundAt}));
db.close();console.log('Prepared synthetic v9 town: 21 virtual players, first town only, no production data');
