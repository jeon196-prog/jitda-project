import {withRequestTimeout,createRequestId} from './browser-compat.mjs';
import {installDialogCompatibility} from './dialog-compat.mjs';
import DATA from './game-data.mjs';
import {shouldOfferPlayful,playfulQuestionHTML} from './playful-quiz.mjs';
import {photoFaceEditorHTML,mountPhotoFaceEditor} from './photo-face-editor.mjs';
import {rebirthScreenHTML,rebirthPrepareHTML,rebirthConfirmHTML,historyListHTML,historyDetailHTML,drawOddsHTML,REBIRTH_TRADITIONS} from './rebirth-ui.mjs';
import {rebirthWorldArt} from './rebirth-art.mjs';
import {rebirthChallengesHTML} from './rebirth-challenges-ui.mjs';
import {PRESENCE_POLL_MS,createPresenceMonitor,studentPresenceHTML,teacherPresenceHTML} from './student-presence.mjs';
import {patchHTML,restoreScroll,captureActionFocus,restoreActionFocus} from './refresh-dom.mjs';
import {ACCESS_POLL_MS,PAUSED_MESSAGE,teacherAccessHTML,studentAccessHTML,createAccessMonitor} from './class-access.mjs';
import {cosmeticShopHTML,cosmeticPurchaseHTML} from './cosmetic-shop-ui.mjs';
import {getCosmeticItem} from './cosmetic-shop.mjs';
import {learningMenuHTML,learningTrack,questionContextHTML,questionHintHTML} from './learning-ui.mjs';
import {legacyScenarioResearchHTML} from './legacy-research-ui.mjs';
import {getVillageIdentity,getVillageThemes} from './village-identity.mjs';
import {villageResidentsHTML,hiddenDiscoveryHTML} from './village-ui.mjs';
import {charactersScreenHTML,characterCardHTML,characterAbilityHTML} from './discovery-ui.mjs';
import {getDevelopmentStatus,getProductionStatus} from './development-engine.mjs';
import {developmentScreenHTML,developmentInvestmentHTML,productionStartHTML,productionOrderHTML} from './development-ui.mjs';
import DEMO_DATA from './demo-data.mjs';
import * as E from './civ-engine.mjs';
import {buildingArt,buildingSVG} from './building-art.mjs';
import {buildingPriceHTML,buildingDiscountHTML,buildingStaffHTML,buildingSkillHTML} from './building-ui.mjs';
import * as Sound from './audio.mjs';
import {exhibitionHTML,treasureScreenHTML,treasureDetailHTML,exhibitSlotPickerHTML} from './collection-ui.mjs';
import {avatarScreenHTML,avatarOptions} from './avatar-ui.mjs';
import {avatarSVG,crowdHTML,npcAvatarOptions} from './avatar-art.mjs';
import {historicalIllustrationNote} from './historical-portraits.mjs';
import {gameIcon} from './game-icons.mjs';
import {worldDefs,worldUnderlay,worldForeground,terrainTile} from './world-art.mjs';
import {gameTitleHTML,gameTopHTML,gameDockHTML,gameWorldHUD,gameWindowHTML,gameQuickMenuHTML,gameResourcesHTML} from './game-chrome.mjs';
import {worldLayout} from './world-layout.mjs';
import {worldExhibition,exhibitionFocus} from './exhibit-world.mjs';
import {atlasHTML} from './world-atlas.mjs';
import {handleGeographicAtlasAction,installGeographicAtlasInteractions,layoutGeographicAtlas} from './geographic-atlas.mjs';
import {worldScenarioFlags,scenarioRewardsHTML} from './scenario-world.mjs';
import {scenarioHTML} from './scenario-ui.mjs';
import {treasureBonusSummaryHTML} from './treasure-effects-ui.mjs';
import {notebookHTML,dailyDeskHTML,marketHTML,giftFormHTML,tradeFormHTML,tradeDetailHTML,resourceOptions,rewardHTML} from './longplay-ui.mjs';

