import {getLegacyScenarioRecovery} from './legacy-scenario-research.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function legacyScenarioResearchHTML({data,nation}){
  if(!nation)return '';
  return getLegacyScenarioRecovery(nation,data).map(entry=>`<article class="legacy-research-card"><span class="eyebrow">이미 열어 둔 원정을 끝까지 이어가요</span><h3>${esc(entry.scenarioName)} · 유물 조사</h3><p>이전에 시작한 원정의 목표를 마칠 수 있도록 필요한 유물을 조사해요. ${esc(data.eras.find(e=>e.id===entry.era)?.name)}의 서로 다른 문제 3개를 학습하고 탐사 도장 3개를 사용하면, 원정에 부족한 유물 한 점을 확정 발견해요.</p><div class="production-progress-label"><span>조사를 위한 학습</span><strong>${entry.progress} / ${entry.required}</strong></div><div class="growth-meter"><span style="width:${entry.progress/entry.required*100}%"></span></div><small>원정 목표까지 필요한 유물 ${entry.remaining}점 · 기존 목표와 보상은 그대로예요.</small><div class="btn-row"><button type="button" class="btn soft" data-action="scenario-research-learn" data-era="${entry.era}">해당 시대 조사 학습하기</button><button type="button" class="btn primary" data-action="scenario-research-claim" data-scenario-id="${esc(entry.scenarioId)}" ${entry.canClaim?'':'disabled'}>${entry.canClaim?'도장 3개로 유물 조사 마치기':esc(entry.reason||'학습 기록을 더 모아요')}</button></div></article>`).join('');
}
