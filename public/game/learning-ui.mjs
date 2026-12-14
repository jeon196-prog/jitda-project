const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const learningTrack=question=>['exploration','playful'].includes(question?.learningTrack)?question.learningTrack:'basic';
export function learningMenuHTML({data,nation,era,isDemo=false}){
  const questions=data.questions.filter(q=>q.era===era),mastered=new Set(nation.mastered||[]);
  const counts=track=>{const list=questions.filter(q=>learningTrack(q)===track);return {total:list.length,done:list.filter(q=>mastered.has(q.id)).length};};
  const basic=counts('basic'),extra=counts('exploration');
  const advanced=questions.filter(q=>learningTrack(q)==='basic'&&q.difficulty==='advanced').length;
  const card=(track,label,detail,reward,count)=>`<button class="learning-path ${track}" data-action="quiz-start" data-era="${era}" data-track="${track}"><span class="learning-path-icon" aria-hidden="true">${track==='basic'?'📖':'🔎'}</span><span><small>${track==='basic'?'나라를 키우는 배움':'선택해서 더 알아보기'}</small><strong>${label}</strong><span class="learning-path-detail">${detail}</span><b>${count.done} / ${count.total}개 발견</b><em>${reward}</em></span><span aria-hidden="true">›</span></button>`;
  const historyTotal=data.questions.filter(q=>learningTrack(q)!=='playful').length,playfulTotal=data.questions.length-historyTotal;
  return `<div class="learning-intro"><span class="badge gold">역사 ${historyTotal}문제${playfulTotal?` · 쉬어가기 ${playfulTotal}문제`:''}</span><h3>오늘은 무엇을 알아볼까요?</h3><p>쉬운 문제부터 천천히 풀어요. 힌트를 봐도 보상은 같고, 틀려도 재산을 잃지 않아요.</p></div><div class="learning-paths">${card('basic','기본 역사 학습','인물·기본 지식과 생활의 변화 · 5문제씩','첫 정답: 재료 · 경험치 · 두루마리 · 탐사 도장',basic)}${!isDemo&&extra.total?card('exploration','생활 속 역사 탐구','쓰임을 살피고 새로운 상황의 이유를 생각해요','첫 정답 경험치6 · 다음 날 복습2 · 재료/뽑기권 없음',extra):''}</div>${advanced&&!isDemo?`<button class="btn soft" data-action="quiz-start" data-era="${era}" data-track="basic" data-difficulty="advanced">기본 내용을 익혔다면 · 선택 심화 ${advanced}문제</button>`:''}${!isDemo&&extra.total?'<p class="learning-fair-note">추가 탐구와 심화는 선택 활동이에요. 제작 진행과 재료 보상은 기본 학습에서 이어가요. 어느 쪽이든 발견한 문제는 학습 기록에 남아요.</p>':''}${playfulTotal?'<p class="learning-fair-note">역사 5문제를 마치면 가끔 창작 넌센스를 만나요. 쉬어가기는 학습 기록·보상에 포함하지 않아요.</p>':''}`;
}
export function questionContextHTML(question,era){
  const explore=learningTrack(question)==='exploration';
  return `<div class="question-labels"><span>${explore?'🔎 추가 탐구':'📖 기본 학습'}</span><span>${question.difficulty==='advanced'?'더 알아보기 · 선택 심화':question.questionType==='recall'?'인물과 기본 지식':'생활과 쓰임'}</span></div><p>${esc(era.mission)}</p>${explore?'<small>경험치 중심 탐구 · 첫 정답6 / 다음 날 복습2 · 재료와 뽑기권은 지급하지 않아요.</small>':''}`;
}
export function questionHintHTML(question,era){
  return `<div class="question-hint" role="note"><strong>생각을 도와주는 힌트</strong><p>${esc(question.hint||'보기의 쓰임과 생활의 변화를 떠올려 보세요.')}</p><small>힌트를 봐도 보상은 같아요.</small></div><details class="learning-story"><summary>이 시대 이야기에서 단서 찾기</summary><p>${esc(era.story||era.description)}</p></details>`;
}