const $=s=>document.querySelector(s), app=$('#app'), dialog=$('#modal'), modalBody=$('#modal-body');
installDialogCompatibility(dialog);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(Number(n)||0).toLocaleString('ko-KR');
function shuffledChoiceIndices(choices){const indices=choices.map((_,i)=>i);for(let i=indices.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[indices[i],indices[j]]=[indices[j],indices[i]];}return indices;}
const storage={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}},remove(k){try{localStorage.removeItem(k)}catch{}}};
const ICONS={home:'M3 11 12 3l9 8M5 10v11h14V10M9 21v-7h6v7',book:'M12 5C8 2 4 3 2 4v15c4-2 7-1 10 1m0-15c4-3 8-2 10-1v15c-4-2-7-1-10 1V5',build:'m3 20 7-7m2-9 8 8m-4-9 5 5-3 3-5-5Zm-5 8 3 3-8 8-3-3Z',people:'M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-3a4 4 0 0 0-3-3.9M17 2.1a4 4 0 0 1 0 7.8',star:'m12 2 3 6.3 7 .9-5 4.9 1.2 6.9-6.2-3.3L5.8 21 7 14.1 2 9.2l7-.9Z',leaf:'M20 3C10 1 2 8 5 15s14 7 15-12ZM4 21 15 9',arrow:'M5 12h14m-5-5 5 5-5 5',help:'M9.1 8a3 3 0 0 1 5.8 1c0 2-3 2-3 4m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',save:'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2ZM7 3v6h10V3M7 21v-8h10v8',refresh:'M20 7v5h-5M4 17v-5h5M5.3 8a7 7 0 0 1 11.5-3L20 9M4 15l3.2 4A7 7 0 0 0 18.7 16',check:'m5 12 4 4L19 6',gift:'M3 8h18v4H3ZM5 12v9h14v-9M12 8v13M12 8S5 8 5 4a2 2 0 0 1 4-1l3 5Zm0 0s7 0 7-4a2 2 0 0 0-4-1l-3 5Z',settings:'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',flag:'M4 22V3m0 1c5-4 10 4 16 0v11c-6 4-11-4-16 0',trophy:'M8 3h8v8a4 4 0 0 1-8 0V3Zm0 2H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4M12 15v5M8 21h8',clock:'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',sparkles:'m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3ZM20 2v4m-2-2h4'};
const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n]||ICONS.star}"/></svg>`;
const btn=(label,action,cls='',attrs='')=>`<button class="btn ${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const brand=()=>`<button class="brand" data-action="home"><span class="brand-icon">🌱</span><span><span class="brand-name">문명정원</span><span class="brand-sub">배움으로 자라는 나의 나라</span></span></button>`;
let mode='landing',nation=null,session=null,view='garden',filter='current',bookEra=0,bookTab='story',charFilter='owned',board=null,boardSort='growth',atlasDensity='overview',teacherReport=null,visiting=null,buildingChoice=null,movingUid=null,selectedUid=null,zoom=window.matchMedia('(max-width:700px)').matches?1.75:1,quiz=null,actionBusy=false,toastTimer=null;
let treasureEra=0,treasureFilter='era',excavationBusy=false,avatarDraft=null;
let cosmeticEra=null,cosmeticCategory='all',cosmeticOwnedOnly=false,cosmeticPreviewId=null,cosmeticPreviewIds={},cosmeticBusy=false;
let photoFaceEditor=null;
let rebirthStatus=null,rebirthLoading=false,rebirthError='',rebirthHistories=[],rebirthPagination=null,rebirthDraft=null,rebirthBusy=false,rebirthRequest=0,historyRequest=0,historyOwnerId='',historyOwner=null;
function resetRebirthViews(){rebirthRequest++;historyRequest++;rebirthStatus=null;rebirthLoading=false;rebirthError='';rebirthHistories=[];rebirthPagination=null;rebirthDraft=null;rebirthBusy=false;historyOwnerId='';historyOwner=null;}
function destroyPhotoFaceEditor(){const editor=photoFaceEditor;photoFaceEditor=null;editor?.destroy();}
let social=null,socialLoading=false,socialError='',marketTab='board',socialBusy=false,panX=0,panY=0;
let questExpanded=window.matchMedia('(min-width:900px)').matches,showGrid=false,hudHidden=false,dragState=null,suppressClickUntil=0;
let lastRenderedView=null;
let pendingEraConfirmation=null;
const hiddenNotified=new Set(),hiddenDiscoveryQueue=[];
let boardLoading=false,boardError='';
let boardRequest=0,visitRequest=0;
let studentAccess='open',accessError='',accessBusy=false,accessGeneration=0,teacherAccessBusy=false;
function resetClassViews(){destroyPhotoFaceEditor();resetRebirthViews();presenceMonitor.reset();cosmeticPreviewId=null;cosmeticPreviewIds={};accessGeneration++;accessMonitor.reset();studentAccess='open';accessError='';accessBusy=false;boardRequest++;visitRequest++;board=null;boardLoading=false;boardError='';hiddenNotified.clear();hiddenDiscoveryQueue.length=0;pendingEraConfirmation=null;}
const pendingSocialRequests=new Map();
let villageMotion=storage.get('civilization-village-motion')!=='off';
const currentData=()=>mode==='demo'?DEMO_DATA:DATA;
const eraBy=id=>DATA.eras.find(e=>e.id===Number(id))||DATA.eras[0];
const buildingBy=id=>DATA.buildings.find(b=>b.id===id);
const charBy=id=>id==='avatar'&&shownNation()?{id:'avatar',name:shownNation().nickname,title:'나의 역사 탐험가',rarity:'common',player:true,skills:(shownNation().avatarProfile||E.getAvatarProfile(shownNation(),DATA)).skills}:DATA.characters.find(c=>c.id===id);
const personKind=c=>c?.status==='fictional'?'창작 백성':c?.status==='legend'?'건국 전승':'역사 인물';
const shownNation=()=>visiting?.nation||nation;
const rMeta=r=>DATA.rarities[r]||DATA.rarities.common;
function notify(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4000)}
function openModal(title,body,kicker='문명정원'){if(mode==='class'&&studentAccess!=='open'&&!body.includes('id="teacher-login-form"'))return;destroyPhotoFaceEditor();modalBody.innerHTML=`<header class="modal-header"><div><div class="eyebrow">${esc(kicker)}</div><h2 id="modal-title">${esc(title)}</h2></div><button class="close-btn" data-action="close" aria-label="닫기">×</button></header><div class="modal-content">${body}</div>`;if(!dialog.open)dialog.showModal();}
function closeModal(){dialog.close();quiz=null;}
function cacheDemo(){if(mode==='demo'&&nation&&!storage.set('civilization-garden-demo-v1',JSON.stringify(nation)))notify('이 브라우저에서는 체험 기록을 저장할 수 없어요.');}
async function api(path,payload,options={}){
  const headers={'Accept':'application/json'},token=session?.token||storage.get('civilization-garden-token'),generation=accessGeneration;
  const publicRoute=['join','rooms','teacher-login','health'].includes(path);
  if(payload!==undefined&&!publicRoute&&mode==='class'&&path!=='presence/heartbeat')payload={...payload,cycle:Number(nation?.rebirth?.cycle)||0};
  if(token)headers.Authorization=`Bearer ${token}`;
  if(payload!==undefined)headers['Content-Type']='application/json';
  let res;
  try{res=await fetch('/api/game/'+path,{method:payload===undefined?'GET':'POST',headers,body:payload===undefined?undefined:JSON.stringify(payload),cache:'no-store',signal:options.signal});}
  catch{throw new Error('연결이 잠시 끊겼어요. 인터넷 연결을 확인하고 다시 눌러 주세요.');}
  let data;
  try{data=await res.json()}catch{throw new Error('교실에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');}
  const isOwner=()=>token===(session?.token||storage.get('civilization-garden-token'));
  if(!res.ok||data.ok===false){
    const err=new Error(data.error||data.message||'요청을 처리하지 못했어요.');err.code=data.code;err.status=res.status;
    if(err.code==='PLAY_PAUSED'&&!publicRoute&&isOwner()&&generation===accessGeneration&&!['teacher','demo'].includes(mode))blockStudentAccess('paused',token);
    if(err.code==='CYCLE_CHANGED'&&isOwner()&&generation===accessGeneration&&mode==='class')await recoverRebirthCycle(token);
    throw err;
  }
  if(!publicRoute&&(!isOwner()||generation!==accessGeneration)){
    const err=new Error(studentAccess==='paused'?PAUSED_MESSAGE:'입장 정보가 바뀌었어요. 현재 교실에서 다시 확인해 주세요.');err.code=studentAccess==='paused'?'PLAY_PAUSED':'SESSION_CHANGED';throw err;
  }
  if(!publicRoute&&path!=='access'&&mode==='class'&&studentAccess!=='open'&&!options.allowWhileBlocked){
    const err=new Error(studentAccess==='paused'?PAUSED_MESSAGE:'교실 연결을 먼저 확인해 주세요.');err.code=studentAccess==='paused'?'PLAY_PAUSED':'ACCESS_UNAVAILABLE';throw err;
  }
  return data;
}
function blockStudentAccess(status,token,error=''){
  if(['teacher','demo'].includes(mode))return;
  const changed=studentAccess!==status||mode!=='class';
  const errorChanged=accessError!==error;
  if(changed)accessGeneration++;
  studentAccess=status;accessError=error;
  session||={token,role:'student'};mode='class';visiting=null;quiz=null;buildingChoice=null;movingUid=null;selectedUid=null;
  if(changed){destroyPhotoFaceEditor();resetRebirthViews();boardRequest++;visitRequest++;boardLoading=false;hiddenDiscoveryQueue.length=0;pendingEraConfirmation=null;dialog.close();void Sound.suspend();}
  if(changed||errorChanged)render();
  if(changed){$('#access-heading')?.focus({preventScroll:true});void presenceMonitor.check({force:true});}
}
const accessMonitor=createAccessMonitor({
  getOwner:()=>mode==='class'?session?.token:null,
  readAccess:()=>withRequestTimeout(signal=>api('access',undefined,{signal})),
  onResult:async(result,owner,stillCurrent)=>{
    if(!result.playEnabled){blockStudentAccess('paused',owner);return;}
    if(studentAccess==='open'){session.settings=result.settings;return;}
    const restored=await withRequestTimeout(signal=>api('me',undefined,{allowWhileBlocked:true,signal}));
    if(!stillCurrent())return;
    setSession(restored,owner);notify('선생님이 학생 사용을 켜 주셨어요. 저장된 나라에서 이어 가요.');
  },
  onError:(error,owner)=>{if(error.code!=='SESSION_CHANGED')blockStudentAccess(error.code==='PLAY_PAUSED'?'paused':'unavailable',owner,error.message);}
});
async function checkStudentAccess({manual=false}={}){
  if(mode!=='class'||!session?.token||document.hidden)return;
  if(manual){accessBusy=true;if(studentAccess!=='open')render();}
  const owner=session.token;
  try{await accessMonitor.check();}finally{if(manual&&session?.token===owner){accessBusy=false;if(mode==='class'&&studentAccess!=='open')render();}}
}
// Update only the presence fragments: polling must not close modals, replace
// quiz content, reset focus, or trigger a full nation/leaderboard refresh.
function refreshPresenceDOM(){
  if(mode!=='teacher'||view!=='class'||visiting)return;
  const state=presenceMonitor.snapshot(),now=Date.now();
  const summary=$('[data-presence-summary]');
  patchHTML(summary,teacherPresenceHTML({state,members:board?.members||[],now}));
  for(const cell of app.querySelectorAll('[data-student-presence-id]'))patchHTML(cell,studentPresenceHTML(state,cell.dataset.studentPresenceId,now));
}
const presenceMonitor=createPresenceMonitor({
  getSession:()=>mode==='class'&&session?.token?{role:'student',token:session.token}:mode==='teacher'&&view==='class'&&!visiting&&session?.token?{role:'teacher',token:session.token}:null,
  isVisible:()=>!document.hidden,
  sendHeartbeat:()=>withRequestTimeout(signal=>api('presence/heartbeat',{},{allowWhileBlocked:true,signal})),
  readPresence:()=>withRequestTimeout(signal=>api('presence',undefined,{signal})),
  onChange:refreshPresenceDOM
});
function setSession(result,token){resetClassViews();session={...result,token:result.token||token};nation=result.nation?E.normalizeNation(result.nation,DATA):null;avatarDraft=null;treasureEra=nation?.era||0;mode=result.role==='teacher'?'teacher':'class';view=mode==='teacher'?'class':'garden';board=null;social=null;socialError='';pendingSocialRequests.clear();visiting=null;bookEra=nation?.era||0;storage.set('civilization-garden-token',session.token);render();void presenceMonitor.check({force:true});if(nation)queueHiddenDiscoveries(E.getHiddenMissionStatus(nation,DATA).filter(m=>m.canClaim&&!m.discovered));if(view==='class')loadBoard();}
async function change(type,payload={}){if(actionBusy||socialBusy||rebirthBusy)return null;actionBusy=true;const ownerMode=mode,ownerToken=session?.token,isOwner=()=>mode===ownerMode&&session?.token===ownerToken;try{let result;if(mode==='demo'){const D=currentData();switch(type){case'build':result=E.build(nation,payload,D);break;case'move':result=E.moveBuilding(nation,payload,D);break;case'remove':result=E.removeBuilding(nation,payload,D);break;case'upgrade':result=E.upgradeBuilding(nation,payload,D);break;case'assign':result=E.setActiveCharacter(nation,payload,D);break;case'summon':result=E.summon(nation,D);break;case'excavate':result=E.excavate(nation,payload,D);break;case'exhibit':result=E.exhibit(nation,payload,D);break;case'buyCosmetic':result=E.buyCosmetic(nation,payload,D);break;case'equipCosmetic':result=E.equipCosmetic(nation,payload,D);break;case'customizeAvatar':result=E.customizeAvatar(nation,payload,D);break;case'setAvatarFace':result=E.setAvatarFace(nation,payload,D);break;case'equipTreasure':result=E.equipTreasure(nation,payload,D);break;case'expandLand':result=E.expandLand(nation,payload,D);break;case'claimDailyTask':result=E.claimDailyTask(nation,payload,D);break;case'claimMilestone':result=E.claimMilestone(nation,payload,D);break;case'tradeMerchant':result=E.tradeMerchant(nation,payload,D);break;case'startScenario':result=E.startScenario(nation,payload,D);break;case'claimScenario':result=E.claimScenario(nation,payload,D);break;case'investDevelopment':result=E.investDevelopment(nation,payload,D);break;case'startProduction':result=E.startProduction(nation,payload,D);break;case'claimProduction':result=E.claimProduction(nation,payload,D);break;case'cancelProduction':result=E.cancelProduction(nation,payload,D);break;case'setVillageCharacters':result=E.setVillageCharacters(nation,payload,D);break;case'setVillageTheme':result=E.setVillageTheme(nation,payload,D);break;case'claimHiddenMission':result=E.claimHiddenMission(nation,payload,D);break;case'claimScenarioResearch':result=E.claimScenarioResearch(nation,payload,D);break;case'advance':openJoin();notify('체험은 고조선까지예요. 학급에서 8개 시대를 모두 탐험해요.');return null;case'rename':nation.nationName=payload.nationName;result={ok:true,message:'나라 이름을 바꾸었어요.'};break;}if(!result?.ok)throw new Error(result?.message||'활동을 처리하지 못했어요.');cacheDemo();}else{const response=await api('action',{type,...payload});if(!isOwner())return null;nation=response.nation;result=response.result;}if(['build','upgrade'].includes(type))Sound.playEffect('build');render();queueHiddenDiscoveries(result.hiddenMissionDiscovered);return result;}catch(error){if(!isOwner())return null;notify(error.message);if(error.code==='STATE_CHANGED')await refreshNation();return null;}finally{actionBusy=false;}}
async function refreshNation(){if(mode==='demo'){render();return;}try{const d=await api('me');nation=d.nation?E.normalizeNation(d.nation,DATA):null;session={...session,...d};render();}catch(e){notify(e.message)}}

async function recoverRebirthCycle(owner){
  if(mode!=='class'||session?.token!==owner)return;
  quiz=null;buildingChoice=null;movingUid=null;selectedUid=null;visiting=null;avatarDraft=null;social=null;pendingSocialRequests.clear();dialog.close();resetClassViews();
  try{const result=await api('me');if(session?.token!==owner||mode!=='class')return;setSession(result,owner);notify('다른 화면에서 문명을 계승했어요. 새 나라의 기록으로 이어 가요.');}catch(error){if(session?.token===owner)notify(error.message);}
}
async function loadRebirth(){
  if(mode!=='class'||!nation||rebirthLoading)return;
  const owner=session?.token,request=++rebirthRequest;if(historyOwnerId&&historyOwnerId!==session.playerId){rebirthHistories=[];rebirthPagination=null;}rebirthLoading=true;rebirthError='';render();
  try{const [state,books]=await Promise.all([api('rebirth'),api('histories?offset=0&limit=12')]);if(owner!==session?.token||request!==rebirthRequest||mode!=='class')return;rebirthStatus=state.rebirth;rebirthHistories=books.histories||[];rebirthPagination=books.pagination;historyOwnerId=books.player?.id||session.playerId;historyOwner=books.player;}
  catch(error){if(owner===session?.token&&request===rebirthRequest)rebirthError=error.message;}
  finally{if(owner===session?.token&&request===rebirthRequest){rebirthLoading=false;if(view==='rebirth'&&!visiting)render();}}
}
async function openRebirthPreparation(draft=rebirthDraft){
  if(mode!=='class'||!nation||visiting||rebirthBusy||actionBusy||socialBusy)return;
  const owner=session?.token,generation=historyRequest;await loadRebirth();if(mode!=='class'||session?.token!==owner||generation!==historyRequest)return;
  if(!rebirthStatus?.eligible){notify(rebirthStatus?.blockingMessage||'계승 조건을 먼저 채워 주세요.');return;}
  rebirthDraft=draft||{tradition:'architect',nationName:nation.nationName,keepFace:false,requestId:createRequestId(),expectedCycle:Number(nation.rebirth?.cycle)||0};
  openModal('다음 나라의 전통을 골라요',rebirthPrepareHTML({nation,status:rebirthStatus,draft:rebirthDraft}),'문명 계승 · 준비');
}
async function submitRebirth(fields){
  if(rebirthBusy||actionBusy||socialBusy||mode!=='class'||!rebirthDraft||!nation)return;
  if(fields.confirmation!=='환생')throw new Error('환생이라고 정확히 적어 주세요.');
  const owner=session?.token,draft=rebirthDraft;if(draft.expectedCycle!==(Number(nation.rebirth?.cycle)||0))throw new Error('나라의 회차가 바뀌었어요. 조건을 다시 확인해 주세요.');
  rebirthBusy=true;const submit=document.querySelector('#rebirth-confirm-form [type="submit"]');if(submit){submit.disabled=true;submit.textContent='새 나라를 열고 있어요…';}
  try{const result=await api('rebirth',{...draft,confirmation:'환생'});if(session?.token!==owner||mode!=='class'||rebirthDraft!==draft)return;
    quiz=null;buildingChoice=null;movingUid=null;selectedUid=null;visiting=null;avatarDraft=null;social=null;socialError='';board=null;pendingSocialRequests.clear();zoom=1;panX=0;panY=0;dialog.close();
    setSession({...session,...result,role:'student'},owner);view='garden';render();Sound.playEffect('rare');notify(result.result?.message||'새 문명이 시작됐어요. 금빛 성문과 함께 다시 자라요.');
  }catch(error){if(owner===session?.token&&rebirthDraft===draft){rebirthBusy=false;const target=document.querySelector('#rebirth-confirm-form #form-error');if(target)target.textContent=error.message;else notify(error.message);if(submit?.isConnected){submit.disabled=false;submit.textContent='같은 요청으로 다시 시도하기';}}}
  finally{if(owner===session?.token)rebirthBusy=false;}
}
async function openHistory(playerId='',append=false){
  if(!['class','teacher'].includes(mode))return;const owner=session?.token,request=++historyRequest,offset=append?(rebirthPagination?.offset||0)+(rebirthPagination?.limit||12):0,target=playerId||session?.playerId||'';
  try{const result=await api(`histories?playerId=${encodeURIComponent(target)}&offset=${offset}&limit=12`);if(owner!==session?.token||request!==historyRequest)return;
    rebirthHistories=append?[...rebirthHistories,...(result.histories||[])]:result.histories||[];rebirthPagination=result.pagination;historyOwnerId=result.player?.id||target;historyOwner=result.player;
    if(view==='rebirth'&&!visiting&&historyOwnerId===session?.playerId){dialog.close();render();return;}
    openModal((historyOwner?.nickname||'친구')+'의 역사관',historyListHTML({data:DATA,histories:rebirthHistories,pagination:rebirthPagination,playerId:historyOwnerId}),'함께 쌓아 가는 역사');
  }catch(error){if(owner===session?.token&&request===historyRequest)notify(error.message);}
}
async function openHistoryDetail(id){
  const owner=session?.token,request=++historyRequest;try{const result=await api('history/'+encodeURIComponent(id));if(owner!==session?.token||request!==historyRequest)return;openModal('한 권의 문명 이야기',historyDetailHTML({data:DATA,history:result.history,player:result.player})+`<div class="btn-row">${btn('역사관 목록으로','rebirth-history-list','soft',`data-player-id="${esc(result.history?.playerId||historyOwnerId)}"`)}${btn('닫기','close')}</div>`,'보관된 나라 · 감상 전용');}catch(error){if(owner===session?.token&&request===historyRequest)notify(error.message);}
}
function currentDrawOddsHTML(){if(!nation)return '';return drawOddsHTML({data:DATA,odds:E.getCharacterDrawOdds(nation,DATA),kind:'characters'})+drawOddsHTML({data:DATA,odds:E.getTreasureDrawOdds(nation,DATA,{era:nation.era}),kind:'treasures'});}

function landing(){return gameTitleHTML(DATA);}
function resourcesHTML(){if(!nation)return'';const unlocked=new Set(['wood','grain',...DATA.eras.filter(e=>e.id<=nation.era).map(e=>e.currency),'summon','excavation']);return[...unlocked].map(r=>`<div class="resource-chip" title="${esc(DATA.resources[r]?.name)}"><span class="resource-symbol">${DATA.resources[r]?.icon||'✦'}</span><span class="resource-name">${esc(DATA.resources[r]?.name)}</span><b>${fmt(nation.resources[r])}</b></div>`).join('');}
function top(){return gameTopHTML({data:DATA,nation,shownNation:shownNation(),mode,session});}
function nav(){return gameDockHTML({view,mode,visiting});}
function cameraBox(n=shownNation()){
  const layout=worldLayout(n),vw=layout.width/zoom,vh=layout.height/zoom;
  return {layout,vw,vh,vx:(layout.width-vw)/2+panX*Math.max(0,(layout.width-vw)/2),vy:(layout.height-vh)/2+panY*Math.max(0,(layout.height-vh)/2)};
}
function maxPanY(){
  const {layout,vh}=cameraBox(),limit=(layout.height-vh)/2;
  // Leave space below the exhibition so it can be centered above the HUD.
  return limit>0?1+140/limit:1;
}
function gardenSVG(n){
  const {layout,vx,vy,vw,vh}=cameraBox(n),{size}=layout;
  const development=n.developmentVisualLevel??getDevelopmentStatus(n,DATA).visualLevel;
  const identity=getVillageIdentity(n,DATA);
  const production=!visiting&&mode!=='teacher'?getProductionStatus(n,DATA).order:null;
  const cells=[];for(let y=0;y<size;y++)for(let x=0;x<size;x++)cells.push({x,y});
  cells.sort((a,b)=>a.x+a.y-b.x-b.y||a.y-b.y);
  const occupied=new Map(n.buildings.map(b=>[b.x+','+b.y,b]));
  const placing=!!(buildingChoice||movingUid),grid=placing||showGrid;
  const tiles=cells.map(t=>{const pt=layout.iso(t.x,t.y),b=occupied.get(t.x+','+t.y),def=b?buildingBy(b.id):null;
    return `<g class="land-tile ${b?'occupied':'empty'} ${placing?'buildable':''} ${selectedUid===b?.uid?'selected':''}" transform="translate(${pt.x},${pt.y})" data-action="tile" data-x="${t.x}" data-y="${t.y}" data-name="${esc(def?.name||'빈 땅')}" role="button" tabindex="0" aria-label="${esc(b?def?.name+' '+(t.x+1)+','+(t.y+1):'빈 땅 '+(t.x+1)+','+(t.y+1))}">${terrainTile(t.x,t.y,{occupied:!!b,buildingKind:def?.kind||'',showGrid:grid,identity})}${b&&def?`<g class="placed-building">${buildingArt(def.kind,b.level)}</g>`:''}<path class="tile-selector" d="M0 -17 34 0 0 17 -34 0Z" fill="none" pointer-events="none"/>${b&&production?.buildingUid===b.uid?`<g class="production-world-marker ${production.status==='ready'?'is-ready':''}" pointer-events="none" transform="translate(0,-112)"><rect x="-45" y="-15" width="90" height="27" rx="9"/><text text-anchor="middle" y="3">${production.status==='ready'?'✓ 완성품 받기':`⚒ 제작 ${production.progress}/${production.required}`}</text></g>`:''}${b?`<g class="building-name-tag" pointer-events="none"><rect x="-42" y="-91" width="84" height="21" rx="6"/><text x="0" y="-77" text-anchor="middle">${esc(def?.name)}</text></g>`:''}</g>`;
  }).join('');
  return `<svg class="island-svg ${grid?'show-grid':''} ${villageMotion?'':'paused'}" viewBox="${vx} ${vy} ${vw} ${vh}" data-village-theme="${identity.id}" data-grid-size="${size}" aria-label="${size} 곱하기 ${size}, ${size*size}칸의 정원 지도">${worldDefs()}${worldUnderlay(layout,{era:n.era,development,identity})}<g class="playable-land">${tiles}</g><g class="village-motion ${villageMotion?'':'paused'}">${crowdHTML(n,DATA,{playerAction:visiting?'visitor-avatar':'avatar',paused:!villageMotion})}</g>${worldForeground(layout,{era:n.era,development,identity})}${worldExhibition(layout,n,DATA,{readOnly:!!visiting||mode==='teacher'})}${rebirthWorldArt(layout,n)}${worldScenarioFlags(layout,n)}<g id="placement-ghost" class="placement-ghost" aria-hidden="true" pointer-events="none"></g></svg>`;
}

function mapPanHTML(){return zoom>1?`<div class="map-pan" aria-label="확대한 지도 이동">${[['up','↑','위로'],['left','←','왼쪽으로'],['down','↓','아래로'],['right','→','오른쪽으로']].map(([id,label,title])=>`<button data-action="pan-map" data-dir="${id}" aria-label="지도 ${title} 이동">${label}</button>`).join('')}</div>`:'';}
function garden(){
  const n=shownNation();if(!n)return '';
  return `<section class="garden-main" ${!visiting&&view!=='garden'?'inert aria-hidden="true"':''}><div class="garden-world ${zoom>1?'can-pan':''} ${buildingChoice||movingUid?'placing':''}"><div class="world-bg" aria-hidden="true"></div>${gardenSVG(n)}${gameWorldHUD({data:DATA,learningData:currentData(),nation,visiting,mode,viewerId:session?.playerId,questExpanded,zoom,showGrid,buildingChoice,movingUid})}${mapPanHTML()}${worldDevelopmentChip(n)}</div></section>`;
}

function desk(n,own){const era=eraBy(n.era),p=E.getProgress(n,own?currentData():DATA),staff=charBy(n.activeCharacterId);const best=staff?Object.entries(E.getCharacterSkills(n,staff.id,DATA)).sort((a,b)=>b[1]-a[1])[0]:['build',3];return `<aside class="right-desk"><div class="desk-heading"><h2>${own?'오늘의 문명 기록':'친구의 문명 기록'}</h2><span>${own&&mode==='demo'?'체험 중':'함께 자라는 중'}</span></div><article class="era-card"><span class="badge">🌱 문명 ${n.era+1}단계 / 8</span><h2>${esc(era.name)}</h2><p class="era-period">${esc(era.period)}</p><div class="era-progress-meta"><span>역사 탐험</span><strong>${p.eraCorrect} / ${p.required}</strong></div><div class="progress-bar"><span style="width:${Math.min(100,p.eraProgress)}%"></span></div><div class="era-task ${p.eraBuildingCount>=p.requiredBuildings?'done':''}">${p.eraBuildingCount>=p.requiredBuildings?'✓':'○'} 이번 시대 건물 ${Math.min(p.eraBuildingCount,p.requiredBuildings)} / ${p.requiredBuildings}종</div><div class="era-task ${p.eraTreasureCount>=p.requiredTreasures?'done':''}">${p.eraTreasureCount>=p.requiredTreasures?'✓':'○'} 이번 시대 보물 ${Math.min(p.eraTreasureCount,p.requiredTreasures)} / ${p.requiredTreasures}종</div><div class="era-task ${p.eraCorrect>=p.required?'done':''}">${p.eraCorrect>=p.required?'✓':'○'} 서로 다른 문제 ${p.required}개 알아가기</div>${own?btn(p.isFinalEra?(p.completed?'모든 시대를 탐험했어요':'마지막 시대 탐험하기'):(p.canAdvance?'다음 시대의 문 열기 '+icon('arrow'):'역사 탐험하러 가기 '+icon('arrow')),p.canAdvance&&!p.isFinalEra?'advance':'learn','full'):''}</article>${own?dailyDeskHTML(currentData(),n):''}<article class="quest-card"><div class="quest-icon">📜</div><h3>${own?'오늘의 역사 산책':'이 나라의 시대 이야기'}</h3><p>${esc(era.mission||era.description)}</p>${btn('짧은 이야기 읽기 '+icon('book'),'era-story','','data-era="'+n.era+'"')}</article><article class="staff-card"><div class="staff-portrait">${esc(staff?.name?.[0]||'工')}</div><div><small>${own?'함께하는 인물':'나라의 인물'}</small><strong>${esc(staff?.name||'기본 건설단')}</strong><div class="staff-detail">${esc(DATA.skills[best[0]])} ${best[1]} · ${staff?.player?'탐험가':staff?rMeta(staff.rarity).name:'능력 각 3'}</div></div>${own?`<button data-action="staff" aria-label="인물 선택">›</button>`:''}</article><div class="tip-card"><strong>배움이 오래 남도록</strong><br>게임 속 인물의 등급과 능력치는 꾸미기를 위한 설정이에요. 인물의 진짜 이야기는 도감에서 만나세요.<br>${btn('기록과 게임 설정 알아보기','accuracy','quiet small')}</div></aside>`;}
function costHTML(cost,n=nation){return `<span class="cost-list">${Object.entries(cost||{}).filter(([,v])=>v>0).map(([r,v])=>`<span class="${n&&(n.resources[r]||0)<v?'not-enough':''}">${gameIcon(r,24)}<small>${esc(DATA.resources[r]?.name||r)}</small><strong>${v}</strong></span>`).join('')}</span>`;}
function buildScreen(){const n=nation;const list=DATA.buildings.filter(b=>!b.requiredTreasureId||n.treasures.some(t=>t.id===b.requiredTreasureId)).filter(b=>filter==='future'||(filter==='current'?b.era===n.era:filter==='nature'?(b.decor||['tree','pink-tree','flower','pond','path','lantern','flag'].includes(b.kind))&&b.era<=n.era:b.era<=n.era));return `<section class="section-screen"><div class="screen-heading"><div><div class="eyebrow">배운 역사를 풍경으로</div><h1>나만의 풍경을 만들어요</h1><p>시대마다 새로운 건물이 열려요. 건물에 담긴 역사를 읽고, 인물의 특기를 살려 놓아 보세요.</p></div>${btn(icon('people')+'건설 인물 선택','staff','soft')}</div><div class="tab-row">${[['current','이번 시대'],['all','지을 수 있는 건물'],['nature','정원 꾸미기'],['future','앞으로 만날 건물']].map(([id,l])=>`<button class="tab ${filter===id?'active':''}" data-action="build-filter" data-filter="${id}">${l}</button>`).join('')}</div><div class="catalog-grid">${list.map(b=>{const estimate=E.getBuildingCost(n,b.id,DATA,n.activeCharacterId);return `<button class="build-card ${b.era>n.era?'locked':''}" data-action="building-info" data-id="${b.id}"><span class="card-era">${esc(eraBy(b.era).name)}</span>${b.unique?'<span class="card-unique">✦</span>':''}<div class="build-card-art">${buildingSVG(b.kind,90)}</div><div class="build-card-body"><h3>${esc(b.name)}</h3>${costHTML(estimate.cost)}${estimate.treasureDiscountPercent>0?`<span class="build-treasure-benefit">전시 할인 ${estimate.treasureDiscountPercent}% 반영</span>`:''}<div class="ability-need">${esc(DATA.skills[b.ability])} ${b.requirement} 필요 ${b.era>n.era?'· 시대 잠김':!estimate.meetsRequirement?'· 인물 능력 확인':'· '+b.culture+' 문화'}</div></div></button>`}).join('')}</div><div class="info-note">모든 시대에 기본 건설단으로 지을 수 있는 건물이 있어요. 특별한 건물은 능력이 높은 인물과 함께 만들어요. 재료와 건물의 해금 시점은 게임 규칙이며 최초 발명 연대와는 달라요.</div></section>`;}
function charactersScreen(){const html=charactersScreenHTML({data:DATA,nation,filter:charFilter});return nation?html.replace(/<details class="discovery-odds">[\s\S]*?<\/details>/,drawOddsHTML({data:DATA,odds:E.getCharacterDrawOdds(nation,DATA),kind:'characters'})):html;}
function characterCard(c){return c?characterCardHTML({data:DATA,nation,id:c.id}):'';}
function museumScreen(){const n=nation||shownNation(),e=eraBy(bookEra),D=mode==='demo'?DEMO_DATA:DATA;const reviewed=n?Object.entries(n.attempts||{}).filter(([id,a])=>a.wrong>0&&!n.mastered.includes(id)):[];return `<section class="section-screen"><div class="screen-heading"><div><div class="eyebrow">나의 발견을 모은 역사 도감</div><h1>알아가는 역사 도감</h1><p>이야기와 유물, 사람의 선택을 연결해 봐요. 외운 답보다 ‘왜 그랬을까?’를 생각하는 힘이 중요해요.</p></div>${n?`<span class="badge">${n.mastered.length}개의 발견</span>`:''}</div><div class="tab-row">${[['story','시대 이야기'],['buildings','건물 속 역사'],['review','다시 알아보기']].map(([id,l])=>`<button class="tab ${bookTab===id?'active':''}" data-action="book-tab" data-tab="${id}">${l}${id==='review'&&reviewed.length?' '+reviewed.length:''}</button>`).join('')}</div>${bookTab==='story'?`<div class="timeline">${DATA.eras.map(er=>`<button class="era-step ${er.id===bookEra?'active':''}" data-action="book-era" data-era="${er.id}"><small>${er.id+1}번째 시대</small><strong>${esc(er.name)}</strong></button>`).join('')}</div><div class="book-grid"><article class="story-card"><span class="badge">${e.id===0?'건국 전승과 역사 자료':'시대 이야기'}</span><h2>${esc(e.name)}</h2><div class="story-period">${esc(e.period)}</div><p>${esc(e.story||e.description)}</p><div class="story-keywords">${(e.keywords||[]).map(k=>`<span>${esc(k)}</span>`).join('')}</div><div class="source-links">${sourceLink(e.source)}</div>${n&&e.id<=n.era?btn('이 시대 탐험하기 '+icon('arrow'),'quiz-start','soft','data-era="'+e.id+'"'):''}</article><article class="story-card"><span class="badge gold">생각을 여는 질문</span><h2>왜 그랬을까요?</h2><p>${esc(e.mission||e.description)}</p><div class="info-note">자료에서 발견한 근거를 하나 골라 내 말로 설명해 보세요. 친구의 생각과 같거나 다른 점도 찾아보세요.</div><h3 style="font-size:15px;margin:16px 0 10px;color:#8f9d75">이 시대에 내가 만난 인물</h3><div class="story-keywords">${DATA.characters.filter(c=>c.era===e.id&&n?.characters?.some(o=>o.id===c.id)).map(c=>btn(c.name,'character-info','small','data-id="'+c.id+'"')).join('')}</div></article></div>`:bookTab==='buildings'?`<div class="catalog-grid">${DATA.buildings.filter(b=>(!n||b.era<=n.era)&&(!b.requiredTreasureId||n?.treasures?.some(t=>t.id===b.requiredTreasureId))).map(b=>`<button class="build-card" data-action="building-history" data-id="${b.id}"><span class="card-era">${esc(eraBy(b.era).name)}</span><div class="build-card-art">${buildingSVG(b.kind)}</div><div class="build-card-body"><h3>${esc(b.name)}</h3><div class="ability-need">${esc(b.question)}</div></div></button>`).join('')}</div>`:`<div class="story-card"><span class="badge gold">틀렸던 문제도 나의 발견</span><h2>한 번 더 알아볼까요?</h2><p>아직 해결하지 못한 문제를 모았어요. 다시 읽고 맞히면 이 문제에 맞는 첫 정답 보상을 받을 수 있어요.</p>${reviewed.length?reviewed.map(([id,a])=>{const q=D.questions.find(q=>q.id===id);return q?`<div class="review-row"><p>${esc(q.prompt)}<small>${esc(eraBy(q.era).name)} · ${a.wrong}번 다시 생각한 문제</small></p>${btn('다시 도전','quiz-review','small','data-id="'+id+'" data-era="'+q.era+'" data-track="'+learningTrack(q)+'"')}</div>`:''}).join(''):'<div class="empty-box" style="margin-top:20px">🌱 아직 풀어 볼 문제를 천천히 만나 보세요.<br>오답은 감점 없이 다시 배울 기회가 돼요.</div>'}<div class="info-note">이미 알아낸 문제도 다음 날 다시 맞히면 하루 한 번 복습 재료와 두루마리를 받아요. 성장 점수는 새로운 문제를 알아냈을 때만 올라요.</div></div>`}</section>`;}
function classScreen(){if(mode==='demo')return `<section class="section-screen"><div class="class-empty"><div class="empty-illustration">🏡 🌷 🏡</div><h2>함께하면 더 자라는 교실</h2><p>선생님이 만든 교실에 들어가면 친구의 나라에 놀러 가고, 선물과 교역으로 재료를 나누며 성장과 꾸미기를 비교할 수 있어요.<br>체험 기록은 학급 순위와 따로 관리해요.</p><div class="btn-row">${btn('학급에 참여하기','join','primary')}${btn('새 교실 만들기','create-room')}</div></div></section>`;if(!board)return `<section class="section-screen"><div class="class-empty"><div class="empty-illustration">🌱</div><h2>우리 교실의 나라를 모으고 있어요.</h2>${btn('새로고침','board-refresh','soft')}</div></section>`;const members=[...board.members].sort((a,b)=>(b.score?.[boardSort]||0)-(a.score?.[boardSort]||0)||String(a.nickname).localeCompare(String(b.nickname),'ko'));return `<section class="section-screen"><div class="screen-heading"><div><div class="eyebrow">함께 자라고 다르게 빛나요</div><h1>${mode==='teacher'?'우리 교실의 문명정원':'친구의 나라로 놀러 가요'}</h1><p>성장은 새롭게 알아낸 역사로, 꾸미기는 다양한 풍경으로 빛나요. 친구의 다른 선택도 함께 발견해 보세요.</p></div>${btn(icon('refresh')+'새로고침','board-refresh','small')}</div><div class="class-board-header"><div><div class="eyebrow">우리 교실 · ${members.length}개의 나라</div><h2>${esc(board.room.name)}</h2><p>함께 시작한 시대 · ${esc(eraBy(board.room.startEra??board.settings?.startEra??0).name)}</p></div><button class="class-code" data-action="copy-code" title="학급 코드 복사">${esc(board.room.code)}</button></div>${mode==='teacher'?teacherTop():''}<div class="class-market-link">${btn('🧺 우리 학급 장터 열기','nav','soft','data-view="market"')}</div><div class="tab-row">${[['growth','🌱 역사 성장'],['design','🏡 나라 꾸미기']].map(([id,l])=>`<button class="tab ${boardSort===id?'active':''}" data-action="board-sort" data-sort="${id}">${l}</button>`).join('')}${mode==='teacher'?btn('학습 기록 살펴보기','teacher-report','small'):''}</div>${members.length?`<table class="leader-table"><thead><tr><th>순위</th><th>작은 나라</th>${mode==='teacher'?'<th>접속 상태</th>':''}<th class="desktop-cell">문명</th><th>${boardSort==='growth'?'성장':'꾸미기'}</th><th class="desktop-cell">응원</th><th></th></tr></thead><tbody>${members.map((m,i)=>{const rank=1+members.filter(o=>(o.score?.[boardSort]||0)>(m.score?.[boardSort]||0)).length;return `<tr data-refresh-key="student-${esc(m.id)}" class="${m.id===session?.playerId?'is-me':''}"><td>${rank<=3?['🥇','🥈','🥉'][rank-1]:rank}</td><td><strong>${esc(m.nationName)}</strong><small>${esc(m.nickname)}${m.id===session?.playerId?' · 나':''}</small></td>${mode==='teacher'?`<td class="teacher-presence-cell" data-student-presence-id="${esc(m.id)}">${studentPresenceHTML(presenceMonitor.snapshot(),m.id)}</td>`:''}<td class="desktop-cell">${esc(eraBy(m.era).name)}</td><td class="score-number">${fmt(m.score?.[boardSort])}</td><td class="desktop-cell">🌷 ${m.likes||0}</td><td>${btn('방문','visit','small','data-id="'+m.id+'"')}</td></tr>`}).join('')}</tbody></table>`:`<div class="empty-box">아직 친구의 나라가 없어요.<br>위의 학급 코드를 알려 주면 별명과 비밀 번호로 들어올 수 있어요.</div>`}<div class="info-note">역사 성장 = 시대 단계 × 100 + 서로 다른 정답 수 × 10. 꾸미기 점수는 건물의 다양성·문화·성장 단계로 계산해요. 뽑기 운과 친구의 응원 수는 역사 성장 점수에 들어가지 않아요.</div>${mode==='teacher'?teacherMembers():''}</section>`;}
function teacherTop(){return teacherAccessHTML({enabled:board.settings?.playEnabled!==false,busy:teacherAccessBusy})+`<div data-presence-summary>${teacherPresenceHTML({state:presenceMonitor.snapshot(),members:board.members})}</div><div class="teacher-card"><h3>선생님의 교실 안내</h3><p>시작 시대는 <strong>${esc(eraBy(board.room.startEra??board.settings?.startEra??0).name)}</strong>입니다. 학생에게 <strong>게임 주소와 학급 코드</strong>를 안내해 주세요. 학생은 별명·나라 이름·숫자 비밀 번호를 정하면 됩니다. 다른 기기에서는 같은 코드·별명·비밀 번호로 이어 할 수 있어요.</p><div class="teacher-tools">${btn(icon('save')+'코드 복사','copy-code','soft')}${btn(board.settings?.isOpen===false?'새 친구 입장 열기':'새 친구 입장 잠그기','toggle-room')}${btn('교사 체험','demo','quiet')}</div><p class="tiny">새 친구 입장 잠금은 신규 가입만 막습니다. 기존 학생의 플레이를 멈추려면 위의 ‘학생 사용 끄기’를 눌러 주세요.</p></div>`;}
function teacherMembers(){return `<div class="teacher-card"><h3>참여 학생 관리</h3><p>비밀 번호를 잊은 학생은 새 번호로 바꾸어 주세요. 나라 기록은 그대로 이어집니다.</p>${board.members.map(m=>`<div class="class-member-row" data-refresh-key="member-${esc(m.id)}"><span>${esc(m.nickname)} · ${esc(m.nationName)}</span><span>${btn('비밀번호 재설정','reset-pin','small','data-id="'+m.id+'" data-nick="'+esc(m.nickname)+'"')}${btn('삭제','delete-member','quiet small','data-id="'+m.id+'" data-nick="'+esc(m.nickname)+'"')}</span></div>`).join('')}</div>`;}
function closePanel(){
  visitRequest++;
  dialog.close();quiz=null;buildingChoice=null;movingUid=null;visiting=null;view='garden';hudHidden=false;render();
}
function render(){
  Sound.setEra(shownNation()?.era||0);
  const accessBlocked=mode==='class'&&studentAccess!=='open';
  document.body.classList.toggle('game-playing',mode!=='landing'&&!accessBlocked);
  document.body.classList.toggle('game-title',mode==='landing');
  if(accessBlocked){app.innerHTML=studentAccessHTML({status:studentAccess,roomName:session?.room?.name,busy:accessBusy,error:accessError});lastRenderedView=null;return;}
  if(mode==='landing'){app.innerHTML=landing();lastRenderedView=null;return;}
  const currentScroll=$('.game-window-scroll'),scrollTop=currentScroll?.scrollTop||0,scrollLeft=currentScroll?.scrollLeft||0,wasView=lastRenderedView;
  const focused=captureActionFocus(app,document.activeElement);
  const panel=!visiting&&view!=='garden';
  const content=panel?(view==='rebirth'?rebirthScreenHTML({data:DATA,nation,status:rebirthStatus,loading:rebirthLoading,error:rebirthError,histories:rebirthHistories,pagination:rebirthPagination,mode,challengeHTML:mode==='class'&&nation?rebirthChallengesHTML({nation,data:DATA}):''}):view==='shop'?cosmeticShopHTML({data:currentData(),nation,era:cosmeticEra??'unlocked',category:cosmeticCategory,ownedOnly:cosmeticOwnedOnly,previewId:cosmeticPreviewId,previewItems:cosmeticPreviewIds,busy:actionBusy||cosmeticBusy}):view==='growth'?developmentScreenHTML({data:currentData(),nation,readOnly:mode==='teacher'}):view==='build'?buildScreen():view==='characters'?charactersScreen():view==='class'?classScreen():view==='atlas'?atlasHTML({data:DATA,nation,board,mode,viewerId:session?.playerId,loading:boardLoading,error:boardError,density:atlasDensity}):view==='scenarios'?legacyScenarioResearchHTML({data:currentData(),nation})+scenarioHTML({data:currentData(),nation,readOnly:mode==='teacher',busy:actionBusy}):view==='notebook'?notebookHTML({data:currentData(),nation,demo:mode==='demo'}):view==='market'?marketHTML({data:currentData(),nation,social,tab:marketTab,mode,loading:socialLoading,error:socialError}):view==='treasures'?treasureScreenHTML({data:DATA,nation,era:treasureEra,filter:treasureFilter,readOnly:mode==='teacher',busy:excavationBusy})+(nation?drawOddsHTML({data:DATA,odds:E.getTreasureDrawOdds(nation,DATA,{era:treasureEra}),kind:'treasures'}):''):view==='avatar'?avatarScreenHTML({data:currentData(),nation,draft:avatarDraft||nation.avatar}):museumScreen()):'';
  app.innerHTML=`<div class="game-frame ${panel?'has-panel':''} ${hudHidden?'cinema-mode':''} ${panel&&view==='atlas'&&content.includes('geographic-atlas-screen')?'atlas-expanded':''}">${top()}<main class="game-stage">${shownNation()?garden():'<div class="teacher-scenery" aria-hidden="true"></div>'}${panel?gameWindowHTML(view,content,mode):''}</main>${nav()}${hudHidden?'<button class="hud-restore" data-action="hide-hud">'+gameIcon('home',24)+'<span>도구 모음 켜기</span></button>':''}</div>`;
  if(!dialog.open)restoreActionFocus(app,focused);
  if(panel&&wasView===view)restoreScroll($('.game-window-scroll'),scrollTop,scrollLeft);
  if(panel&&wasView!==view&&!dialog.open)$('.window-close')?.focus({preventScroll:true});
  lastRenderedView=view;
  if(view==='atlas'&&!visiting)layoutGeographicAtlas();
}

function sourceLink(source){return source?.url?`<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label||'역사 자료 읽기')} ↗</a>`:'';}

function openJoin(){quiz=null;openModal('우리 교실로 들어가기',`<p>처음이라면 별명과 나라 이름, 비밀 번호를 정해요. 다시 들어올 때는 <strong>같은 학급 코드·별명·비밀 번호</strong>를 사용해요.</p><form id="join-form"><div class="field"><label for="join-code">선생님이 알려 준 학급 코드</label><input id="join-code" name="code" maxlength="6" placeholder="예: A7K2MP" autocomplete="off" autocapitalize="characters" required></div><div class="form-grid"><div class="field"><label for="join-nickname">내 별명</label><input id="join-nickname" name="nickname" maxlength="16" placeholder="친구에게 보일 별명" autocomplete="off" required></div><div class="field"><label for="join-nation">내 나라 이름</label><input id="join-nation" name="nationName" maxlength="16" placeholder="예: 햇살나라" autocomplete="off"><small>처음 만들 때 입력해요. 다시 들어올 때는 비워도 돼요.</small></div></div><div class="field"><label for="join-pin">나만 아는 숫자 비밀 번호</label><input id="join-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" placeholder="숫자 4~8자리" autocomplete="off" required><small>친구에게는 알려 주지 않아요. 잊으면 선생님께 새 번호를 부탁해요.</small></div><div class="form-error" id="form-error"></div><div class="btn-row">${btn('선생님이신가요?','create-room','quiet')}<button type="submit" class="btn primary">우리 교실에 들어가기 →</button></div></form>`,'함께 자라는 교실');}
function openCreate(){openModal('새 학급 만들기',`<p>학급을 만들면 학생들과 나눌 코드가 생겨요. 선생님은 학급의 성장 기록을 살피고 학생의 비밀 번호를 도와줄 수 있어요.</p><form id="create-form"><div class="field"><label for="class-name">학급 이름</label><input id="class-name" name="className" maxlength="24" placeholder="예: 햇살 역사정원" required></div><div class="field"><label for="start-era">우리 학급이 시작할 시대</label><select id="start-era" name="startEra">${DATA.eras.map(e=>`<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select><small>지금 배우는 시대부터 시작할 수 있어요. 공정하게 함께 성장하도록 같은 학급의 친구들은 모두 같은 시대에서 시작해요.</small></div><div class="field"><label for="teacher-name">선생님 표시 이름</label><input id="teacher-name" name="teacherName" maxlength="16" placeholder="예: 우리 선생님" value="선생님"></div><div class="field"><label for="teacher-pin">학급 관리용 숫자 비밀 번호</label><input id="teacher-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" placeholder="숫자 4~8자리" autocomplete="off" required><small>학생에게 공유할 학급 코드와는 달라요. 학급 관리용으로 보관해 주세요.</small></div><div class="form-error" id="form-error"></div><div class="btn-row">${btn('기존 학급 관리','teacher-login','quiet')}<button class="btn primary" type="submit">학급 만들기 →</button></div></form>`,'선생님의 문명정원');}
function startPreview(){resetClassViews();social=null;socialError='';let stored;try{stored=E.normalizeNation(JSON.parse(storage.get('civilization-garden-demo-v1')))}catch{}nation=stored&&E.validateNation(stored,DEMO_DATA).ok?stored:E.createNation({nickname:'미리보기 탐험가',nationName:'문명정원 미리보기'},DEMO_DATA);mode='demo';view='garden';visiting=null;buildingChoice=null;movingUid=null;selectedUid=null;avatarDraft=null;treasureEra=0;cacheDemo();render();dialog.close();window.scrollTo({top:0,behavior:'instant'});}
function openTeacherLogin(){openModal('선생님 입장',`<p>교실을 만들 때 받은 학급 코드와 관리용 비밀 번호로 들어오세요.</p><form id="teacher-login-form"><div class="field"><label for="teacher-code">학급 코드</label><input id="teacher-code" name="code" maxlength="6" autocapitalize="characters" autocomplete="off" required></div><div class="field"><label for="teacher-secret">교실 관리용 비밀 번호</label><input id="teacher-secret" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" autocomplete="off" required></div><div class="form-error" id="form-error"></div><div class="btn-row">${btn('새 교실 만들기','create-room','quiet')}<button class="btn primary" type="submit">선생님으로 입장</button></div></form>`,'선생님의 문명정원');}
function startDemo(){resetClassViews();const raw=storage.get('civilization-garden-demo-v1');let stored;social=null;socialError='';try{stored=E.normalizeNation(JSON.parse(raw))}catch{}if(stored&&E.validateNation(stored,DEMO_DATA).ok){mode='demo';nation=stored;avatarDraft=null;treasureEra=0;cacheDemo();view='garden';visiting=null;render();dialog.close();notify('고조선 체험 정원으로 돌아왔어요.');return;}openModal('나의 작은 나라를 열어요',`<p>고조선 시대를 혼자 체험해 볼 수 있어요. 전체 8시대와 학급 활동은 선생님이 만든 교실에서 즐겨요.</p><form id="demo-form"><div class="form-grid"><div class="field"><label for="demo-nick">내 별명</label><input id="demo-nick" name="nickname" value="역사탐험가" maxlength="16" required></div><div class="field"><label for="demo-name">나라 이름</label><input id="demo-name" name="nationName" value="새봄나라" maxlength="16" required></div></div><div class="info-note">처음에는 작은 움집, 곡식밭, 준왕과 두루마리 6장, 탐사 도장 3개를 가지고 시작해요. 고조선 체험 문제 24개와 첫 땅 확장도 만나 보세요. 마을의 주인공인 내 캐릭터도 꾸밀 수 있어요. 체험 기록은 이 기기에 저장해요.</div><div class="form-error" id="form-error"></div><div class="btn-row"><button class="btn primary" type="submit">내 나라 만들기 🌱</button></div></form>`,'고조선 체험');}

