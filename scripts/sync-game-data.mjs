import {writeFile} from 'node:fs/promises';
import historical from '../lib/historical-data.mjs';
import {newQuestions} from '../lib/longplay-questions.mjs';
import {ADDITIONAL_QUESTIONS} from '../lib/additional-questions.mjs';
const clientData = {
  eras: historical.eras,
  characters: historical.characters,
  questions: historical.questions.map(({answer, explanation, ...question}) => question),
};
await writeFile(new URL('../public/game/civ-data.mjs', import.meta.url), `// Public learning catalog. Answers and explanations are served after an attempt.\nexport const DATA = ${JSON.stringify(clientData, null, 2)};\nexport default DATA;\n`);
await writeFile(new URL('../public/game/longplay-questions.mjs', import.meta.url), `// Public learning catalog. Answers and explanations stay on the classroom server.\nexport const newQuestions = ${JSON.stringify(newQuestions.map(({answer, explanation, ...question}) => question), null, 2)};\n`);
await writeFile(new URL('../public/game/additional-questions.mjs', import.meta.url), `// Public catalog. Answers and explanations remain on the classroom server.\nexport const ADDITIONAL_QUESTIONS = ${JSON.stringify(ADDITIONAL_QUESTIONS.map(({answer, explanation, ...question}) => question), null, 2)};\n`);
await writeFile(new URL('../public/game/additional-demo-questions.mjs', import.meta.url), `// Only era0 offline demonstration questions expose local answers.\nexport const ADDITIONAL_DEMO_QUESTIONS = ${JSON.stringify(ADDITIONAL_QUESTIONS.filter(q=>q.era===0&&q.learningTrack!=='exploration'),null,2)};\n`);
console.log(`Synced ${clientData.eras.length} eras, ${clientData.questions.length+newQuestions.length+ADDITIONAL_QUESTIONS.length} classroom questions, and ${clientData.characters.length} historical figures. Added offline demo questions are limited to era0.`);
