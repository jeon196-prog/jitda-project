const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','>':'&gt;','<':'&lt;','"':'&quot;',"'":'&#39;'}[c]));

// One optional interlude after a complete five-question history session.
// Never replace a history question or offer one after an unfinished session.
export const PLAYFUL_SESSION_CHANCE=.25;
export function shouldOfferPlayful({completed,track,alreadyOffered=false,hasQuestions=true,random=Math.random}={}){
  return completed===5&&['basic','exploration'].includes(track)&&!alreadyOffered&&hasQuestions&&random()<PLAYFUL_SESSION_CHANCE;
}

export function playfulQuestionHTML({question,result=null,choiceOrder=question.choices.map((_,i)=>i),chosen=null,hintShown=false,busy=false}){
  return `<div class="playful-quiz"><div class="question-labels"><span>🎈 깜짝 쉬어가기</span><span>창작 넌센스 · 역사 사실 문제와 달라요</span></div><p class="info-note">역사 5문제를 마쳤어요! 잠깐 웃어 볼까요? 이 문제는 역사 정답 수·학습일·점수·재료·제작 진행에 포함하지 않아요. 건너뛰어도 괜찮아요.</p>${hintShown?`<div class="question-hint" role="note"><strong>말놀이 힌트</strong><p>${esc(question.hint)}</p></div>`:''}<div class="quiz-question">${esc(question.prompt)}</div><div class="quiz-options">${choiceOrder.map((index,position)=>`<button class="quiz-option ${result?(index===result.answer?'correct':index===chosen&&!result.correct?'wrong':''):''}" data-action="answer" data-choice="${index}" ${result||busy?'disabled':''}><span class="choice-letter">${position+1}</span><span>${esc(question.choices[index])}</span>${result&&index===result.answer?' ✓':''}</button>`).join('')}</div>${result?`<div class="quiz-explanation"><h3>${result.correct?'말놀이 정답! 🎈':'이런 말장난이었어요!'}</h3><p>${esc(result.explanation)}</p><small>맞혀도 틀려도 역사 기록과 재료는 그대로예요.</small></div>`:''}<div class="quiz-actions"><button class="btn quiet" data-action="quiz-finish" ${busy?'disabled':''}>${result?'오늘의 발견 정리하기':'건너뛰고 발견 정리하기'}</button>${!result?'<button class="btn soft" data-action="quiz-hint">말놀이 힌트 보기</button>':''}</div></div>`;
}