function visitDesk(n){const e=eraBy(n.era),staff=charBy(n.activeCharacterId);return `<aside class="right-desk"><div class="desk-heading"><h2>친구 나라의 발견</h2><span>구경하는 중</span></div><article class="era-card"><span class="badge">문명 ${n.era+1}단계</span><h2>${esc(e.name)}</h2><p class="era-period">${esc(e.period)}</p><div class="info-note">${esc(n.nationName)}에는<br>${n.buildings.length}개의 풍경과 ${n.characters.length}명의 인물이 있어요.</div></article><article class="quest-card"><div class="quest-icon">📖</div><h3>이 나라의 역사 이야기</h3><p>${esc(e.mission)}</p>${btn('시대 이야기 읽기','era-story','','data-era="'+n.era+'"')}</article><article class="staff-card"><div class="staff-portrait">${esc(staff?.name?.[0]||'工')}</div><div><small>함께하는 인물</small><strong>${esc(staff?.name||'기본 건설단')}</strong><div class="staff-detail">${staff?esc(staff.title):'마을을 돌보는 건설단'}</div></div></article><div class="tip-card"><strong>친구의 선택을 발견해요.</strong><br>마음에 드는 건물을 눌러 역사 이야기를 읽어 보세요. 내 나라와 다른 점을 찾아 응원해 주세요.</div></aside>`;}
function story(era){const e=eraBy(era);openModal(e.name+' 역사 탐험',`${nation&&e.id<=nation.era&&!visiting?learningMenuHTML({data:currentData(),nation,era:e.id,isDemo:mode==='demo'}):''}<details class="learning-story"><summary>짧은 시대 이야기 읽기 · ${esc(e.period)}</summary><div class="history-label"><p>${esc(e.story)}</p><div class="think-question">${esc(e.mission)}</div>${sourceLink(e.source)}</div><div class="story-keywords">${e.keywords.map(k=>`<span>${esc(k)}</span>`).join('')}</div></details><div class="btn-row">${btn('도감에서 더 읽기','open-book-era','','data-era="'+e.id+'"')}${btn('나라로 돌아가기','close','quiet')}</div>`,'읽고 생각하며 자라는 역사');}
function quoteTreasureNote(quote){return quote?.treasureDiscountPercent>0?`<span class="treasure-quote-note">전시 보물로 ${quote.treasureDiscountPercent}% 추가 절약 · 인물과 합계 ${quote.discountPercent}%<small>표시된 재료에 이미 반영되어 있어요.</small></span>`:'';}
function treasureRewardNote(reward){const rows=Object.entries(reward||{}).filter(([,value])=>value>0);return rows.length?`<div class="treasure-quiz-note"><strong>전시 보물의 도움</strong> ${rows.map(([key,value])=>esc(DATA.resources[key]?.name||key)+' +'+value).join(' · ')}<small>위에 표시된 보상에 포함되어 있어요.</small></div>`:'';}
function historyBox(b){return `<div class="history-label"><div class="eyebrow">건물 속 역사 이야기</div><p>${esc(b.fact)}</p><div class="think-question">💭 ${esc(b.question)}</div>${sourceLink(b.source)}</div>`;}
function buildingInfo(id,uid=null,historyOnly=false){
  const b=buildingBy(id);if(!b)return;
  const n=shownNation(),placed=uid?n?.buildings.find(x=>x.uid===uid):null;
  if(b.requiredTreasureId&&!n?.treasures?.some(t=>t.id===b.requiredTreasureId)&&!placed){notify('발견한 보물의 건축물만 볼 수 있어요.');return;}
  const canManage=!!nation&&!visiting&&mode!=='teacher'&&!historyOnly;
  const estimate=nation?E.getBuildingCost(nation,b.id,DATA,nation.activeCharacterId):null;
  const affordable=!!estimate?.ok&&Object.entries(estimate.cost).every(([r,v])=>(nation.resources[r]||0)>=v);
  const lock=nation&&b.era>nation.era,uniqueBuilt=nation&&b.unique&&nation.buildings.some(x=>x.id===b.id);
  const canPlace=canManage&&!lock&&estimate?.meetsRequirement&&affordable&&!uniqueBuilt;
  const upgrade=placed&&canManage&&placed.level<3?E.getBuildingCost(nation,b.id,DATA,{characterId:nation.activeCharacterId,level:placed.level+1}):null;
  const canUpgrade=!!upgrade?.ok&&upgrade.meetsRequirement&&Object.entries(upgrade.cost).every(([r,v])=>(nation.resources[r]||0)>=v);
  const quote=placed?upgrade:estimate;
  const next=canManage&&quote?.ok?`<section class="build-next-level"><header><div><small>${placed?'더 멋진 풍경으로':'새로운 마을 풍경'}</small><h3>${placed?'Lv.'+placed.level+' → Lv.'+(placed.level+1):'건설 준비'}</h3></div><span class="badge ${(placed?canUpgrade:canPlace)?'gold':''}">${(placed?canUpgrade:canPlace)?(placed?'성장 가능':'건설 가능'):'준비 중'}</span></header>${placed?`<p>성장하면 이 건물의 문화가 <strong>${b.culture*placed.level} → ${b.culture*(placed.level+1)}</strong>로 늘어요.</p>`:''}${placed?`<div class="building-upgrade-comparison"><div>${buildingSVG(b.kind,120,placed.level)}<span>지금 · Lv.${placed.level}</span></div><b>→</b><div>${buildingSVG(b.kind,120,placed.level+1)}<span>강화 후 · Lv.${placed.level+1}</span></div></div>`:''}${buildingSkillHTML(quote,b,DATA)}${buildingDiscountHTML(quote)}<p class="build-price-caption">보유 재료 <span>/ 필요 재료</span></p>${buildingPriceHTML(quote,nation,DATA)}</section>`:placed&&canManage?'<div class="info-note">최고 단계인 Lv.3까지 자랐어요.</div>':'';
  const history=`<details class="build-history" ${!canManage?'open':''}><summary>건물에 담긴 역사 이야기</summary><p>${esc(b.fact)}</p><div class="think-question">${esc(b.question)}</div>${sourceLink(b.source)}</details>`;
  openModal(b.name,`<div class="building-detail-hero"><div class="art-frame">${buildingSVG(b.kind,160,placed?.level||1)}</div><div><span class="badge">${esc(eraBy(b.era).name)}${b.unique?' · 특별한 풍경':''}</span><h3>${esc(b.name)}</h3><div class="detail-meta">${placed?'Lv.'+placed.level+' · ':''}문화 ${b.culture*(placed?.level||1)}</div></div></div>${canManage&&estimate?.ok?buildingStaffHTML(nation,DATA):''}${next}${canManage&&!placed&&!canPlace?`<div class="info-note gold">${lock?'이 건물은 '+esc(eraBy(b.era).name)+' 시대가 되면 열려요.':uniqueBuilt?'이 특별한 건물은 나라에 하나만 놓을 수 있어요.':!estimate?.meetsRequirement?'함께할 인물을 바꾸면 필요한 능력을 채울 수 있어요.':'재료가 조금 더 필요해요. 역사 탐험과 다음 날 복습으로 모아 보세요.'}</div>`:''}<div class="btn-row build-actions">${placed&&canManage?btn('성장시키기','upgrade-building','primary',`data-uid="${placed.uid}" ${canUpgrade?'':'disabled'}`):canManage?btn('빈 땅에 놓기 '+icon('arrow'),'choose-building','primary',`data-id="${b.id}" ${canPlace?'':'disabled'}`):btn('잘 읽었어요','close','primary')}${canManage?btn('건설 인물 바꾸기','staff','quiet'):''}${placed&&canManage?btn('옮기기','move-building','','data-uid="'+placed.uid+'"')+btn('철거','remove-building','quiet','data-uid="'+placed.uid+'"'):''}</div>${history}${placed&&canManage?'<div class="modal-footer-note">이동은 무료예요. 철거하면 실제 사용한 재료의 75%를 돌려받아요. 처음 받은 무료 건물은 환급하지 않아요.</div>':''}`,'나의 나라 · 건설 공방');
}
function characterInfo(id){
  const n=shownNation()||nation,c=charBy(id),owned=n?.characters?.find(x=>x.id===id);
  if(!c||!owned){notify('아직 발견하지 않은 인물이에요. 만나면 도감에 기록돼요.');return;}
  const r=rMeta(c.rarity),skills=E.getCharacterSkills(n,id,DATA);
  openModal(c.name,`<div class="character-detail-top rarity-${c.rarity}" style="--rarity:${r.color}"><div class="character-portrait">${avatarSVG(npcAvatarOptions(c,owned),130)}</div><div><span class="badge" style="color:${r.color}">${r.name} ${'✦'.repeat(r.stars)} · Lv.${owned.level}</span><h3>${esc(c.name)}</h3><p>${esc(c.title||eraBy(c.era).name)}<br>${esc(eraBy(c.era).name)} · ${personKind(c)}</p></div></div>${characterAbilityHTML({data:DATA,nation:n,id})}<div class="history-label"><div class="eyebrow">이 인물은 어떤 일을 했을까요?</div><p>${esc(c.bio)}</p>${c.status==='fictional'?`<p class="fictional-note">${esc(c.namingNote)}</p>`:''}${sourceLink(c.source)}</div><div class="skill-bars" style="--rarity:${r.color}">${Object.entries(DATA.skills).map(([key,label])=>`<div class="skill-row"><span>${label}</span><div class="track"><div class="fill" style="width:${Math.min(100,skills[key]*10)}%"></div></div><strong>${skills[key]}</strong></div>`).join('')}</div><div class="info-note">지금까지 ${owned.copies}장을 만났어요. 같은 인물이 3·6·9·12장이 되면 레벨이 올라요. 지난 시대에 만난 인물도 계속 활동할 수 있어요.</div><div class="btn-row">${nation&&!visiting&&mode!=='teacher'?btn((nation.villageCharacterIds||[]).includes(id)?'마을에서 산책 중 · 쉬게 하기':'마을 산책에 꺼내 놓기','resident-toggle','soft',`data-id="${id}" data-return-id="${id}"`)+btn(nation.activeCharacterId===id?'이 인물의 특기를 사용 중이에요':'이 인물과 함께 마을 키우기','assign','primary',`data-id="${id}" ${nation.activeCharacterId===id?'disabled':''}`):btn('이야기를 기억할게요','close','primary')}</div><div class="modal-footer-note">${esc(historicalIllustrationNote(c))} 등급과 게임 능력은 실제 업적의 순위가 아니에요.</div>`,'내가 발견한 역사 속 인물');
}
function staffPicker(){if(!nation)return;const player=E.getAvatarProfile(nation,DATA);openModal('함께 건설할 인물을 골라요',`<p>건물에 필요한 능력이 다르니 특기를 보고 선택해요. 기본 건설단은 모든 능력이 3이에요.</p><div class="staff-card"><div class="staff-portrait">工</div><div><strong>기본 건설단</strong><div class="staff-detail">건축·농업·상업·문화·연구 모두 3</div></div>${btn('선택','assign','small','data-id="crew"')}</div><div class="staff-card staff-player" style="margin-top:12px">${avatarSVG(avatarOptions(nation,DATA),65)}<div><strong>${esc(nation.nickname)} · 나의 탐험가 Lv.${player.level}</strong><div class="staff-detail">${Object.entries(DATA.skills).map(([k,label])=>esc(label)+' '+player.skills[k]).join(' · ')}</div>${Object.values(player.equipmentSkills||{}).some(v=>v>0)?'<small class="staff-equipment-note">착용 보물 능력이 포함돼요. 나를 선택하면 건설에 적용돼요.</small>':''}</div>${btn('선택','assign','small','data-id="avatar"')}</div><div class="character-grid" style="margin-top:17px">${nation.characters.map(o=>characterCard(charBy(o.id))).join('')}</div><div class="modal-footer-note">인물 카드를 누르면 역사 이야기와 능력치를 보고 건설 담당으로 선택할 수 있어요.</div>`,'나라를 만드는 서로 다른 특기');}
async function summon(){if(actionBusy)return;if(nation.resources.summon<3){notify('인재 두루마리 3장이 필요해요. 역사 탐험에서 모아 보세요.');return;}Sound.playEffect('summon');openModal('역사 속 인물을 만나는 중',`<div class="draw-loading"><span>📜</span><p>두루마리를 펼치고 있어요…</p></div>`,'인재 두루마리');const t=Date.now();const result=await change('summon');if(!result){dialog.close();return;}await new Promise(r=>setTimeout(r,Math.max(0,850-(Date.now()-t))));if(!dialog.open){notify(result.message);return;}const c=result.character,r=rMeta(c.rarity||result.rarity);Sound.playEffect(['epic','legendary'].includes(c.rarity)?'rare':'correct',{rarity:c.rarity});openModal(result.isDuplicate?'다시 만난 역사 속 인물':'새로운 인물이 찾아왔어요',`<div class="draw-reveal" style="--rarity:${r.color}"><div class="stars">${'✦'.repeat(r.stars)} ${r.name}</div><div class="character-portrait">${avatarSVG(npcAvatarOptions(c,nation?.characters.find(o=>o.id===c.id)),110)}</div><h3>${esc(c.name)}</h3><p class="reveal-message">${esc(c.title||eraBy(c.era).name)} · ${personKind(c)}<br>${result.isDuplicate?esc(result.message):'새로운 인물과 함께 나라를 만들어 보세요.'}${result.pityApplied?'<br>누적 만남 보장이 적용되었어요.':''}</p><div class="history-label"><div class="eyebrow">만남과 함께 남는 역사 한 줄</div><p>${esc(c.bio)}</p>${sourceLink(c.source)}</div><div class="btn-row">${btn('어떤 인물인지 더 알아보기','character-info','','data-id="'+c.id+'"')}${btn('함께 건설하기','assign','primary','data-id="'+c.id+'"')}</div></div>`,'역사 인물 수집');}
async function startQuiz(era=nation?.era||0,preferred=null,track='basic',questionLevel=null){if(!nation||mode==='teacher'){notify('체험 또는 학생 나라에서 탐험할 수 있어요.');return;}era=Number(era);if(mode==='demo'&&era!==0){openJoin();return;}if(era>nation.era){notify('먼저 현재 시대를 탐험해 주세요.');return;}quiz={era,questionLevel:preferred?(currentData().questions.find(q=>q.id===preferred)?.difficulty||'basic'):(questionLevel||(track==='exploration'?'all':'basic')),learningTrack:preferred?learningTrack(currentData().questions.find(q=>q.id===preferred)):track==='exploration'?'exploration':'basic',index:0,correct:0,fresh:0,reviewRewards:0,seen:[],preferred,question:null,challengeId:null,result:null,chosen:null,busy:false};await nextQuestion();}
async function nextQuestion(){if(!quiz)return;const active=quiz;if(active.index>=5&&!active.playfulMode){quizSummary();return;}active.result=null;active.chosen=null;active.hintShown=false;active.busy=false;openModal('역사 탐험',`<div class="draw-loading"><span style="font-size:40px">📖</span><p>다음 이야기를 펼치고 있어요.</p></div>`,eraBy(active.era).name);try{if(mode==='demo'){const requestedTrack=active.playfulMode?'playful':active.learningTrack;let pool=DEMO_DATA.questions.filter(q=>learningTrack(q)===requestedTrack&&!active.seen.includes(q.id));const fresh=pool.filter(q=>!nation.mastered.includes(q.id));if(fresh.length)pool=fresh;else{const today=new Date(Date.now()+9*60*60*1000).toISOString().slice(0,10),review=pool.filter(q=>nation.attempts[q.id]?.lastRewardDay!==today);if(review.length)pool=review;}if(active.preferred)pool=DEMO_DATA.questions.filter(q=>q.id===active.preferred);if(!pool.length)pool=DEMO_DATA.questions.filter(q=>learningTrack(q)===(active.playfulMode?'playful':active.learningTrack));active.question=pool[Math.floor(Math.random()*pool.length)];active.challengeId=null;}else{const result=await api('question',{era:active.era,learningTrack:active.playfulMode?'playful':active.learningTrack,questionLevel:active.playfulMode?'all':active.questionLevel,...(active.preferred?{questionId:active.preferred}:{})});active.question=result.question;active.challengeId=result.challengeId;}active.preferred=null;active.choiceOrder=shuffledChoiceIndices(active.question.choices);if(quiz!==active||!dialog.open)return;showQuestion();}catch(e){notify(e.message);if(quiz===active)openModal('잠시 숨 고르기',`<p>${esc(e.message)}</p><div class="btn-row">${btn('다시 연결하기','quiz-retry','primary')}${btn('돌아가기','close')}</div>`,'역사 탐험');}}
function showQuestion(){
  if(!quiz?.question)return;
  const q=quiz.question,r=quiz.result,choiceOrder=quiz.choiceOrder||q.choices.map((_,i)=>i);
  if(learningTrack(q)==='playful'){openModal('깜짝 쉬어가기 · 넌센스',playfulQuestionHTML({question:q,result:r,choiceOrder,chosen:quiz.chosen,hintShown:quiz.hintShown,busy:quiz.busy}),'창작 말놀이 · 역사 사실 문제와 달라요');return;}
  const progress=`<div class="progress-steps">${Array.from({length:5},(_,i)=>`<span class="${i<quiz.index?'done':''}"></span>`).join('')}</div>`;
  const options=choiceOrder.map((originalIndex,position)=>`<button class="quiz-option ${r?(originalIndex===r.answer?'correct':originalIndex===quiz.chosen&&!r.correct?'wrong':''):''}" data-action="answer" data-choice="${originalIndex}" ${r||quiz.busy?'disabled':''}><span class="choice-letter">${position+1}</span><span>${esc(q.choices[originalIndex])}</span>${r&&originalIndex===r.answer?' ✓':''}</button>`).join('');
  openModal(learningTrack(q)==='exploration'?'생활 속 역사 탐구':'오늘의 역사 탐험',`<div class="quiz-topline"><span>${esc(eraBy(q.era).name)} · ${Math.min(quiz.index+(r?0:1),5)} / 5</span>${progress}</div>${learningTrack(q)==='basic'?learningWorkHTML():''}<div class="question-context">${quiz.hintShown?questionHintHTML(q,eraBy(q.era)):questionContextHTML(q,eraBy(q.era))}</div><div class="quiz-question">${esc(q.prompt)}</div><div class="quiz-options">${options}</div>${r?`<div class="quiz-explanation"><h3>${r.correct?(r.firstCorrect?'새로운 역사를 알아냈어요!':r.rewardType==='review'?'복습으로 기억이 더 자랐어요!':'이미 알아낸 내용을 잘 기억했어요!'):'이렇게 생각해 볼까요?'}</h3><p>${esc(r.explanation)}</p>${r.avatarLevel?`<div class="avatar-levelup">🌱 내 탐험가가 <strong>Lv.${r.avatarLevel}</strong>로 자랐어요! 새로운 발견이 내 모습도 자라게 해요.</div>`:''}${sourceLink(r.source||q.source)}${Object.values(r.reward||{}).some(v=>v>0)?`<div class="reward-chips">${Object.entries(r.reward).filter(([,v])=>v>0).map(([key,v])=>`<span class="reward-chip">${key==='xp'?'✦ 경험치':DATA.resources[key]?.icon+' '+DATA.resources[key]?.name} +${v}</span>`).join('')}</div>${treasureRewardNote(r.treasureReward)}`:r.correct?'<p class="tiny" style="margin-top:10px">오늘 이 문제의 보상은 이미 받았어요. 기본 학습은 다음 날 복습 재료, 추가 탐구는 다음 날 경험치2를 받아요.</p>':''}</div>`:''}<div class="quiz-actions">${btn('탐험 마치기','quiz-finish','quiet',quiz.busy?'disabled':'')}${r?btn(quiz.index>=5?'오늘의 발견 정리하기':'다음 이야기 '+icon('arrow'),quiz.index>=5?'quiz-finish':'quiz-next','primary'):btn('생각 힌트 보기','quiz-hint','soft')}</div>`,'읽고 생각하며 한 걸음');
}
async function submitAnswer(choice){if(!quiz||quiz.busy||quiz.result)return;const active=quiz;const previousAvatarLevel=E.getAvatarProfile(nation,DATA).level;active.busy=true;active.chosen=choice;showQuestion();try{let result;if(mode==='demo'){result=E.answerQuestion(nation,{questionId:active.question.id,choice},DEMO_DATA);if(!result.ok)throw new Error(result.message);cacheDemo();}else{const response=await api('answer',{challengeId:active.challengeId,choice});nation=response.nation;result=response.result;}Sound.playEffect(result.correct?'correct':'wrong');const nextAvatarLevel=E.getAvatarProfile(nation,DATA).level;if(nextAvatarLevel>previousAvatarLevel)result.avatarLevel=nextAvatarLevel;if(learningTrack(active.question)!=='playful'){active.index++;active.correct+=result.correct?1:0;active.fresh+=result.firstCorrect?1:0;active.reviewRewards+=['review','exploration-review'].includes(result.rewardType)?1:0;}active.seen.push(active.question.id);active.result=result;active.busy=false;queueHiddenDiscoveries(result.hiddenMissionDiscovered);render();if(quiz===active&&dialog.open)showQuestion();}catch(e){active.busy=false;notify(e.message);if(['STATE_CHANGED','CHALLENGE_USED','CHALLENGE_EXPIRED','CHALLENGE_NOT_FOUND'].includes(e.code)){await refreshNation();if(quiz===active){active.question=null;await nextQuestion();}}else if(quiz===active)showQuestion();}}
function quizSummary(){if(!quiz){dialog.close();return;}const q=quiz;if(shouldOfferPlayful({completed:q.index,track:q.learningTrack,alreadyOffered:q.playfulOffered,hasQuestions:currentData().questions.some(item=>item.era===q.era&&learningTrack(item)==='playful')})){q.playfulOffered=true;q.playfulMode=true;q.question=null;q.challengeId=null;q.preferred=null;void nextQuestion();return;}quiz=null;const p=E.getProgress(nation,currentData());openModal('오늘 자란 나의 발견',`<div class="quiz-summary"><div class="summary-emoji">🌱</div><h3>역사 한 걸음, 문명 한 걸음</h3><p>${q.index?`${q.index}개의 질문을 생각하고 ${q.correct}개를 알아냈어요.`:'이야기를 둘러보았어요. 준비되면 다시 탐험해요.'}<br>오늘의 배움으로 나라에 새 풍경을 놓아 보세요.</p><div class="summary-stats"><div>새로운 발견<strong>${q.fresh}</strong></div><div>복습 보상<strong>${q.reviewRewards}</strong></div><div>모은 두루마리<strong>${nation.resources.summon}</strong></div></div>${p.canAdvance&&!p.isFinalEra?'<div class="info-note">다음 시대의 문을 열 준비가 되었어요!</div>':''}${productionOrderHTML({data:currentData(),nation})}<div class="btn-row">${btn('역사 탐험 더 하기','quiz-start','','data-era="'+q.era+'" data-track="'+q.learningTrack+'" data-difficulty="'+q.questionLevel+'"')}${p.canAdvance&&!p.isFinalEra?btn('다음 시대 열기','advance','primary'):btn('나의 나라 꾸미기','nav','primary','data-view="build"')}</div></div>`,'천천히, 오래 기억하는 역사');render();}
function hint(){if(!quiz?.question)return;quiz.hintShown=true;showQuestion();}
async function advance({confirmation}={}){
  if(mode==='demo'){openJoin();notify('학급에서 여덟 시대를 이어서 탐험할 수 있어요.');return;}
  const progress=E.getProgress(nation,DATA);
  if(!progress.canAdvance){story(nation.era);return;}
  const departure=E.getEraDepartureInfo(nation,DATA);
  if(departure.requiresConfirmation&&!confirmation){
    pendingEraConfirmation=departure.confirmation;
    openModal('다음 시대로 넘어갈까요?',`<div class="era-departure-warning"><span class="departure-compass" aria-hidden="true">🧭</span><p>아직 <strong>${departure.characters.remaining}명의 인물</strong>과 <strong>${departure.treasures.remaining}개의 보물</strong>을 발견하지 못했습니다.</p><p class="departure-critical">${esc(eraBy(nation.era).name)}를 넘어가면<br>이 시대의 인물과 보물은 더 이상 뽑을 수 없습니다.</p><p>이미 발견한 인물·보물과 마을 기록은 그대로 남아요. 그래도 ${esc(eraBy(nation.era+1).name)}로 넘어가겠습니까?</p><div class="btn-row">${btn('지금 시대에서 더 탐험하기','close','soft')}${btn('확인했어요 · 다음 시대로','advance-confirm','primary')}</div></div>`,'떠나기 전에 마지막으로 확인해요');
    return;
  }
  const result=await change('advance',confirmation?{confirmation}:{});
  pendingEraConfirmation=null;
  if(!result)return;
  Sound.playEffect('advance');treasureEra=nation.era;bookEra=nation.era;
  const e=eraBy(nation.era),city=getDevelopmentStatus(nation,DATA);
  openModal(e.name+'의 문이 열렸어요',`<div class="quiz-summary"><div class="summary-emoji">🌿</div><h3>새로운 시대, 이어지는 나의 도시</h3><p>${esc(e.description)}</p><div class="era-growth-promise"><strong>새 건물 · 새 인물 · 새로운 보물</strong><span>도시 발전 ${city.totalLevels}단계와 기존 마을은 그대로 이어져요.</span></div><div class="avatar-era-unlocked">${avatarSVG(avatarOptions(nation,DATA,{...nation.avatar,outfitEra:e.id}),100)}<div><strong>${esc(e.name)}의 옷이 열렸어요!</strong><span>새로운 시대의 모습으로 마을을 산책해요.</span></div></div><div class="history-label"><p>${esc(e.story)}</p><div class="think-question">${esc(e.mission)}</div></div><div class="reward-chips" style="justify-content:center">${Object.entries(result.reward||{}).filter(([,v])=>v>0).map(([r,v])=>`<span class="reward-chip">${DATA.resources[r]?.icon||'✦'} ${esc(DATA.resources[r]?.name||r)} +${v}</span>`).join('')}</div><div class="btn-row">${btn('새 시대 이야기 읽기','era-story','','data-era="'+e.id+'"')}${btn('새 건물 살펴보기','nav','primary','data-view="build"')}${btn('나의 도시 발전 보기','nav','soft','data-view="growth"')}</div></div>`,'문명 '+(nation.era+1)+'단계');
}
function refreshBoardDOM(){
  if(!['atlas','class'].includes(view)||visiting)return;
  const panel=view==='class'?$('.window-class .game-window-scroll'):null;
  if(panel&&patchHTML(panel,classScreen()))return;
  render();
}
async function loadBoard({quiet=false}={}){
  if(mode==='demo'||mode==='landing'||boardLoading)return;
  const owner=session?.token,request=++boardRequest;
  boardLoading=true;boardError='';
  if(!quiet)refreshBoardDOM();
  let changed=false;
  try{const result=await api('board');if(request===boardRequest&&session?.token===owner){changed=JSON.stringify(board)!==JSON.stringify(result);board=result;}}
  catch(e){if(request===boardRequest&&session?.token===owner){boardError=e.message;if(!quiet)notify(e.message);}}
  finally{if(request===boardRequest){boardLoading=false;if(session?.token===owner&&(!quiet||changed))refreshBoardDOM();}}
}
async function visit(id){
  const owner=session?.token,request=++visitRequest;
  try{
    const result=await api('visit/'+encodeURIComponent(id));
    if(request!==visitRequest||session?.token!==owner||!['class','teacher'].includes(mode))return;
    visiting=result;selectedUid=null;buildingChoice=null;movingUid=null;zoom=1;panX=0;panY=0;render();window.scrollTo({top:0,behavior:'smooth'});
  }catch(e){if(request===visitRequest&&session?.token===owner)notify(e.message);}
}
async function react(kind){if(!visiting||mode==='teacher')return;try{const r=await api('react',{playerId:visiting.player.id,kind});visiting={...visiting,...r};render();notify(r.active?'친구의 나라에 응원을 남겼어요.':'응원을 거두었어요.');}catch(e){notify(e.message)}}
async function report(){try{teacherReport=await api('report');const students=teacherReport.students||[];openModal('우리 교실의 학습 기록',`<p>정답 개수뿐 아니라 다시 생각한 문제와 현재 이해 여부를 함께 살펴봐 주세요. 이 화면은 선생님에게만 보여요.</p><div class="teacher-report"><div>참여 학생<strong>${students.length}</strong></div><div>학급의 발견<strong>${students.reduce((s,x)=>s+x.mastered,0)}</strong></div><div>총 탐험 시도<strong>${students.reduce((s,x)=>s+x.attempts,0)}</strong></div></div>${students.map(s=>`<div class="teacher-card"><h3>${esc(s.nickname)} · ${esc(s.nationName)}</h3><p>${esc(eraBy(s.era).name)} · 익힌 문제 ${s.mastered}개 / 총 시도 ${s.attempts}회 / 오답 경험 ${s.wrong}회</p>${s.reviewNeeded?.length?`<table class="teacher-question-table"><thead><tr><th>다시 생각한 문제</th><th>지금의 기록</th></tr></thead><tbody>${s.reviewNeeded.map(q=>`<tr><td>${esc(q.prompt)}</td><td>${q.mastered?'✓ 이후 정답':'함께 살펴보기'}<br><span class="muted">오답 ${q.wrongCount}회</span></td></tr>`).join('')}</tbody></table>`:'<p>아직 오답 경험이 있는 문제가 없어요.</p>'}</div>`).join('')}<div class="btn-row">${btn('기록 확인을 마쳤어요','close','primary')}</div>`,'선생님 전용');}catch(e){notify(e.message)}}
function settings(){const online=session&&mode!=='demo';openModal('문명정원 설정',`<p>${mode==='demo'?'고조선 체험 기록은 현재 브라우저에 저장돼요.':'나라의 변화는 교실에 자동 저장돼요. 다른 기기에서도 같은 코드와 별명, 비밀 번호로 이어 할 수 있어요.'}</p>${online?`<div class="info-note"><strong>${esc(session.room.name)}</strong><br>학급 코드 ${esc(session.room.code)} · ${session.role==='teacher'?'선생님':esc(session.nickname)}</div>`:''}${audioControls()}<div class="settings-list">${nation?btn('🌱 내 캐릭터 꾸미기','avatar')+btn('함께 산책할 인물 고르기','residents'):''}${nation?btn(icon('flag')+'나라 이름 바꾸기','rename'):''}${online?btn(icon('refresh')+'저장된 기록 다시 불러오기','refresh-state'):''}${btn(icon('help')+'게임과 학습 안내','help')}${btn(icon('book')+'역사 기록과 게임 설정','accuracy')}${mode==='demo'?btn(icon('people')+'학급에 참여하기','join','soft'):''}${mode==='demo'&&storage.get('civilization-garden-token')?btn('저장된 교실로 돌아가기','restore-session'):''}${btn('다른 별명 또는 다른 교실로 입장','join')}${btn(mode==='demo'?'첫 화면으로':'이 기기에서 나가기','logout','quiet')}</div><div class="modal-footer-note">학급에서는 별명과 나라 이름이 친구에게 보여요. 비밀 번호는 브라우저에 저장하지 않아요. 체험과 학급의 기록은 서로 섞이지 않아요.</div>`,'나의 나라를 이어 가는 방법');}
function rename(){if(!nation)return;openModal('나라 이름에 뜻을 담아요',`<p>우리 나라를 어떤 이름으로 소개하고 싶나요?</p><form id="rename-form"><div class="field"><label for="new-name">나라 이름</label><input id="new-name" name="nationName" value="${esc(nation.nationName)}" minlength="2" maxlength="16" required></div><div class="form-error" id="form-error"></div><div class="btn-row"><button type="submit" class="btn primary">이 이름으로 소개할게요</button></div></form>`,'내 나라의 이름');}
function help(){openModal('배우고, 만들고, 함께 자라요',`<div class="help-grid">${[['🗺️','새로 추가 · 문명 지도','오른쪽 위 나침반에서 우리 학급의 모든 나라를 봐요. 한반도와 요동·만주 남부 지형 위에 학급의 가상 나라가 놓여요. 영토는 땅 크기대로, 도시는 건물과 발전 정도대로 자라요.'],['🚩','새로 추가 · 시나리오 원정','나의 나라 연대기는 기본 시나리오예요. 학습과 수집 조건으로 추가 원정을 열고, 목표를 마치면 칭호와 마을 전시 깃발을 받아요. 기존 기록도 인정돼요.'],['🧺','선물과 교역','학급 장터에서 친구와 자원을 바꾸고 선물을 보내요. 혼자서도 마을 상인과 하루 5회 재료를 교환해요.'],['🌱','땅과 성장수첩','매일 의뢰 3개와 오래가는 목표 12개에 도전해요. 역사와 자원을 모으면 땅이 81칸에서 225칸까지 자라요.'],['🏺','보물과 내 캐릭터','탐사 도장 3개로 현재 시대 보물을 발견해요. 발견한 것만 보물함에 나타나며, 마을 앞 전시마당에 세 점을 놓아요. 착용 가능한 보물은 직접 들거나 쓰고, 전시용 보물은 진열대에 놓아요. 마을을 걷는 내 캐릭터는 새 정답4개마다 성장해요.'],['🎶','소리와 산책','배경음은 시대마다 달라져요. 오른쪽 위 음표에서 배경음·효과음·음량·마을 산책 움직임을 조절해요.'],['📖','1. 역사 탐험','짧은 시대 이야기를 읽고 5문제씩 탐험해요. 기본 학습은 처음 맞히면 재료·경험치·두루마리를 얻어요. 선택하는 추가 탐구는 경험치만 받으며 재료를 늘리지 않아요.'],['📜','2. 인물 만나기','두루마리 3장으로 현재 시대 인물을 만나요. 인물의 역사에서 착안한 특기를 살피고, 산책할 인물도 직접 골라요.'],['🏡','3. 내 나라 꾸미기','건물을 고르고 빈 땅을 눌러 배치해요. 놓인 건물을 누르면 이야기를 읽고 무료로 옮길 수 있어요.'],['🌿','4. 문명 발전','현재 시대의 서로 다른 문제 18개, 건물 3종, 보물 2종을 모으면 다음 시대가 열려요. 이미 열린 시대와 저장 기록은 그대로 이어가요.'],['🔁','5. 다시 알아보기','틀려도 감점이 없어요. 다음 날 같은 문제를 맞히면 하루 한 번 복습 재료와 두루마리를 받아요.'],['🌷','6. 친구와 함께','학급 코드로 들어가면 나라를 방문하고 응원할 수 있어요. 성장 점수와 꾸미기 점수는 따로 비교해요.']].map(a=>`<article class="help-item"><span>${a[0]}</span><h3>${a[1]}</h3><p>${a[2]}</p></article>`).join('')}</div><div class="info-note">기본 건설단은 능력이 모두 3이에요. 인물을 아직 많이 뽑지 못해도 모든 시대를 발전시킬 수 있어요. 뽑기에서는 10회 희귀 이상, 30회 영웅 이상, 60회 전설이 보장돼요.</div><div class="btn-row">${btn('역사 기록을 다루는 약속','accuracy')}${btn('이제 해볼게요','close','primary')}</div>`,'문명정원 이용 안내');}
function accuracy(){openModal('역사와 상상을 구분하며 배워요',`<div class="history-label"><div class="eyebrow">역사 공부를 위한 약속</div><p>단군은 건국 전승 속 인물로 표시해요. 기원전 2333년은 그 전승에 바탕을 둔 연대이며, 그해의 동시대 기록으로 확인된 건국 연대라는 뜻은 아니에요.</p>${sourceLink(DATA.eras[0].source)}</div><p><strong>역사 자료를 바탕으로 한 내용</strong><br>시대 이야기, 인물의 주요 활동, 문화유산의 특징, 문제의 정답과 해설에는 확인할 수 있는 출처를 연결했어요.</p><p><strong>마을의 창작 백성</strong><br>${esc(DATA.citizenNamingNote)}</p><p><strong>유물을 바탕으로 한 보물</strong><br>${esc(DATA.treasureCollectionNote)}</p><p><strong>게임을 위한 설정</strong><br>나라의 발전 단계, 인물 등급과 능력치, 뽑기 확률, 건물 비용과 점수는 게임 규칙이에요. 재화가 열리는 시대는 그 재료를 처음 사용한 연대와 달라요.</p><p><strong>시나리오와 문명 지도</strong><br>추가 시나리오는 실제 역사 자료를 살피며 전시회를 준비하는 가상 원정이에요. 원정 칭호와 깃발은 게임의 기념 장식이에요. 문명 지도는 한반도와 요동·만주 남부의 실제 지형을 바탕으로 학급의 가상 나라를 배치해요. 특정 시대의 실제 국경을 복원한 지도는 아니에요.</p><p><strong>나의 나라는 상상 속 역사 정원</strong><br>서로 다른 시대의 인물과 건축물을 한 정원에 모을 수 있어요. 실제로 같은 때 함께 있었다는 뜻은 아니에요. 건물 모형은 실제 유적의 정확한 크기나 구조를 재현하지 않았어요.</p><div class="info-note">초등학교 5학년이 읽을 수 있도록 풀어 쓰고, 교과서 밖의 인물·유물·생활 이야기까지 담았어요. 사용 중인 교과서의 단원·용어·학습 순서는 출판사와 교육과정에 따라 다를 수 있어요.</div><div class="btn-row">${btn('알고 탐험할게요','close','primary')}</div>`,'사료에 근거한 이야기, 자유롭게 꾸미는 나라');}
function resetPin(id,nick){openModal('학생 비밀 번호 다시 정하기',`<p>${esc(nick)} 학생의 나라와 학습 기록은 유지돼요. 학생은 새 번호로 다시 입장하면 됩니다.</p><form id="reset-pin-form" data-player-id="${id}"><div class="field"><label for="reset-secret">새 숫자 비밀 번호</label><input id="reset-secret" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" autocomplete="off" required></div><div class="form-error" id="form-error"></div><div class="btn-row"><button class="btn primary" type="submit">비밀 번호 바꾸기</button></div></form>`,'선생님 전용');}
function confirmDeleteMember(id,nick){openModal('나라 기록을 삭제할까요?',`<p><strong>${esc(nick)}</strong> 학생의 나라·인물·학습 기록이 이 교실에서 삭제돼요. 삭제한 기록은 되돌릴 수 없어요.</p><div class="btn-row">${btn('나라를 유지할게요','close')}${btn('이 학생의 나라 삭제','delete-member-confirm','pink','data-id="'+id+'"')}</div>`,'선생님 전용 · 삭제 확인');}
async function restore(){const token=storage.get('civilization-garden-token');if(!token){openTeacherLogin();return;}try{const r=await api('me');setSession(r,token);dialog.close();}catch(e){if(e.code==='PLAY_PAUSED')return;notify(e.message);openTeacherLogin();}}


