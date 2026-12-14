/** Public, optional challenges for a new civilization. These are not hidden missions. */
const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
export const REBIRTH_MONUMENTS = freeze(['lantern', 'banner', 'memorial']);
export const REBIRTH_CHALLENGES = freeze([
  {id:'new-roots',name:'다시 내리는 뿌리',description:'새 나라에서 배움과 집을 다시 쌓아요.',monument:'lantern',monumentName:'기억의 석등',reward:{wood:80,grain:60},goals:[{kind:'basic',target:18,label:'이번 나라의 기본 역사 정답'},{kind:'buildings',target:8,label:'마을에 함께 세운 건물'}]},
  {id:'new-encounters',name:'두 번째 발견의 여행',description:'새 시대에서 인물과 보물을 다시 만나요.',monument:'banner',monumentName:'계승의 현판',reward:{summon:6,excavation:6},goals:[{kind:'era',target:2,label:'통일신라와 발해 도달'},{kind:'characters',target:6,label:'이번 나라에서 만난 인물'},{kind:'treasures',target:6,label:'이번 나라에서 발견한 보물'}]},
  {id:'eight-eras',name:'여덟 시대를 잇는 문명',description:'한 번 더 우리 역사의 긴 길을 완주해요.',monument:'memorial',monumentName:'역사의 기념탑',reward:{wood:150,grain:120},goals:[{kind:'era',target:7,label:'마지막 시대 도달'},{kind:'history',target:144,label:'이번 나라의 서로 다른 역사 정답'},{kind:'finalBasic',target:18,label:'마지막 시대의 기본 역사 정답'}]}
]);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const fail = message => ({ok:false,message});

export function validateRebirthChallengeState(state) {
  if (state?.rebirth === undefined) return {ok:true,errors:[]};
  const b=state?.rebirth,errors=[];
  if (!record(b)) return {ok:false,errors:['계승 도전 기록이 올바르지 않습니다.']};
  for(const [key,known]of [['challengesClaimed',REBIRTH_CHALLENGES.map(x=>x.id)],['monuments',REBIRTH_MONUMENTS]]){
    const values=b[key];
    // Metadata created by early local drafts may lack optional achievement books.
    // Present but malformed books are never silently repaired into another claim.
    if(values!==undefined&&(!Array.isArray(values)||values.length>known.length||new Set(values).size!==values.length||values.some(id=>!known.includes(id))))errors.push('계승 도전·기념 장식 기록이 올바르지 않습니다.');
  }
  return{ok:errors.length===0,errors};
}

export function getRebirthChallenges(state, DATA) {
  const enabled=Number.isSafeInteger(state?.rebirth?.cycle)&&state.rebirth.cycle>0;
  const mastered=new Set((state?.mastered||[]).filter(id=>state.attempts?.[id]?.correct>0));
  const history=(DATA?.questions||[]).filter(q=>q.learningTrack!=='playful'&&mastered.has(q.id));
  const counts={history:history.length,basic:history.filter(q=>(q.learningTrack||'basic')==='basic').length,finalBasic:history.filter(q=>q.era===7&&(q.learningTrack||'basic')==='basic').length,era:state?.era||0,buildings:state?.buildings?.length||0,characters:new Set((state?.characters||[]).map(c=>c.id)).size,treasures:new Set((state?.treasures||[]).map(t=>t.id)).size};
  const valid=validateRebirthChallengeState(state).ok;
  return REBIRTH_CHALLENGES.map(c=>{
    const goals=c.goals.map(g=>({...g,current:counts[g.kind],met:counts[g.kind]>=g.target}));
    const claimed=(state?.rebirth?.challengesClaimed||[]).includes(c.id);
    return{...c,reward:{...c.reward},goals,enabled,claimed,completed:goals.every(g=>g.met),canClaim:enabled&&valid&&!claimed&&goals.every(g=>g.met),monumentOwned:(state?.rebirth?.monuments||[]).includes(c.monument)};
  });
}

/** Trusted transaction hook. Caller supplies the nation; HTTP clients cannot supply rewards. */
export function claimRebirthChallenge(state,{challengeId}={},DATA){
  const challenge=getRebirthChallenges(state,DATA).find(c=>c.id===challengeId);
  if(!challenge?.enabled)return fail('문명을 한 번 계승한 뒤 만나는 도전이에요.');
  if(!validateRebirthChallengeState(state).ok)return fail('계승 도전 기록을 확인해 주세요.');
  if(challenge.claimed)return fail('이번 나라에서 이미 받은 계승 도전 보상이에요.');
  if(!challenge.canClaim)return fail('이번 나라에서 계승 도전의 목표를 먼저 채워 주세요.');
  const resources={...state.resources};
  for(const[key,value]of Object.entries(challenge.reward)){
    const next=(resources[key]||0)+value;
    if(!Number.isSafeInteger(next)||next>1_000_000_000)return fail('재료 보관량을 확인한 뒤 받아 주세요.');
    resources[key]=next;
  }
  state.resources=resources;
  state.rebirth.challengesClaimed=[...(state.rebirth.challengesClaimed||[]),challenge.id];
  state.rebirth.monuments=[...new Set([...(state.rebirth.monuments||[]),challenge.monument])];
  return{ok:true,challengeId,reward:{...challenge.reward},monument:challenge.monument,message:`「${challenge.name}」 달성! ${challenge.monumentName}이 새겨졌어요. 기념 장식은 다음 환생에도 남아요.`};
}
