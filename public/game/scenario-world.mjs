import {SCENARIO_REWARDS} from './scenario-data.mjs';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function earnedScenarioRewards(nation){
  const ids=Array.isArray(nation?.publicScenarioRewardIds)?nation.publicScenarioRewardIds:nation?.scenarioRewards||[];
  return [...new Set(ids)].filter(id=>Object.hasOwn(SCENARIO_REWARDS,id)).map(id=>SCENARIO_REWARDS[id]);
}

function emblem(pattern){
  if(pattern==='three-petals')return '<g transform="translate(-24.5 -18) scale(.5)"><path d="M49 40q-19-3-15-15 11-4 15 15Zm0 0q-3-19 10-20 9 8-10 20Zm0 0q17-9 22 3-5 12-22-3Z"/></g>';
  if(pattern==='celadon-cloud')return '<path d="M-9 5H9Q14 4 12 0Q10-4 6-1Q7-9 0-9Q-7-9-7-2Q-13-5-13 1Q-13 5-9 5Z" fill="none" stroke="currentColor" stroke-width="1.6"/>';
  return '<path d="M-10 1q5-6 10 0t10 0M-10 6q5-6 10 0t10 0" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M0-11 3-7 0-3-3-7Z"/>';
}

/** Cosmetic rewards live beside the existing exhibition, outside buildable
 * tiles. They never add resources, score, territory, or historical artefacts. */
export function worldScenarioFlags(layout,nation){
  const rewards=earnedScenarioRewards(nation);if(!rewards.length)return '';
  return `<g class="scenario-world-flags" transform="translate(${layout.originX-214} ${layout.height-48})" role="button" tabindex="0" data-action="scenario-rewards" aria-label="원정 기념 깃발 ${rewards.length}개 · ${esc(rewards.map(r=>r.title).join(', '))}">
    <title>${esc(rewards.map(r=>r.flagName).join(' · '))}</title>
    <rect class="scenario-flag-hit" x="-15" y="-117" width="80" height="136" rx="12" fill="#fff4ca" fill-opacity="0"/>
    <g pointer-events="none">
      <ellipse cy="10" rx="20" ry="7" fill="#285446" opacity=".2"/>
      <path d="M-11 4 0-1 11 4V9L0 14-11 9Z" fill="#cfbd8f" stroke="#8b7951"/>
      <path d="M0 6V-110" stroke="#785d3c" stroke-width="4" stroke-linecap="round"/>
      <circle cy="-111" r="4.5" fill="#e7ca7d" stroke="#a4884d"/>
      ${rewards.map((reward,index)=>`<g transform="translate(2 ${-103+index*31})">
        <path d="M0 0Q23-7 53 0L45 11 53 22Q28 16 0 22Z" fill="${reward.color}" stroke="${reward.accent}" stroke-width="1.4"/>
        <g transform="translate(25 10)" style="color:${reward.accent}" fill="currentColor">${emblem(reward.pattern)}</g>
      </g>`).join('')}
    </g>
  </g>`;
}

export function scenarioRewardsHTML(nation,{readOnly=false}={}){
  const rewards=earnedScenarioRewards(nation);
  return `<div class="scenario-rewards-gallery"><p>${readOnly?'친구가':'내가'} 역사 원정을 마치고 얻은 칭호와 기념 깃발이에요. 깃발은 마을 전시마당 옆에 자동으로 세워져요.</p>${rewards.length?rewards.map(reward=>`<article class="scenario-earned-reward" style="--reward-color:${reward.color};--reward-accent:${reward.accent}"><svg viewBox="-16 -16 32 32" aria-hidden="true"><g fill="currentColor">${emblem(reward.pattern)}</g></svg><div><strong>${esc(reward.title)}</strong><span>${esc(reward.flagName)}</span></div></article>`).join(''):'<p>추가 시나리오의 목표를 완수하면 첫 기념 깃발을 얻어요.</p>'}<p class="info-note">기념 깃발과 칭호는 게임의 꾸미기 보상이에요.</p><div class="btn-row">${!readOnly?'<button class="btn primary" data-action="nav" data-view="scenarios">시나리오 원정 보기</button>':''}<button class="btn" data-action="close">마을로 돌아가기</button></div></div>`;
}