function soundButton(){const p=Sound.getPreferences();return btn(p.bgm||p.sfx?'♫':'♪','sound','quiet sound-header-button',`aria-label="소리와 움직임 설정" title="소리와 움직임 설정"`);}
function audioControls(){const p=Sound.getPreferences();return `<section id="audio-controls" class="audio-controls"><h3>소리와 마을의 움직임</h3><div class="audio-toggle-row">${btn('배경음 '+(p.bgm?'켜짐':'꺼짐'),'audio-toggle',p.bgm?'soft':'',`data-kind="bgm" aria-pressed="${p.bgm}"`)}${btn('효과음 '+(p.sfx?'켜짐':'꺼짐'),'audio-toggle',p.sfx?'soft':'',`data-kind="sfx" aria-pressed="${p.sfx}"`)}</div><label for="audio-volume">음량 <strong id="audio-volume-value">${Math.round(p.volume*100)}%</strong></label><input id="audio-volume" type="range" min="0" max="100" step="5" value="${Math.round(p.volume*100)}" aria-label="소리 음량">${btn('마을 산책 '+(villageMotion?'움직임 켜짐':'잠시 멈춤'),'motion-toggle',villageMotion?'soft':'',`aria-pressed="${villageMotion}"`)}<p>음악은 화면을 처음 누른 뒤 시작해요. 소리 설정은 이 기기에 기억해요.</p></section>`;}
function refreshAudioControls(){const target=$('#audio-controls');if(target)target.outerHTML=audioControls();}
function openSound(){openModal('나에게 맞는 소리로',audioControls()+'<div class="btn-row">'+btn('이대로 즐길게요','close','primary')+'</div>','시대마다 달라지는 문명정원의 선율');}
function toggleAudio(kind){if(!['bgm','sfx'].includes(kind))return;const p=Sound.getPreferences();Sound.setPreferences({[kind]:!p[kind]});render();refreshAudioControls();}
function openCosmeticPurchase(itemId){
  if(!nation||mode==='teacher'||visiting)return;
  const item=getCosmeticItem(itemId);if(!item)return;
  openModal(item.name,cosmeticPurchaseHTML({item,data:currentData(),nation,busy:cosmeticBusy}),'문명 의상실 · 구입 확인');
}
async function handleCosmeticAction(el){
  if(!nation||mode==='teacher'||visiting||cosmeticBusy||actionBusy)return;
  const a=el.dataset.action;
  const ownerMode=mode,ownerToken=session?.token,isOwner=()=>mode===ownerMode&&session?.token===ownerToken;
  const isPurchaseDialog=()=>dialog.open&&dialog.querySelector('[data-action="cosmetic-confirm"]')?.dataset.id===el.dataset.id;
  if(a==='cosmetic-era')cosmeticEra=['all','unlocked'].includes(el.dataset.era)?el.dataset.era:Number(el.dataset.era);
  else if(a==='cosmetic-category')cosmeticCategory=el.dataset.category;
  else if(a==='cosmetic-owned'){cosmeticOwnedOnly=el.dataset.owned==='true';if(cosmeticOwnedOnly)cosmeticEra='all';}
  else if(a==='cosmetic-all'){cosmeticOwnedOnly=false;cosmeticCategory='all';cosmeticEra='all';}
  else if(a==='cosmetic-preview'){const item=getCosmeticItem(el.dataset.id);if(!item)return;cosmeticPreviewId=item.id;cosmeticPreviewIds={...cosmeticPreviewIds,[item.slot]:item.id};}
  else if(a==='cosmetic-preview-reset'){cosmeticPreviewId=null;cosmeticPreviewIds={};}
  else if(a==='cosmetic-preview-clear'){const slot=el.dataset.slot;if(!['outfit','accessory','pet'].includes(slot))return;delete cosmeticPreviewIds[slot];if(getCosmeticItem(cosmeticPreviewId)?.slot===slot)cosmeticPreviewId=null;}
  else if(a==='cosmetic-buy'){openCosmeticPurchase(el.dataset.id);return;}
  else if(a==='cosmetic-confirm'){
    cosmeticBusy=true;openCosmeticPurchase(el.dataset.id);
    try{const result=await change('buyCosmetic',{itemId:el.dataset.id});if(!isOwner())return;if(result){if(isPurchaseDialog())dialog.close();Sound.playEffect('build');notify(result.message);cosmeticOwnedOnly=true;cosmeticEra='all';cosmeticPreviewId=null;cosmeticPreviewIds={};}else if(isPurchaseDialog()){cosmeticBusy=false;openCosmeticPurchase(el.dataset.id);}}
    finally{cosmeticBusy=false;if(isOwner())render();}return;
  }
  else if(a==='cosmetic-equip'||a==='cosmetic-unequip'){
    cosmeticBusy=true;
    try{const result=await change('equipCosmetic',{itemId:a==='cosmetic-unequip'?null:el.dataset.id,slot:el.dataset.slot});if(isOwner()&&result){delete cosmeticPreviewIds[el.dataset.slot];if(getCosmeticItem(cosmeticPreviewId)?.slot===el.dataset.slot)cosmeticPreviewId=null;notify(result.message);Sound.playEffect('build');}}
    finally{cosmeticBusy=false;if(isOwner())render();}return;
  }
  render();
}
function openAvatar(){if(!nation){if(visiting)return visitorAvatar();return;}dialog.close();quiz=null;visiting=null;view='avatar';avatarDraft=JSON.parse(JSON.stringify(nation.avatar));render();window.scrollTo({top:0,behavior:'smooth'});}
function openPhotoFaceEditor(){
  if(!nation||visiting||mode==='teacher'||actionBusy||studentAccess!=='open')return;
  const ownerMode=mode,ownerToken=session?.token,ownerPlayer=session?.playerId;
  const isOwner=()=>mode===ownerMode&&session?.token===ownerToken&&session?.playerId===ownerPlayer&&studentAccess==='open';
  quiz=null;
  openModal('내 얼굴로 탐험가 꾸미기',photoFaceEditorHTML(),'사진에서 얼굴만 · 기기 안에서 그림 필터');
  const marker=modalBody.querySelector('#photo-face-editor');
  if(!marker||!dialog.open)return;
  photoFaceEditor=mountPhotoFaceEditor({container:modalBody,getAvatarOptions:()=>avatarOptions(nation,currentData(),avatarDraft||nation.avatar),
    onSave:async face=>{
      if(!isOwner()||!dialog.open||!modalBody.contains(marker))return false;
      const result=await change('setAvatarFace',{face});
      if(!result||!isOwner()||!dialog.open||!modalBody.contains(marker))return false;
      avatarDraft={...(avatarDraft||nation.avatar),photoFace:nation.avatar.photoFace};
      destroyPhotoFaceEditor();dialog.close();render();notify('내 얼굴 그림을 저장했어요. 마을에서도 같은 모습으로 걸어요.');return true;
    },
    onCancel:()=>{destroyPhotoFaceEditor();dialog.close();}
  });
}
async function removePhotoFace(){
  if(!nation||visiting||mode==='teacher'||actionBusy||studentAccess!=='open')return;
  const ownerMode=mode,ownerToken=session?.token;
  const result=await change('setAvatarFace',{face:null});
  if(!result||mode!==ownerMode||session?.token!==ownerToken)return;
  if(avatarDraft)delete avatarDraft.photoFace;
  render();notify('기본 얼굴로 돌아왔어요. 옷과 장신구는 그대로예요.');
}
function visitorAvatar(){if(!visiting)return;const n=visiting.nation,p=n.avatarProfile||E.getAvatarProfile(n,DATA);openModal(n.nickname+'의 역사 탐험가',`<div class="visitor-avatar-preview">${avatarSVG(avatarOptions(n,DATA),240)}<h3>Lv.${p.level} · ${esc(n.nickname)}</h3><p>${esc(eraBy(p.era).name)}의 옷을 입고 마을을 산책하고 있어요.</p></div><div class="btn-row">${btn('친구 나라 더 둘러보기','close','primary')}</div>`,'친구의 모습도 하나의 이야기');}
function treasureInfo(id,{readOnly=false,discovered=false}={}){const item=DATA.treasures.find(t=>t.id===id);if(!item)return;const n=shownNation();if(!n?.treasures?.some(t=>t.id===id)){notify('아직 발견하지 않은 보물이에요.');return;}openModal(discovered?'새로운 보물을 발견했어요!':item.name,treasureDetailHTML({data:DATA,nation:n,id,readOnly:readOnly||!!visiting||mode==='teacher',discovered}),discovered?'발굴 일지 · 첫 만남':'보물 도감 · 물건에 담긴 역사');}
async function excavateTreasure(era){if(excavationBusy||!nation||mode==='teacher')return;excavationBusy=true;const began=Date.now();Sound.playEffect('summon');openModal('흙 속의 시간을 찾는 중',`<div class="excavation-loading"><span>🧭</span><div class="excavation-soil">· ✦ ·</div><p>조심조심, 오래된 이야기가 모습을 드러내요…</p></div>`,'역사 속 보물 탐사');try{const result=await change('excavate',{era});if(!result){dialog.close();return;}await new Promise(resolve=>setTimeout(resolve,Math.max(0,900-(Date.now()-began))));Sound.playEffect('treasure');if(dialog.open)treasureInfo(result.treasureId,{discovered:true});else notify(result.message);}finally{excavationBusy=false;render();}}
function viewExhibition(){
  const n=shownNation();if(!n)return;
  closeModal();view='garden';buildingChoice=null;movingUid=null;selectedUid=null;hudHidden=false;questExpanded=false;
  const layout=worldLayout(n),focus=exhibitionFocus(layout);
  zoom=window.matchMedia('(max-width:700px)').matches?2.25:1.75;
  const dx=(layout.width-layout.width/zoom)/2,dy=(layout.height-layout.height/zoom)/2;
  const clamp=v=>Math.max(-1,Math.min(1,v));
  panX=dx?clamp((focus.x-20-layout.width/2)/dx):0;
  panY=dy?Math.max(-1,Math.min(maxPanY(),(focus.y-layout.height/2)/dy)):0;
  render();
}
function openExhibitPicker(slot){
  if(!nation||visiting||mode==='teacher'||!Number.isInteger(slot)||slot<0||slot>2)return;
  openModal(`${slot+1}번 전시대에 보물 올리기`,exhibitSlotPickerHTML({data:DATA,nation,slot}),'마을 전시마당');
}
async function displayTreasure(treasureId,slot,returnId){
  if(!nation||visiting||mode==='teacher')return;
  const result=await change('exhibit',{treasureId,slot});
  if(result){Sound.playEffect('build');if(treasureId)viewExhibition();else treasureInfo(returnId);notify(result.message);}
}
async function equipTreasure(treasureId,slot){const draft=avatarDraft;const result=await change('equipTreasure',{treasureId,slot});if(result){Sound.playEffect('build');avatarDraft=draft?{...draft,equipment:{...nation.avatar.equipment}}:null;if(dialog.open){dialog.close();view='avatar';visiting=null;window.scrollTo({top:0,behavior:'smooth'});}render();notify(result.message);}}

