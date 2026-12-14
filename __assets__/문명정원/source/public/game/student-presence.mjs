const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const PRESENCE_POLL_MS=30000;
export const PRESENCE_WINDOW_MS=90000;

function validatePresence(value){
  if(!value||!Number.isFinite(value.serverNow)||!Number.isFinite(value.onlineWindowMs)||value.onlineWindowMs<=0||!Array.isArray(value.students))throw new Error('접속 상태를 확인하지 못했습니다.');
  const students=new Map();
  for(const row of value.students){
    if(typeof row?.playerId!=='string'||students.has(row.playerId)||typeof row.online!=='boolean'||(row.lastSeenAt!==null&&(!Number.isFinite(row.lastSeenAt)||row.lastSeenAt<0)))throw new Error('접속 상태를 확인하지 못했습니다.');
    students.set(row.playerId,{lastSeenAt:row.lastSeenAt,online:row.online});
  }
  return {students,serverNow:value.serverNow,onlineWindowMs:value.onlineWindowMs};
}

// A page-visible heartbeat is presence, not proof that a student is learning.
// Keep this state independent of nation/quiz refreshes and never persist tokens.
export function createPresenceMonitor({getSession,isVisible=()=>true,readPresence,sendHeartbeat,onChange=()=>{},now=()=>Date.now()}={}){
  let revision=0,pending=null,lastAttempt=-Infinity,state={status:'idle',students:new Map(),checkedAt:null,serverNow:null,onlineWindowMs:PRESENCE_WINDOW_MS};
  function reset(){revision++;pending=null;lastAttempt=-Infinity;state={status:'idle',students:new Map(),checkedAt:null,serverNow:null,onlineWindowMs:PRESENCE_WINDOW_MS};}
  function snapshot(){return {...state,students:new Map(state.students)};}
  function check({force=false}={}){
    const owner=getSession();
    if(!owner?.token||!['student','teacher'].includes(owner.role)||!isVisible())return Promise.resolve();
    const key=owner.role+':'+owner.token;
    if(pending?.key===key)return pending.promise;
    if(state.ownerKey&&state.ownerKey!==key)reset();
    if(!force&&now()-lastAttempt<PRESENCE_POLL_MS){onChange(snapshot());return Promise.resolve();}
    state.ownerKey=key;lastAttempt=now();
    const current=++revision;
    const stillCurrent=()=>{const session=getSession();return current===revision&&session?.token===owner.token&&session?.role===owner.role;};
    if(owner.role==='teacher'){state.status=state.checkedAt===null?'loading':state.status;state.busy=true;onChange(snapshot());}
    const promise=(async()=>{
      try{
        const response=owner.role==='teacher'?await readPresence(owner):await sendHeartbeat(owner);
        if(!stillCurrent())return;
        if(owner.role==='teacher'){
          const result=validatePresence(response?.presence);
          state={...state,...result,status:'ready',busy:false,checkedAt:now()};
          onChange(snapshot());
        }
      }catch{
        if(stillCurrent()&&owner.role==='teacher'){state.status='error';state.busy=false;onChange(snapshot());}
      }finally{if(current===revision)pending=null;}
    })();
    pending={key,promise};return promise;
  }
  return {check,reset,snapshot};
}

export function studentPresenceStatus(state,playerId,now=Date.now()){
  const elapsed=state?.checkedAt===null?Infinity:Math.max(0,now-(state?.checkedAt??0));
  if(state?.status!=='ready'||elapsed>state.onlineWindowMs)return {kind:'unknown',label:'확인 필요',detail:state?.status==='loading'?'접속 상태 확인 중':state?.status==='error'?'연결 오류 · 다시 확인해 주세요':'접속 상태를 새로 확인해 주세요'};
  const row=state.students.get(playerId);
  if(!row)return {kind:'unknown',label:'확인 필요',detail:'학생 목록을 다시 확인해 주세요'};
  if(row.lastSeenAt===null)return {kind:'offline',label:'접속 확인 없음',detail:'아직 접속 응답이 없습니다'};
  const age=Math.max(0,state.serverNow+elapsed-row.lastSeenAt),online=row.online&&age<=state.onlineWindowMs;
  const detail=age<60000?'마지막 응답 · 1분 이내':age<3600000?`마지막 응답 · ${Math.floor(age/60000)}분 전`:age<86400000?`마지막 응답 · ${Math.floor(age/3600000)}시간 전`:`마지막 응답 · ${Math.floor(age/86400000)}일 전`;
  return {kind:online?'online':'offline',label:online?'접속 중':'접속 확인 없음',detail};
}

export function studentPresenceHTML(state,playerId,now=Date.now()){
  const value=studentPresenceStatus(state,playerId,now);
  return `<span class="student-presence is-${value.kind}"><span class="presence-label"><i aria-hidden="true"></i>${value.label}</span><small>${esc(value.detail)}</small></span>`;
}

export function teacherPresenceHTML({state,members=[],now=Date.now()}={}){
  const statuses=members.map(member=>studentPresenceStatus(state,member.id,now));
  const online=statuses.filter(value=>value.kind==='online').length,unknown=statuses.filter(value=>value.kind==='unknown').length;
  const ready=state?.status==='ready'&&state.checkedAt!==null&&Math.max(0,now-state.checkedAt)<=state.onlineWindowMs;
  return `<section class="teacher-presence" aria-labelledby="teacher-presence-title"><div class="presence-heading"><div><span class="presence-eyebrow">선생님 전용 · 30초마다 자동 확인</span><h3 id="teacher-presence-title">학생 접속 현황</h3><div class="presence-count" role="status" aria-live="polite">${ready?`<strong>${online}명</strong> 접속 중 <span>/ 전체 ${members.length}명${unknown?` · ${unknown}명 확인 필요`:''}</span>`:`<strong>${state?.status==='loading'?'확인 중…':'확인 필요'}</strong>`}</div></div><button type="button" class="btn soft small" data-action="presence-refresh" ${state?.busy?'aria-busy="true"':''}>${state?.busy?'확인 중…':'접속 새로고침'}</button></div>${state?.status==='error'?'<p class="presence-error" data-refresh-key="error" role="status">접속 정보를 가져오지 못했습니다. 학생의 연결 상태는 확인 필요로 표시합니다.</p>':''}<p class="presence-explanation" data-refresh-key="explanation"><span class="presence-online-dot" aria-hidden="true"></span>접속 중 · 최근 90초 응답<br><small>게임 화면이 보이는 기기의 응답 기준입니다. 학습 활동 여부와는 다를 수 있으며, 창을 닫은 뒤에도 약 1~2분 동안 접속 중으로 보일 수 있습니다.</small></p></section>`;
}
