import {copyFile, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {bank} from '../app/questions.js';
import {filteredEdits} from '../app/validate.js';

const app = new URL('../app/', import.meta.url);
const output = new URL('../dist/pages/', import.meta.url);
const snapshot = JSON.parse(await readFile(new URL('../question-edits.json', import.meta.url), 'utf8'));
const edits = filteredEdits(snapshot, bank);

await rm(output, {recursive: true, force: true});
await mkdir(new URL('audio/', output), {recursive: true});
const assets = [
  'style.css', 'game.js', 'questions.js', 'labels.js', 'music.js', 'phone.js', 'scenarios.js',
  'current-dialogue.js', 'quiz-stage.webp',
  'audio/background.mp3', 'audio/intro.mp3', 'audio/correct.mp3', 'audio/wrong.mp3',
];
const index = (await readFile(new URL('index.html', app), 'utf8'))
  .replace('</head>', '  <meta name="quiz-question-source" content="./question-edits.json">\n</head>')
  .replace('        <!-- admin link -->\n', '');
await Promise.all([
  ...assets.map(name => copyFile(new URL(name, app), new URL(name, output))),
  writeFile(new URL('index.html', output), index),
  writeFile(new URL('question-edits.json', output), JSON.stringify({edits})),
  writeFile(new URL('.nojekyll', output), ''),
]);
console.log(`Pages ready in dist/pages (overrides: ${Object.keys(edits).length}).`);