async function loadSocial({quiet=false}={}) {
  if(mode==='demo'||mode==='landing'||socialLoading)return social;
  socialLoading=true;socialError='';if(!quiet)render();
  try{const result=await api('social');social=result.social;return social;}
  catch(error){socialError=error.message;if(!quiet)notify(error.message);return null;}
  finally{socialLoading=false;if(view==='market'&&!visiting)render();}
}
async function socialAction(path,payload,{throwError=false}={}) {
  if(mode!=='class'||socialBusy||actionBusy||rebirthBusy)return null;
  socialBusy=true;
  const key=path+':'+JSON.stringify(payload);
  const requestId=pendingSocialRequests.get(key)||createRequestId();
  pendingSocialRequests.set(key,requestId);
  try{const result=await api(path,{...payload,requestId});
    pendingSocialRequests.delete(key);nation=E.normalizeNation(result.nation);social=result.social;
    if(result.score&&session)session.score=result.score;
    Sound.playEffect('build');render();notify(result.result?.message||'장터 기록을 저장했어요.');return result;
  }catch(error){
    // Retain the same request identifier after an uncertain network outcome.
    // The server can return its saved result when the learner presses retry.
    if(error.status>=400&&error.status<500)pendingSocialRequests.delete(key);
    if(error.code==='STATE_CHANGED')await refreshNation();
    await loadSocial({quiet:true});
    if(throwError)throw error;notify(error.message);return null;
  }finally{socialBusy=false;}
}
async function openGift(toPlayerId) {
  if(mode==='demo'){openJoin();return;}if(mode!=='class')return;
  const result=await loadSocial({quiet:true});if(!result)return;
  if(toPlayerId&&result.gifts.sentToToday.includes(toPlayerId)){notify('이 친구에게는 오늘 이미 선물을 보냈어요.');return;}
  if(toPlayerId&&!result.members.some(m=>m.id===toPlayerId)){notify('이 친구의 나라 정보를 찾지 못했어요. 학급 목록을 새로 불러와 주세요.');return;}
  if(result.gifts.limits.remaining<1){notify('오늘 보낼 수 있는 선물을 모두 보냈어요.');return;}
  openModal('친구에게 작은 선물',giftFormHTML(DATA,nation,result,toPlayerId),'우리 학급 선물 우체통');
}
async function openTrade() {
  if(mode==='demo'){openJoin();return;}if(mode!=='class')return;
  const result=await loadSocial({quiet:true});if(!result)return;
  if(result.trades.limits.openCount>=result.trades.limits.open){notify('기다리는 교역은 한 번에 3개까지 올릴 수 있어요.');return;}
  if(result.trades.limits.createRemaining<1){notify('오늘 올릴 수 있는 교역 제안을 모두 올렸어요.');return;}
  openModal('친구와 바꿀 재료 정하기',tradeFormHTML(DATA,nation,result),'우리 학급 장터 · 새 교역');
}

