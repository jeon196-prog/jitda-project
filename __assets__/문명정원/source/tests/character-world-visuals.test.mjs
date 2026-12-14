import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import DATA from '../public/game/game-data.mjs';
import {createNation} from '../public/game/civ-engine.mjs';
import {avatarSVG,avatarGlyph,npcAvatarOptions,crowdHTML} from '../public/game/avatar-art.mjs';
import {CHARACTER_VISUALS,characterVisual,characterRarityVisual,characterSymbol} from '../public/game/character-visuals.mjs';
import {historicalPortraitInfo} from '../public/game/historical-portraits.mjs';
import {worldLayout} from '../public/game/world-layout.mjs';
import {worldUnderlay,worldForeground,terrainTile} from '../public/game/world-art.mjs';

test('every existing character has a stable, distinct original costume direction',()=>{
  assert.equal(DATA.characters.length,48);
  assert.equal(Object.keys(CHARACTER_VISUALS).length,48);
  const drawings=new Set();
  for(const character of DATA.characters){
    const visual=characterVisual(character);
    assert.ok(visual,character.id);
    assert.match(visual.cloth,/^#[0-9a-f]{6}$/i);
    assert.match(visual.trim,/^#[0-9a-f]{6}$/i);
    const drawing=avatarSVG(npcAvatarOptions(character));
    const portrait=historicalPortraitInfo(character);
    if(portrait){
      assert.ok(drawing.includes(portrait.asset));
      assert.ok(drawing.includes(portrait.referenceLabel));
    }else{
      assert.match(drawing,/시대에서 영감을 받은 게임 복장/);
      assert.ok(drawing.includes('data-symbol="'+visual.symbol+'"'));
      assert.ok(drawing.includes(visual.cloth));
    }
    assert.doesNotMatch(drawing,/NaN|undefined|<script/);
    assert.equal(drawing,avatarSVG(npcAvatarOptions(character)));
    drawings.add(drawing);
  }
  assert.equal(drawings.size,48);
  assert.equal(characterVisual({id:'constructor'}),null);
  assert.equal(characterRarityVisual({rarity:'constructor'}).rarity,'common');
  assert.doesNotMatch(characterSymbol('<script>'),/<script/);
});

test('legendary, epic, and rare citizens differ in size and decoration without turning players into NPCs',()=>{
  const nation=createNation({nickname:'내 탐험가',nationName:'나의 나라'},DATA);
  nation.characters=DATA.characters.slice(0,4).map(c=>({id:c.id,level:1}));
  nation.villageCharacterIds=nation.characters.map(character=>character.id);
  const before=structuredClone(nation),html=crowdHTML(nation,DATA);
  assert.match(html,/v9-crowd-legendary/);
  assert.match(html,/v9-npc-halo/);
  assert.match(html,/전설 · 단군왕검/);
  assert.match(html,/scale\(0\.76\)/);
  assert.match(html,/scale\(0\.64\)/);
  assert.match(html,/scale\(0\.59\)/);
  assert.match(html,/scale\(0\.55\)/);
  assert.match(html,/crowd-player/);
  const player=avatarGlyph({era:5,currentEra:5,isPlayer:true});
  assert.match(player,/avatar-player-ring/);
  assert.doesNotMatch(player,/v9-npc-halo|v9-npc-role-emblem|v9-npc-distinction/);
  assert.deepEqual(nation,before);
});

test('village only renders owned people, retains walks, visits, and an entirely occupied island',()=>{
  const nation=createNation({nickname:'친구 <이름>',nationName:'친구 나라'},DATA);
  nation.characters=[{id:'sejong',level:3},{id:'not-real',level:1}];
  nation.villageCharacterIds=['sejong'];
  const html=crowdHTML(nation,DATA,{interactive:false,paused:true});
  assert.equal((html.match(/class="crowd-home"/g)||[]).length,2);
  assert.match(html,/전설 · 세종/);
  for(const person of DATA.characters.filter(c=>c.id!=='sejong'))assert.ok(!html.includes(person.name),person.id);
  assert.doesNotMatch(html,/data-action=|tabindex=|친구 <이름>/);
  assert.match(html,/친구 &lt;이름&gt;/);
  assert.match(html,/offset-path:path\('M/);
  assert.match(html,/crowd-paused/);
  const size=worldLayout(nation).size;
  nation.buildings=[];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)nation.buildings.push({x,y});
  assert.doesNotMatch(crowdHTML(nation,DATA),/NaN|undefined/);
});

test('equipped treasure remains visible while character decorations stay separate',()=>{
  const item=DATA.treasures.find(t=>t.id==='treasure-bipa');
  const glyph=avatarGlyph({isPlayer:true,era:0,equipment:{hand:item}});
  assert.match(glyph,/avatar-hand-item/);
  assert.match(glyph,/bronze-dagger/);
  assert.doesNotMatch(glyph,/v9-npc-halo/);
});

test('all eras and development stages change only deterministic shore scenery',()=>{
  const nation=createNation({nickname:'개발자',nationName:'시험 나라'},DATA),before=structuredClone(nation);
  const layout=worldLayout(nation),position=layout.iso(3,5),tile=terrainTile(3,5,{occupied:true,buildingKind:'hut'});
  const stages=new Set(),eras=new Set();
  for(let era=0;era<8;era++)for(let development=0;development<=3;development++){
    const options={era,development},html=worldUnderlay(layout,options)+worldForeground(layout,options);
    assert.doesNotMatch(html,/NaN|undefined|data-action=|tabindex=|<animate|<filter/);
    assert.equal(html,worldUnderlay(layout,options)+worldForeground(layout,options));
    assert.match(html,new RegExp('data-development="'+development+'"'));
    if(development===0)assert.doesNotMatch(html,/v9-world-development/);
    else assert.match(html,/v9-shore-settlement/);
    if(development>=2)assert.match(html,/v9-shore-trade-vessel/);
    if(era===5)stages.add(html);
    if(development===3)eras.add(html);
    assert.equal(terrainTile(3,5,{occupied:true,buildingKind:'hut'}),tile);
    assert.deepEqual(layout.iso(3,5),position);
  }
  assert.equal(stages.size,4);
  assert.equal(eras.size,8);
  assert.deepEqual(nation,before);
});

test('invalid stage inputs remain finite and quiet; static accessibility preferences are preserved',()=>{
  const layout=worldLayout({landLevel:0});
  const html=worldUnderlay(layout,{era:'<script>',development:Infinity})+worldForeground(layout,{era:99,development:-1});
  assert.doesNotMatch(html,/NaN|Infinity|<script/);
  const css=readFileSync(new URL('../public/game/avatar.css',import.meta.url),'utf8');
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css,/v9-crowd-legendary \.v9-legend-name \{ opacity:1; \}/);
  assert.match(css,/animation:none!important/);
  assert.match(css,/\.village-motion\.paused/);
});
