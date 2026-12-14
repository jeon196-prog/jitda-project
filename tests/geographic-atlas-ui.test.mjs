import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import DATA from '../public/game/game-data.mjs';
import {createNation} from '../public/game/civ-engine.mjs';
import {atlasHTML,atlasMembers} from '../public/game/world-atlas.mjs';

const summary=index=>({
  id:`geographic-student-${index}`,atlasSlot:index,nickname:`학생 ${index+1}`,nationName:`나라 ${index+1}`,
  era:index%8,landSize:[9,11,13,15][index%4],buildingCount:2,treasureCount:3,exhibitCount:index%4,
  landmarks:[{kind:'hut',level:1},{kind:'farm',level:2}]
});
const countryCount=html=>(html.match(/class="geo-country(?:\s|")/g)||[]).length;
const legacyCount=html=>(html.match(/class="atlas-nation(?:\s|")/g)||[]).length;

// The browser boundary is mocked; the actual renderer, geometry and game data
// are used. These checks do not create sessions, start a server or write saves.
test('geographic atlas renderer preserves its integration contract',async t=>{
  const previousWindow=globalThis.window,previousFetch=globalThis.fetch;
  let fetches=0,pendingGeometry;
  const board={room:{id:'geographic-ui-test',name:'가상 역사 교실'},atlas:{version:'korea-atlas-1',status:'ready',capacity:21},members:Array.from({length:21},(_,index)=>summary(index))};
  const render=overrides=>atlasHTML({data:DATA,mode:'teacher',board,...overrides});
  try{
    globalThis.window={};
    globalThis.fetch=async url=>{
      fetches++;
      assert.equal(new URL(url).pathname.endsWith('/game/atlas/data/atlas.json'),true);
      pendingGeometry=readFile(new URL('../public/game/atlas/data/atlas.json',import.meta.url),'utf8').then(JSON.parse);
      return {ok:true,json:()=>pendingGeometry};
    };
    const initial=render();
    assert.equal(legacyCount(initial),21,'the existing atlas remains usable during geometry loading');
    await pendingGeometry;
    await new Promise(resolve=>setImmediate(resolve));
    const html=render();

    await t.test('ready boards render all 21 saved slots with true areas and owned scenery',()=>{
      assert.equal(html.includes('geographic-atlas-screen'),true);
      assert.equal(countryCount(html),21);
      assert.equal((html.match(/class="geo-legend-item/g)||[]).length,21);
      for(const member of board.members){
        assert.equal(html.includes(`${member.landSize**2}칸`),true);
        assert.equal(html.includes(`data-id="${member.id}"`),true);
      }
      assert.equal(html.includes('data-kind="farm" data-level="2"'),true);
      assert.equal(html.includes('geo-exhibition'),true);
      assert.equal(/NaN|undefined|Infinity/.test(html),false);
    });

    await t.test('geometry is fetched once across repeated renders and member ordering changes',()=>{
      render();render({board:{...board,members:[...board.members].reverse()}});
      assert.equal(fetches,1);
    });

    await t.test('earned city development creates four distinct skylines without changing the owned landmarks or territory',()=>{
      const singleBoard={...board,members:[{...summary(0),era:5,landSize:15}]};
      const before=JSON.stringify(singleBoard);
      const stages=Array.from({length:4},(_,developmentVisualLevel)=>render({board:{...singleBoard,members:singleBoard.members.map(member=>({...member,developmentVisualLevel}))}}));
      const paths=html=>[...html.matchAll(/<path class="geo-territory" d="([^"]+)"/g)].map(match=>match[1]);
      const landmarks=html=>[...html.matchAll(/<g class="atlas-landmark"[^>]+>/g)].map(match=>match[0]);
      assert.equal(new Set(stages).size,4);
      for(const html of stages){
        assert.deepEqual(paths(html),paths(stages[0]),'a skyline must not expand or move the saved territory');
        assert.deepEqual(landmarks(html),landmarks(stages[0]),'only real owned landmark kinds, levels and coordinates are used');
        assert.equal(countryCount(html),1);
        assert.equal(html.includes('data-action="atlas-visit" data-id="geographic-student-0"'),true);
        assert.equal(/NaN|undefined|Infinity/.test(html),false);
      }
      assert.equal(stages[0].includes('class="geo-city-development"'),false);
      assert.equal(stages[1].includes('geo-city-gardens'),true);
      assert.equal(stages[1].includes('geo-city-wall-back'),false);
      assert.equal(stages[2].includes('geo-city-wall-back'),true);
      assert.equal(stages[2].includes('geo-city-grand-gate'),false);
      assert.equal(stages[3].includes('geo-city-grand-gate'),true);
      assert.equal(stages[3].includes('geo-city-lights'),true);
      assert.equal(JSON.stringify(singleBoard),before);
    });

    await t.test('all 21 nations retain their slots and selection across development and era styling',()=>{
      const developed={...board,members:board.members.map((member,index)=>({...member,developmentVisualLevel:index===0?1:index%4}))};
      const before=JSON.stringify(developed);
      const html=render({board:developed});
      const baseline=render();
      assert.equal(countryCount(html),21);
      assert.deepEqual([...html.matchAll(/<path class="geo-territory" d="([^"]+)"/g)].map(m=>m[1]),[...baseline.matchAll(/<path class="geo-territory" d="([^"]+)"/g)].map(m=>m[1]));
      const cityAnchors=html=>[...html.matchAll(/<g class="geo-city[^"]*" transform="translate\([^)]*\)" data-action="geo-select" data-id="[^"]+"/g)].map(match=>match[0]);
      assert.equal(cityAnchors(html).length,21);
      assert.deepEqual(cityAnchors(html),cityAnchors(baseline),'all saved city anchors, identities and selection remain unchanged');
      for(const member of developed.members){
        assert.equal(html.includes(`data-action="geo-select" data-id="${member.id}"`),true);
      }
      assert.equal(html.includes('data-era-family="ancient"'),true);
      assert.equal(html.includes('data-era-family="tiled"'),true);
      assert.equal(html.includes('data-era-family="modern"'),true);
      assert.equal(JSON.stringify(developed),before);
      for(const era of [0,1,2,3,4,5,6,7]){
        const eraHTML=render({board:{...board,members:[{...summary(0),era,developmentVisualLevel:3}]}});
        assert.equal(eraHTML.includes(`data-era-family="${era===0?'ancient':era===7?'modern':'tiled'}"`),true);
        assert.equal(/NaN|undefined|Infinity/.test(eraHTML),false);
      }
    });

    await t.test('public development summaries are clamped and live own investment overrides an older board summary',()=>{
      for(const [value,expected] of [[-8,0],[99,3],[2.7,2],[undefined,0],[Infinity,0],['"><script>',0]]){
        const members=atlasMembers({data:DATA,board:{...board,members:[{...summary(0),developmentVisualLevel:value}]},mode:'teacher'});
        assert.equal(members[0].developmentVisualLevel,expected);
      }
      const nation=createNation({nickname:'도시 성장 학생',nationName:'성장한 나라'},DATA);
      nation.development.levels={agriculture:3,technology:3,culture:3};
      nation.developmentVisualLevel=0;
      const before=JSON.stringify({nation,board});
      const members=atlasMembers({data:DATA,nation,board,mode:'class',viewerId:board.members[4].id});
      assert.equal(members[0].developmentVisualLevel,3);
      assert.equal(members[0].atlasSlot,4);
      assert.equal(JSON.stringify({nation,board}),before);
      const ownHTML=render({nation,mode:'class',viewerId:board.members[4].id});
      assert.equal(ownHTML.includes('data-development-level="3"'),true);
      assert.equal(ownHTML.includes('geo-city-grand-gate'),true);
    });

    await t.test('a live own nation replaces its summary and retains the saved world slot',()=>{
      const nation=createNation({nickname:'내 학생',nationName:'지금의 나라'},DATA);
      nation.landLevel=3;
      const before=JSON.stringify({nation,board});
      const members=atlasMembers({data:DATA,nation,board,mode:'class',viewerId:board.members[4].id});
      assert.equal(members.length,21);
      assert.equal(members[0].own,true);
      assert.equal(members[0].atlasSlot,4);
      assert.equal(members[0].landArea,225);
      assert.equal(members[0].nationName,'지금의 나라');
      const ownHTML=render({nation,mode:'class',viewerId:board.members[4].id});
      assert.equal(countryCount(ownHTML),21);
      assert.equal(ownHTML.includes('data-action="geo-own"'),true);
      assert.equal(JSON.stringify({nation,board}),before);
    });

    await t.test('legacy and oversized classrooms keep every member on the existing atlas',()=>{
      const legacy=render({board:{...board,atlas:{version:'korea-atlas-1',status:'legacy',capacity:21}}});
      assert.equal(legacy.includes('geographic-atlas-screen'),false);
      assert.equal(legacyCount(legacy),21);
      const oversized=render({board:{...board,members:[...board.members,{...summary(21),atlasSlot:null}]}});
      assert.equal(oversized.includes('geographic-atlas-screen'),false);
      assert.equal(legacyCount(oversized),22);
      assert.equal(fetches,1);
    });

    await t.test('empty, single-member and incomplete-slot boards fail safely without inventing nations',()=>{
      const empty=render({board:{...board,members:[]}});
      assert.equal(empty.includes('geographic-atlas-screen'),true);
      assert.equal(countryCount(empty),0);
      assert.equal(empty.includes('첫 나라를 기다려요'),true);
      const single=render({board:{...board,members:[summary(0)]}});
      assert.equal(countryCount(single),1);
      const incomplete=render({board:{...board,members:[{...summary(0),atlasSlot:null}]}});
      assert.equal(incomplete.includes('geographic-atlas-screen'),false);
      assert.equal(legacyCount(incomplete),1);
    });

    await t.test('country names, IDs, classroom names and error text are escaped',()=>{
      const attack='"><img src=x><script>x</script>&\'';
      const attacked=render({board:{...board,room:{...board.room,name:attack},members:[{...summary(0),id:attack,nickname:attack,nationName:attack}]},error:attack});
      assert.equal(countryCount(attacked),1);
      assert.equal(/<img|<script|data-id="">/.test(attacked),false);
      assert.equal(attacked.includes('&lt;img src=x&gt;'),true);
      assert.equal(attacked.includes('&quot;'),true);
      assert.equal(attacked.includes('&amp;'),true);
      assert.equal(attacked.includes('&#39;'),true);
    });

    await t.test('student-facing controls offer viewing and visits without debug changes or invented trades',()=>{
      assert.equal(/allMax|allStart|reshuffle|tradeRoutes|eraSelect|data-area=/.test(html),false);
      for(const action of ['geo-select','geo-zoom','geo-fit','atlas-visit'])assert.equal(html.includes(`data-action="${action}"`),true);
      assert.equal(html.includes('./atlas/data/NOTICE.md'),true);
    });
  }finally{
    if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;
    globalThis.fetch=previousFetch;
  }
});