async function handleDevelopmentAction(el){
  const action=el.dataset.action;
  if(!nation||visiting||mode==='teacher'){notify('내 나라에서 진행할 수 있는 활동이에요.');return;}
  if(action==='development-invest'){
    openModal('도시의 다음 모습을 준비해요',developmentInvestmentHTML({data:DATA,nation,trackId:el.dataset.trackId}),'재료로 남기는 영구 발전');return;
  }
  if(action==='development-invest-confirm'){
    const result=await change('investDevelopment',{trackId:el.dataset.trackId});
    if(result){dialog.close();Sound.playEffect('build');render();notify(result.message);}return;
  }
  if(action==='production-start'){
    const uid=document.getElementById('production-building-'+el.dataset.recipeId)?.value;
    openModal('이 일을 공방에 맡길까요?',productionStartHTML({data:DATA,nation,recipeId:el.dataset.recipeId,buildingUid:uid}),'제작을 시작하기 전 확인');return;
  }
  if(action==='production-start-confirm'){
    const result=await change('startProduction',{recipeId:el.dataset.recipeId,buildingUid:el.dataset.buildingUid});
    if(result){dialog.close();Sound.playEffect('build');view='growth';render();notify(result.message);}return;
  }
  if(action==='production-claim'){
    const result=await change('claimProduction',{orderId:el.dataset.orderId});
    if(result){dialog.close();view='growth';Sound.playEffect('treasure');render();notify(result.message);}return;
  }
  if(action==='production-cancel'){
    const order=getProductionStatus(nation,DATA).order;
    if(!order||order.id!==el.dataset.orderId)return;
    openModal('제작을 취소할까요?',`<p>맡긴 원재료와 제작용으로 보관된 목재 ${order.deferredWood}개를 돌려받아요. 지금까지의 학습 기록은 그대로 남아요.</p><div class="btn-row">${btn('계속 제작하기','close','soft')}${btn('취소하고 재료 돌려받기','production-cancel-confirm','',`data-order-id="${esc(order.id)}"`)}</div>`,'내가 고르는 생산 방식');return;
  }
  if(action==='production-cancel-confirm'){
    const result=await change('cancelProduction',{orderId:el.dataset.orderId});
    if(result){dialog.close();render();notify(result.message);}return;
  }
}

