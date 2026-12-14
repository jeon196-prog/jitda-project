import historicalData from './historical-data.mjs';
import {resources,buildings,skills,rarities} from '../public/game/catalog.mjs';
import {citizens,treasures,citizenNamingNote,treasureCollectionNote,treasureEraNote} from '../public/game/expansion-data.mjs';
import {newQuestions} from './longplay-questions.mjs';
import {treasures as newTreasures} from '../public/game/longplay-treasures.mjs';
import {decorations} from '../public/game/longplay-decor.mjs';
import {treasureArchitectureDefinitions} from '../public/game/treasure-architecture.mjs';
import {signatureBuildings} from '../public/game/signature-buildings.mjs';
import {ADDITIONAL_QUESTIONS} from './additional-questions.mjs';
const allTreasures=[...treasures,...newTreasures];
const allQuestions=[...historicalData.questions,...newQuestions];
// Keep the existing 192-question order stable; new optional questions follow it.
const orderedQuestions=[...allQuestions.filter(q=>q.learningTrack!=='exploration'),...allQuestions.filter(q=>q.learningTrack==='exploration')];
export const DATA={...historicalData,eras:historicalData.eras.map(e=>({...e,requiredCorrect:18})),questions:[...orderedQuestions,...ADDITIONAL_QUESTIONS],characters:[...historicalData.characters,...citizens],resources:{...resources,excavation:{name:'탐사 도장',icon:'🧭'}},buildings:[...buildings,...decorations,...signatureBuildings,...treasureArchitectureDefinitions(allTreasures)],skills,rarities,treasures:allTreasures,citizenNamingNote,treasureCollectionNote,treasureEraNote};
export default DATA;
