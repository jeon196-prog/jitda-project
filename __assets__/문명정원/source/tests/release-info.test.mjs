import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {RELEASE_INFO,releaseLabel,showReleaseInfo} from '../public/game/release-info.mjs';

test('release uses the approved v11 version and has one display value',()=>{
  assert.equal(RELEASE_INFO.version,'v11');
  assert.equal(releaseLabel(),'v11 · 정식');
  assert.match(RELEASE_INFO.description,/문명정원 v11/);
  assert.ok(Object.isFrozen(RELEASE_INFO));
});

test('version label survives app content replacement through its separate page mount',()=>{
  const html=fs.readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
  assert.match(html,/<script type="module" src="release-info\.mjs"><\/script>/);
  assert.match(html,/<link rel="stylesheet" href="release-info\.css">/);
  assert.match(html,/<\/div><aside id="release-info"/);
  const attributes={};
  const badge={hidden:true,textContent:'',setAttribute:(name,value)=>{attributes[name]=value;}};
  const app={innerHTML:'loading'};
  const page={getElementById:id=>id==='release-info'?badge:id==='app'?app:null};
  assert.equal(showReleaseInfo(page),true);
  assert.equal(badge.textContent,releaseLabel());
  assert.equal(badge.hidden,false);
  assert.equal(attributes['aria-label'],`문명정원 버전 ${releaseLabel()}`);
  app.innerHTML='classroom game';
  assert.equal(badge.textContent,releaseLabel());
  assert.equal(showReleaseInfo({getElementById:()=>null}),false);
});