function openResidents(){
  if(!nation||visiting||mode==='teacher')return;
  openModal('마을에서 함께 산책할 인물',villageResidentsHTML({data:DATA,nation}),'내가 고른 사람들로 꾸미는 마을');
}

async function toggleResident(id,returnId){
  if(!nation||visiting||mode==='teacher')return;
  const ids=[...(nation.villageCharacterIds||[])],index=ids.indexOf(id);
  if(index>=0)ids.splice(index,1);
  else{if(ids.length>=6){notify('마을에는 여섯 명까지 함께 산책할 수 있어요. 먼저 한 명을 쉬게 해 주세요.');return;}ids.push(id);}
  const result=await change('setVillageCharacters',{characterIds:ids});
  if(result){if(returnId)characterInfo(returnId);else openResidents();}
}

function queueHiddenDiscoveries(entries){
  if(!nation||mode==='teacher'||visiting)return;
  for(const entry of entries||[]){if(entry?.id&&!hiddenNotified.has(entry.id)&&!hiddenDiscoveryQueue.includes(entry.id))hiddenDiscoveryQueue.push(entry.id);}
  setTimeout(showNextHiddenDiscovery,150);
}

function showNextHiddenDiscovery(){
  if(dialog.open||quiz||!nation||visiting||mode==='teacher'||!hiddenDiscoveryQueue.length)return;
  const id=hiddenDiscoveryQueue.shift(),mission=E.getHiddenMissionStatus(nation,DATA).find(m=>m.id===id&&m.canClaim);
  if(!mission)return;
  hiddenNotified.add(id);Sound.playEffect('treasure');
  openModal('뜻밖의 발견!',hiddenDiscoveryHTML({data:DATA,mission}),'완성된 마을이 보내는 깜짝 선물');
}

function worldDevelopmentChip(n){
  if(visiting||mode==='teacher')return '';
  const city=getDevelopmentStatus(n,DATA),order=getProductionStatus(n,DATA).order;
  return `<button type="button" class="world-development-chip" data-action="nav" data-view="growth" aria-label="도시 발전 ${city.totalLevels}단계, ${esc(city.visualName)}">${gameIcon('village',29)}<strong>${esc(city.visualName)}</strong><span>${city.totalLevels}/9 ${order?'· '+(order.status==='ready'?'생산 완료':'제작 '+order.progress+'/'+order.required):'· 도시 발전'}</span>${order?.status==='ready'?'<i class="production-ready-dot"></i>':''}</button>`;
}

