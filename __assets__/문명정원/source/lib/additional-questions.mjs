// New question identities append to the complete shipped 288-question catalog.
// Never recycle these IDs, even when correcting wording in a future release.
import {ANCIENT_ROWS} from './additional-questions/ancient.mjs';
import {GORYEO_ROWS} from './additional-questions/goryeo.mjs';
import {LATER_ROWS} from './additional-questions/later.mjs';
import {PLAYFUL_ROWS} from './additional-questions/playful.mjs';

const history=[...ANCIENT_ROWS,...GORYEO_ROWS,...LATER_ROWS];
function question(row,no,track){
  const answer=(row.era+no)%4,choices=[...row.others];choices.splice(answer,0,row.correct);
  return {id:`e${row.era}q${no}`,era:row.era,prompt:row.prompt,choices,answer,hint:row.hint,explanation:row.explanation,source:row.source,difficulty:'basic',learningTrack:track,rewardProfile:track==='basic'?'standard':track,questionType:row.questionType};
}
export const ADDITIONAL_QUESTIONS=Array.from({length:8},(_,era)=>{
  const rows=history.filter(row=>row.era===era),playful=PLAYFUL_ROWS.filter(row=>row.era===era);
  if(rows.length!==34||rows.slice(0,16).some(row=>row.questionType!=='recall')||rows.slice(16).some(row=>row.questionType!=='reasoning')||playful.length!==2)throw new Error(`Invalid additional question mix in era ${era}`);
  return [...rows.map((row,i)=>question(row,37+i,i<10||(i>=16&&i<26)?'basic':'exploration')),...playful.map((row,i)=>question(row,71+i,'playful'))];
}).flat();
if(ADDITIONAL_QUESTIONS.length!==288)throw new Error('Additional catalog must contain exactly288 questions.');
