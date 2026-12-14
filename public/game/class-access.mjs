const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export const ACCESS_POLL_MS=5000;
export const PAUSED_MESSAGE='선생님이 지금은 학생 사용을 꺼 두셨어요. 다시 켜 주시면 이어서 할 수 있어요.';

export function teacherAccessHTML({enabled=true,busy=false}={}){
  return `<section class="teacher-access ${enabled?'is-open':'is-paused'}" aria-labelledby="teacher-access-title"><div><span class="access-status">${enabled?'● 학생 사용 중':'● 학생 사용 중지'}</span><h3 id="teacher-access-title">학생 사용 관리</h3><p>${enabled?'학생들이 교실에 들어와 학습하고 마을을 꾸밀 수 있습니다.':'학생 입장과 플레이가 중지되어 있습니다. 다시 켜면 저장된 기록으로 이어 갑니다.'}</p><small>사용을 끄면 접속 중인 학생도 쉬는 시간 화면으로 바뀝니다. 선생님은 계속 교실을 관리할 수 있습니다.</small></div><button type="button" class="btn ${enabled?'access-stop':'primary'}" data-action="set-play-enabled" data-enabled="${!enabled}" aria-label="${enabled?'학생 사용 끄기':'학생 사용 켜기'}" ${busy?'disabled aria-busy="true"':''}>${busy?'저장 중…':enabled?'학생 사용 끄기':'학생 사용 켜기'}</button></section>`;
}

export function studentAccessHTML({status='paused',roomName='',busy=false,error=''}={}){
  const paused=status==='paused';
  return `<main class="student-access-screen"><section class="student-access-card" aria-labelledby="access-heading"><div class="access-illustration" aria-hidden="true">🌙<span>🌱</span></div><div class="eyebrow">문명정원${roomName?' · '+esc(roomName):''}</div><span class="access-status">${paused?'학생 사용 중지':'연결 확인 필요'}</span><h1 id="access-heading" tabindex="-1">${paused?'지금은 정원이 쉬는 시간이에요':'교실 연결을 확인하고 있어요'}</h1><p role="status" aria-live="polite">${paused?PAUSED_MESSAGE:esc(error||'인터넷 연결을 확인해 주세요. 교실의 사용 여부를 확인하면 다시 이어 갈 수 있어요.')}</p><div class="access-saved-note"><strong>내 나라와 학습 기록은 그대로 있어요.</strong><br>다시 켜지면 저장된 나라로 돌아가요.</div><div class="btn-row"><button class="btn primary" data-action="check-class-access" ${busy?'disabled aria-busy="true"':''}>${busy?'확인 중…':'사용 가능 여부 다시 확인'}</button><button class="btn quiet" data-action="logout">이 기기에서 나가기</button></div><button class="btn quiet" data-action="teacher-login">선생님 입장</button></section></main>`;
}

// One in-flight check per session. A reply belonging to an old account or a
// superseded check can never unlock the next account's screen.
export function createAccessMonitor({getOwner,readAccess,onResult,onError}={}){
  let revision=0,pending=null;
  function reset(){revision++;pending=null;}
  function check(){
    const owner=getOwner();
    if(!owner)return Promise.resolve();
    if(pending?.owner===owner)return pending.promise;
    const current=++revision;
    const stillCurrent=()=>current===revision&&getOwner()===owner;
    const promise=(async()=>{
      try{
        const result=await readAccess(owner);
        if(typeof result?.playEnabled!=='boolean')throw new Error('교실의 사용 여부를 확인하지 못했어요. 다시 확인해 주세요.');
        if(stillCurrent())await onResult(result,owner,stillCurrent);
      }catch(error){if(stillCurrent())await onError(error,owner);}
      finally{if(current===revision)pending=null;}
    })();
    pending={owner,promise};
    return promise;
  }
  return {check,reset};
}