function learningWorkHTML(){const o=getProductionStatus(nation,currentData()).order;return o?'<div class="quiz-production-strip"><strong>'+(o.status==='ready'?'✓ 공방의 제작이 끝났어요':'⚒ '+esc(o.recipeName))+'</strong><span>'+o.progress+' / '+o.required+' 학습 · '+(o.status==='ready'?'탐험을 마치고 완성품을 받아요':'정답 보상의 목재 일부가 제작에 쓰여요')+'</span></div>':'';}
async function handleAction(el){const a=el.dataset.action;if(el.disabled||rebirthBusy)return;if(mode==='class'&&studentAccess!=='open'&&!['check-class-access','logout','teacher-login','close'].includes(a))return;if(a?.startsWith('cosmetic-')){await handleCosmeticAction(el);return;}if(a?.startsWith('development-')||a?.startsWith('production-')){await handleDevelopmentAction(el);return;}if(a?.startsWith('geo-')&&handleGeographicAtlasAction(el))return;if(['nav','home','atlas-visit','leave-visit','avatar','logout','demo'].includes(a))visitRequest++;if(['nav','home','atlas-visit','leave-visit','avatar','logout','demo','close','close-panel'].includes(a))historyRequest++;if(!['answer','summon','excavate','audio-toggle'].includes(a)&&studentAccess==='open')Sound.playEffect('click');switch(a){
case'rebirth-refresh':await loadRebirth();break;
case'rebirth-prepare':await openRebirthPreparation();break;
case'rebirth-back':if(!rebirthBusy)await openRebirthPreparation();break;
case'rebirth-odds':openModal('지금 적용되는 뽑기 확률',currentDrawOddsHTML(),'현재 회차의 발견 확률');break;
case'rebirth-history-list':await openHistory(el.dataset.playerId);break;
case'rebirth-history-more':await openHistory(el.dataset.playerId||historyOwnerId,true);break;
case'rebirth-history-detail':await openHistoryDetail(el.dataset.id);break;
case'rebirth-challenge-claim':{const r=await change('claimRebirthChallenge',{challengeId:el.dataset.challengeId});if(r){notify(r.message);render();}}break;
case'photo-face-open':openPhotoFaceEditor();break;
case'photo-face-remove':await removePhotoFace();break;
case'check-class-access':await checkStudentAccess({manual:true});break;
case'close-panel':closePanel();break;
case'toggle-quest':questExpanded=!questExpanded;render();break;
case'toggle-grid':showGrid=!showGrid;render();break;
case'hide-hud':hudHidden=!hudHidden;render();break;
case'quick-menu':openModal('어디로 가 볼까요?',gameQuickMenuHTML(mode),'문명정원 · 게임 메뉴');break;
case'resources':if(nation)openModal('나의 재료 보관함',gameResourcesHTML(DATA,nation),'배움으로 모은 자원');break;
case'exhibition':openModal('나라의 보물 전시대',exhibitionHTML({data:DATA,nation:shownNation(),readOnly:!!visiting}),'나의 작은 박물관');break;
case'view-exhibition':viewExhibition();break;
case'treasure-effects':if(shownNation())openModal('우리 마을을 돕는 보물',treasureBonusSummaryHTML({data:DATA,nation:shownNation(),readOnly:!!visiting||mode==='teacher'}),'착용과 전시로 달라지는 능력');break;
case'scenario-research-learn':await startQuiz(Number(el.dataset.era));break;case'scenario-research-claim':{const r=await change('claimScenarioResearch',{scenarioId:el.dataset.scenarioId});if(r){Sound.playEffect('treasure');treasureInfo(r.treasureId,{discovered:true});}}break;case'scenario-start':{const result=await change('startScenario',{scenarioId:el.dataset.id});if(result){notify(result.message);render();}}break;
case'scenario-claim':{const result=await change('claimScenario',{scenarioId:el.dataset.id});if(result){Sound.playEffect('treasure');viewExhibition();notify(result.message);}}break;
case'scenario-learn':if(nation&&Number(el.dataset.era)<=nation.era)story(Number(el.dataset.era));break;
case'scenario-rewards':openModal('역사 원정의 기념 깃발',scenarioRewardsHTML(shownNation(),{readOnly:!!visiting||mode==='teacher'}),'우리 마을의 자랑');break;
case'exhibit-picker':openExhibitPicker(Number(el.dataset.slot));break;
case'world-exhibit':if(el.dataset.id)treasureInfo(el.dataset.id);else openExhibitPicker(Number(el.dataset.slot));break;
case'atlas-refresh':await loadBoard();break;
case'atlas-density':atlasDensity=el.dataset.density==='detail'?'detail':'overview';render();break;
case'atlas-join':openJoin();break;
case'atlas-visit':if(el.dataset.own==='true'||el.dataset.id==='__atlas_own__'||el.dataset.id===session?.playerId){visiting=null;view='garden';zoom=1;panX=0;panY=0;render();}else if(mode!=='demo')await visit(el.dataset.id);break;
case'visit-cheer':if(visiting)openModal('친구의 나라를 응원해요',`<div class="btn-row">${[['beautiful','아름다워요'],['creative','기발해요'],['historical','역사가 보여요']].map(([k,l])=>btn(l+' '+(visiting.reactions?.[k]||0),'react','reaction '+(visiting.myReactions?.includes(k)?'active':''),`data-kind="${k}" ${mode==='teacher'||session?.playerId===visiting.player.id?'disabled':''}`)).join('')}</div>`,'함께 자라는 정원');break;
case'fullscreen':try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else notify('이 기기에서는 브라우저의 전체 화면 기능을 이용해 주세요.');}catch{notify('이 환경에서는 브라우저의 전체 화면 기능을 이용해 주세요.');}break;
case'home':if(nation||mode==='teacher'){view=mode==='teacher'?'class':'garden';visiting=null;buildingChoice=null;movingUid=null;render();}else{mode='landing';render();}break;
case'close':closeModal();break;case'sound':openSound();break;case'audio-toggle':toggleAudio(el.dataset.kind);break;case'motion-toggle':villageMotion=!villageMotion;storage.set('civilization-village-motion',villageMotion?'on':'off');render();refreshAudioControls();break;case'residents':openResidents();break;case'resident-toggle':await toggleResident(el.dataset.id,el.dataset.returnId);break;case'residents-clear':{const r=await change('setVillageCharacters',{characterIds:[]});if(r)openResidents();}break;case'village-theme':{const r=await change('setVillageTheme',{themeId:el.dataset.themeId});if(r){render();notify(r.message);}}break;case'hidden-mission-claim':{const r=await change('claimHiddenMission',{missionId:el.dataset.missionId});if(r){dialog.close();Sound.playEffect('treasure');notify(r.message);render();}}break;case'avatar':openAvatar();break;case'visitor-avatar':visitorAvatar();break;case'avatar-choose':avatarDraft={...(avatarDraft||nation.avatar),[el.dataset.key]:el.dataset.value};render();break;case'avatar-reset':avatarDraft=JSON.parse(JSON.stringify(nation.avatar));render();break;case'equip':await equipTreasure(el.dataset.id,el.dataset.slot);break;case'unequip':await equipTreasure(null,el.dataset.slot);break;case'treasure-era':treasureEra=Number(el.dataset.era);treasureFilter='era';render();break;case'treasure-filter':treasureFilter=el.dataset.filter;render();break;case'treasure-info':treasureInfo(el.dataset.id,{readOnly:el.dataset.readOnly==='true'});break;case'excavate':await excavateTreasure(Number(el.dataset.era));break;case'exhibit':await displayTreasure(el.dataset.id,Number(el.dataset.slot));break;case'unexhibit':await displayTreasure(null,Number(el.dataset.slot),el.dataset.id);break;case'help':help();break;case'accuracy':accuracy();break;case'join':openJoin();break;case'create-room':openCreate();break;case'preview':startPreview();break;case'teacher-login':openTeacherLogin();break;case'demo':startDemo();break;case'settings':settings();break;case'rename':rename();break;
case'nav':dialog.close();quiz=null;visiting=null;buildingChoice=null;movingUid=null;view=el.dataset.view;if(view==='avatar'&&nation)avatarDraft=JSON.parse(JSON.stringify(nation.avatar));if(view==='treasures'){treasureEra=el.dataset.era!==undefined?Number(el.dataset.era):nation?.era??bookEra;treasureFilter='era';}if(view==='build'&&el.dataset.filter)filter=el.dataset.filter;if(view==='learn'){view='garden';render();story(nation?.era||0);break;}if(mode==='teacher'&&!['class','museum','treasures','market','atlas','scenarios'].includes(view))view='class';render();if(['class','atlas'].includes(view)&&mode!=='demo')await loadBoard();if(view==='class'&&mode==='teacher')void presenceMonitor.check();if(view==='market'&&mode!=='demo')await loadSocial();if(view==='rebirth'&&mode==='class')await loadRebirth();window.scrollTo({top:0,behavior:'smooth'});break;
case'learn':story(nation.era);break;case'era-story':story(el.dataset.era);break;case'open-book-era':dialog.close();quiz=null;visiting=null;view='museum';bookTab='story';bookEra=Number(el.dataset.era);render();break;
case'quiz-start':await startQuiz(el.dataset.era??nation.era,null,el.dataset.track,el.dataset.difficulty);break;case'quiz-review':await startQuiz(el.dataset.era,el.dataset.id);break;case'quiz-next':await nextQuestion();break;case'quiz-retry':await nextQuestion();break;case'quiz-finish':quizSummary();break;case'quiz-hint':hint();break;case'answer':await submitAnswer(Number(el.dataset.choice));break;case'advance':await advance();break;case'advance-confirm':await advance({confirmation:pendingEraConfirmation});break;
case'build-filter':filter=el.dataset.filter;render();break;case'char-filter':charFilter=el.dataset.filter;render();break;case'book-tab':bookTab=el.dataset.tab;render();break;case'book-era':bookEra=Number(el.dataset.era);render();break;
case'building-info':buildingInfo(el.dataset.id);break;case'building-history':buildingInfo(el.dataset.id,null,true);break;case'character-info':characterInfo(el.dataset.id);break;case'staff':staffPicker();break;
case'assign':{const r=await change('assign',{characterId:el.dataset.id});if(r){dialog.close();notify(r.message)}}break;
case'summon':await summon();break;
case'choose-building':buildingChoice=el.dataset.id;movingUid=null;selectedUid=null;view='garden';dialog.close();render();window.scrollTo({top:0,behavior:'smooth'});break;
case'cancel-placement':buildingChoice=null;movingUid=null;selectedUid=null;render();break;
case'move-building':movingUid=el.dataset.uid;buildingChoice=null;selectedUid=movingUid;view='garden';dialog.close();render();break;
case'upgrade-building':{const r=await change('upgrade',{uid:el.dataset.uid,characterId:nation.activeCharacterId});if(r){notify(r.message);buildingInfo(r.building?.id||nation.buildings.find(x=>x.uid===el.dataset.uid)?.id,el.dataset.uid);}}break;
case'remove-building':{const b=nation.buildings.find(x=>x.uid===el.dataset.uid);openModal('건물을 철거할까요?',`<p>${esc(buildingBy(b.id).name)}을 철거하면 실제 사용한 재료의 75%를 돌려받아요. 처음 받은 무료 건물은 환급 재료가 없어요.</p><div class="btn-row">${btn('그대로 둘게요','close')}${btn('철거하고 재료 받기','remove-confirm','pink','data-uid="'+b.uid+'"')}</div>`,'나라 꾸미기');}break;
case'remove-confirm':{const r=await change('remove',{uid:el.dataset.uid});if(r){dialog.close();selectedUid=null;notify(r.message);}}break;
case'tile':{const x=Number(el.dataset.x),y=Number(el.dataset.y),n=shownNation(),b=n.buildings.find(t=>t.x===x&&t.y===y);if(visiting){if(b)buildingInfo(b.id,b.uid,true);break;}if(b){selectedUid=b.uid;render();buildingInfo(b.id,b.uid);break;}if(buildingChoice){const id=buildingChoice;const r=await change('build',{buildingId:id,x,y,characterId:nation.activeCharacterId});if(r){buildingChoice=null;selectedUid=r.building.uid;render();celebrateTile(r.building.x,r.building.y);notify(r.message);buildingInfo(id,r.building.uid);}}else if(movingUid){const r=await change('move',{uid:movingUid,x,y});if(r){movingUid=null;selectedUid=null;render();notify(r.message)}}else{view='build';filter='all';render();notify('마음에 드는 건물을 고른 뒤, 빈 땅에 놓아 주세요.');}}break;
case'zoom-in':zoom=Math.min(2.5,zoom+.25);render();break;case'zoom-out':zoom=Math.max(1,zoom-.25);if(zoom===1)panX=panY=0;render();break;case'zoom-reset':zoom=1;panX=panY=0;render();break;case'pan-map':if(el.dataset.dir==='left')panX=Math.max(-1,panX-.35);if(el.dataset.dir==='right')panX=Math.min(1,panX+.35);if(el.dataset.dir==='up')panY=Math.max(-1,panY-.35);if(el.dataset.dir==='down')panY=Math.min(maxPanY(),panY+.35);render();break;
case'claim-daily':{const r=await change('claimDailyTask',{taskId:el.dataset.id});if(r){Sound.playEffect('treasure');notify(r.message)}}break;
case'claim-milestone':{const r=await change('claimMilestone',{milestoneId:el.dataset.id});if(r){Sound.playEffect('treasure');notify(r.message)}}break;
case'expand-land':{const r=await change('expandLand');if(r){zoom=1;panX=panY=0;view='garden';Sound.playEffect('build');render();notify(r.message);window.scrollTo({top:0,behavior:'smooth'});}}break;
case'market-tab':marketTab=el.dataset.tab;render();if(mode!=='demo'&&marketTab!=='merchant')await loadSocial();break;
case'social-refresh':await loadSocial();break;
case'merchant-trade':{const r=await change('tradeMerchant',{offerId:el.dataset.id});if(r){Sound.playEffect('build');notify(r.message)}}break;
case'market-history':dialog.close();visiting=null;view='museum';bookTab='buildings';render();break;
case'gift-new':await openGift(el.dataset.id);break;
case'gift-visit':await openGift(visiting?.player.id);break;
case'trade-new':await openTrade();break;
case'trade-detail':{const t=social?.trades.open.find(t=>t.id===el.dataset.id);if(t)openModal('이 조건으로 교역할까요?',tradeDetailHTML(DATA,t,nation),'우리 학급 장터');else{await loadSocial();notify('교역 목록을 새로 불러왔어요.');}}break;
case'gift-claim':case'gift-cancel':case'trade-accept':case'trade-cancel':case'trade-claim':{const [kind,operation]=a.split('-');const r=await socialAction(kind+'/'+operation,{[kind==='gift'?'giftId':'tradeId']:el.dataset.id});if(r)dialog.close();}break;
case'presence-refresh':if(mode==='teacher')await presenceMonitor.check({force:true});break;
case'board-refresh':await loadBoard();break;case'board-sort':boardSort=el.dataset.sort;render();break;case'visit':await visit(el.dataset.id);break;case'leave-visit':visiting=null;view=mode==='teacher'?'class':'garden';render();break;case'react':await react(el.dataset.kind);break;
case'copy-code':try{await navigator.clipboard.writeText(session.room.code);notify('학급 코드를 복사했어요: '+session.room.code)}catch{openModal('우리 교실 코드',`<div class="teacher-code-big">${esc(session.room.code)}</div><p style="margin-top:15px">코드를 길게 눌러 복사하거나 적어서 알려 주세요.</p>`,'함께 자라는 교실');}break;
case'toggle-room':try{const r=await api('teacher',{action:'toggleRoom'});notify(r.message);await loadBoard();}catch(e){notify(e.message)}break;
case'set-play-enabled':{
  if(mode!=='teacher'||teacherAccessBusy)return;
  const owner=session?.token;teacherAccessBusy=true;render();
  try{const r=await api('teacher',{action:'setPlayEnabled',playEnabled:el.dataset.enabled==='true'});if(session?.token!==owner||mode!=='teacher')return;if(board){board.settings=r.settings;board.room=r.room||board.room;}session.settings=r.settings;notify(r.message||'학생 사용 설정을 저장했습니다.');}
  catch(e){if(session?.token===owner)notify(e.message);}
  finally{teacherAccessBusy=false;if(session?.token===owner&&mode==='teacher')render();}
  break;
}
case'teacher-report':await report();break;case'reset-pin':resetPin(el.dataset.id,el.dataset.nick);break;case'delete-member':confirmDeleteMember(el.dataset.id,el.dataset.nick);break;case'delete-member-confirm':try{const r=await api('teacher',{action:'deleteMember',playerId:el.dataset.id});dialog.close();notify(r.message);await loadBoard();}catch(e){notify(e.message)}break;
case'refresh-state':dialog.close();await refreshNation();notify('저장된 기록을 다시 불러왔어요.');break;case'restore-session':await restore();break;
case'logout':resetClassViews();if(mode!=='demo'){storage.remove('civilization-garden-token');session=null;}nation=null;social=null;socialError='';pendingSocialRequests.clear();visiting=null;mode='landing';dialog.close();quiz=null;render();break;
}}
function updateCamera(){
  const n=shownNation(),svg=$('.island-svg');if(!n||!svg)return;
  const {vx,vy,vw,vh}=cameraBox(n);svg.setAttribute('viewBox',`${vx} ${vy} ${vw} ${vh}`);
  $('.garden-world')?.classList.toggle('can-pan',zoom>1);
  const readout=$('.zoom-readout');if(readout)readout.textContent=Math.round(zoom*100)+'%';
}
function previewPlacement(tile){
  const ghost=$('#placement-ghost');if(!ghost)return;
  document.querySelectorAll('.ghost-target').forEach(e=>e.classList.remove('ghost-target'));
  if(!tile||(!buildingChoice&&!movingUid)){ghost.innerHTML='';return;}
  const x=Number(tile.dataset.x),y=Number(tile.dataset.y);
  if(nation.buildings.some(b=>b.x===x&&b.y===y)){ghost.innerHTML='';return;}
  const b=buildingChoice?buildingBy(buildingChoice):buildingBy(nation.buildings.find(b=>b.uid===movingUid)?.id);
  if(!b)return;const point=worldLayout(nation).iso(x,y);
  ghost.setAttribute('transform',`translate(${point.x},${point.y})`);
  ghost.innerHTML=`<path d="M0-17 34 0 0 17-34 0Z" fill="#e7eca3" stroke="#fff0a0" stroke-width="2"/>${buildingArt(b.kind)}`;
  tile.classList.add('ghost-target');
}
function celebrateTile(x,y){
  if(!villageMotion||window.matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const tile=[...document.querySelectorAll('.land-tile')].find(t=>Number(t.dataset.x)===x&&Number(t.dataset.y)===y);if(!tile)return;
  const spark=document.createElementNS('http://www.w3.org/2000/svg','g');spark.setAttribute('class','build-spark');
  spark.innerHTML='<path d="M-36-28l-8-8m5 20h-12M24-52l4-12M36-29l9-7M0-69v-9M-20-60l-5-8M40-2l10 4"/><circle cy="-27" r="37" stroke="#fff3b1" fill="none" stroke-width="1.5"/>';
  tile.append(spark);setTimeout(()=>spark.remove(),750);
}
document.addEventListener('pointerdown',event=>{
  if(studentAccess==='open')void Sound.unlock();
  const world=event.target.closest('.garden-world'),svg=world?.querySelector('.island-svg');
  if(!world||!svg||zoom<=1||view!=='garden'&&!visiting||dialog.open||event.button!==0||event.target.closest('.world-hud,.map-pan'))return;
  const {layout,vw,vh}=cameraBox(),matrix=svg.getScreenCTM();
  dragState={world,svg,id:event.pointerId,x:event.clientX,y:event.clientY,startPanX:panX,startPanY:panY,scale:matrix?Math.hypot(matrix.a,matrix.b):1,limitX:(layout.width-vw)/2,limitY:(layout.height-vh)/2,moved:false};
},{passive:true});
document.addEventListener('pointermove',event=>{
  if(dragState&&event.pointerId===dragState.id){
    const d=dragState,dx=event.clientX-d.x,dy=event.clientY-d.y;
    if(!d.moved&&Math.hypot(dx,dy)<7)return;
    if(!d.moved){d.moved=true;d.world.classList.add('is-dragging');try{d.world.setPointerCapture(event.pointerId)}catch{}previewPlacement(null);}
    panX=Math.max(-1,Math.min(1,d.startPanX-dx/d.scale/Math.max(1,d.limitX)));
    panY=Math.max(-1,Math.min(maxPanY(),d.startPanY-dy/d.scale/Math.max(1,d.limitY)));updateCamera();return;
  }
  if(buildingChoice||movingUid)previewPlacement(event.target.closest('.land-tile'));
},{passive:true});
function finishMapDrag(event){if(!dragState||event.pointerId!==dragState.id)return;const d=dragState;if(d.moved)suppressClickUntil=performance.now()+300;d.world.classList.remove('is-dragging');try{d.world.releasePointerCapture(event.pointerId)}catch{}dragState=null;}
document.addEventListener('pointerup',finishMapDrag,{passive:true});
document.addEventListener('pointercancel',finishMapDrag,{passive:true});
document.addEventListener('wheel',event=>{
  const world=event.target.closest('.garden-world');if(!world||dialog.open||view!=='garden'&&!visiting||event.target.closest('.world-hud,.map-pan'))return;
  event.preventDefault();const next=Math.max(1,Math.min(2.5,zoom+(event.deltaY>0?-.1:.1)));if(next===zoom)return;
  zoom=Math.round(next*100)/100;if(zoom===1)panX=panY=0;updateCamera();
},{passive:false});
document.addEventListener('keydown',()=>{if(studentAccess==='open')void Sound.unlock();},{passive:true});
installGeographicAtlasInteractions(()=>{if(view==='atlas'&&!visiting)render();});
document.addEventListener('input',event=>{if(event.target.id==='audio-volume'){Sound.setPreferences({volume:Number(event.target.value)/100});const label=$('#audio-volume-value');if(label)label.textContent=event.target.value+'%';}});
document.addEventListener('change',event=>{if(event.target.id==='gift-friend'){const target=social?.members.find(m=>m.id===event.target.value);const select=$('#gift-resource');if(target&&select)select.innerHTML=resourceOptions(DATA,social.resources.filter(k=>target.resources.includes(k)),nation);return;}if(event.target.id==='avatar-era'){avatarDraft={...(avatarDraft||nation.avatar),outfitEra:event.target.value==='auto'?'auto':Number(event.target.value)};render();}});
document.addEventListener('click',event=>{if(performance.now()<suppressClickUntil){event.preventDefault();return;}const el=event.target.closest('[data-action]');if(el){event.preventDefault();Promise.resolve(handleAction(el)).catch(e=>notify(e.message||'다시 한 번 눌러 주세요.'));}});
document.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.matches('g[role="button"]')){event.preventDefault();handleAction(event.target).catch(e=>notify(e.message));}});
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||mode==='landing'||studentAccess!=='open'||event.altKey||event.metaKey||event.ctrlKey||event.target.closest('input,select,textarea,[contenteditable=true]'))return;
  if(event.key==='Escape'&&!dialog.open){event.preventDefault();if(hudHidden){hudHidden=false;render();}else if(buildingChoice||movingUid){buildingChoice=null;movingUid=null;selectedUid=null;render();}else if(view!=='garden'||visiting)closePanel();return;}
  if(dialog.open)return;
  const shortcut={b:'build',c:'characters',q:'learn',t:'treasures',m:'market',d:'growth',j:'notebook',g:'atlas',h:'garden'}[event.key.toLowerCase()];
  if(shortcut){event.preventDefault();handleAction({dataset:{action:'nav',view:shortcut}}).catch(e=>notify(e.message));}
});
dialog.addEventListener('cancel',event=>{if(rebirthBusy){event.preventDefault();return;}historyRequest++;quiz=null});
document.addEventListener('submit',async event=>{const form=event.target;if(!form.id.endsWith('-form'))return;event.preventDefault();const submit=form.querySelector('[type=submit]');if(submit.disabled)return;submit.disabled=true;const fields=Object.fromEntries(new FormData(form).entries());for(const k of Object.keys(fields))fields[k]=String(fields[k]).trim();const err=form.querySelector('#form-error');if(err)err.textContent='';try{if(form.id==='rebirth-prepare-form'){if(!rebirthDraft||mode!=='class')return;const name=fields.nationName.normalize('NFKC');if(name.length<2||name.length>16)throw new Error('새 나라 이름을 2~16자로 적어 주세요.');if(!REBIRTH_TRADITIONS.some(t=>t.id===fields.tradition))throw new Error('계승할 전통을 골라 주세요.');const changed=rebirthDraft.tradition!==fields.tradition||rebirthDraft.nationName!==name||rebirthDraft.keepFace!==(fields.keepFace==='on');rebirthDraft={...rebirthDraft,...(changed?{requestId:createRequestId()}:{}),tradition:fields.tradition,nationName:name,keepFace:fields.keepFace==='on'};openModal('새 문명을 시작할까요?',rebirthConfirmHTML({nation,draft:rebirthDraft}),'문명 계승 · 초기화 확인');}
else if(form.id==='rebirth-confirm-form'){await submitRebirth(fields);}
else if(form.id==='join-form'){fields.code=fields.code.toUpperCase();const result=await api('join',fields);setSession(result);dialog.close();notify('나의 나라에 돌아왔어요. 함께 역사를 키워 봐요!');}
else if(form.id==='create-form'){fields.startEra=Number(fields.startEra||0);const result=await api('rooms',fields);setSession(result);dialog.close();notify('교실이 열렸어요. 학급 코드를 친구들에게 알려 주세요.');}
else if(form.id==='teacher-login-form'){fields.code=fields.code.toUpperCase();const result=await api('teacher-login',fields);setSession(result);dialog.close();notify('선생님의 교실 기록을 불러왔어요.');}
else if(form.id==='demo-form'){nation=E.createNation(fields,DEMO_DATA);mode='demo';view='garden';avatarDraft=null;treasureEra=0;visiting=null;bookEra=0;cacheDemo();dialog.close();render();story(0);}
else if(form.id==='gift-form'){fields.amount=Number(fields.amount);const r=await socialAction('gift/send',fields,{throwError:true});if(r){dialog.close();view='market';marketTab='gifts';visiting=null;render();}}
else if(form.id==='trade-form'){fields.giveAmount=Number(fields.giveAmount);fields.wantAmount=Number(fields.wantAmount);const r=await socialAction('trade/create',fields,{throwError:true});if(r){dialog.close();view='market';marketTab='board';visiting=null;render();}}
else if(form.id==='avatar-form'){const look=avatarDraft||nation.avatar;const r=await change('customizeAvatar',{skin:look.skin,hair:look.hair,hairStyle:look.hairStyle,outfitColor:look.outfitColor,outfitEra:look.outfitEra});if(r){avatarDraft=null;view='garden';render();notify('새로운 모습으로 마을 산책을 시작해요.');}}
else if(form.id==='rename-form'){if(fields.nationName.length<2||fields.nationName.length>16)throw new Error('나라 이름을 2~16자로 적어 주세요.');const r=await change('rename',fields);if(r){dialog.close();notify(r.message);}}
else if(form.id==='reset-pin-form'){const r=await api('teacher',{action:'resetPin',playerId:form.dataset.playerId,pin:fields.pin});dialog.close();notify(r.message);await loadBoard();}
}catch(e){if(err&&document.contains(err))err.textContent=e.message;else notify(e.message);}finally{if(submit.isConnected)submit.disabled=false;}});
setInterval(()=>{if(!['demo','landing'].includes(mode)&&studentAccess==='open'&&!visiting&&!dialog.open&&!document.hidden){if(['class','atlas'].includes(view))loadBoard({quiet:true});if(view==='market'&&marketTab!=='merchant')loadSocial({quiet:true});}},20000);
setInterval(()=>{void checkStudentAccess();},ACCESS_POLL_MS);
setInterval(()=>{void presenceMonitor.check();refreshPresenceDOM();},PRESENCE_POLL_MS);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){void checkStudentAccess();void presenceMonitor.check({force:true});refreshPresenceDOM();}});
window.addEventListener('focus',()=>{void checkStudentAccess();void presenceMonitor.check();});
window.addEventListener('pageshow',()=>{void checkStudentAccess();void presenceMonitor.check();});
async function init(){render();const token=storage.get('civilization-garden-token');if(token){try{const result=await api('me');if(mode==='landing'){setSession(result,token);if(location.hash==='#atlas'){view='atlas';render();await loadBoard();}}}catch(e){if(e.code==='PLAY_PAUSED')return;notify('저장된 교실에 연결하지 못했어요. 다시 입장하거나 체험할 수 있어요.');}}}
init().catch(e=>{app.innerHTML=`<div class="error-page"><h2>문명정원을 준비하지 못했어요.</h2><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">새로고침</button></div>`;});

dialog.addEventListener('close',()=>{destroyPhotoFaceEditor();setTimeout(showNextHiddenDiscovery,0);});
