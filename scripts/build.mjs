import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {bank} from '../app/questions.js';

const names = ['index.html','admin.html','admin-lock.html','labels.js','style.css','questions.js','music.js','phone.js','scenarios.js','current-dialogue.js','game.js','editor.js','validate.js'];
const assets = Object.fromEntries(await Promise.all(names.map(async name=>[name,await readFile(new URL('../app/'+name,import.meta.url),'utf8')])));
const audioFiles = ['background','intro','correct','wrong'];
const audioAssets = Object.fromEntries(await Promise.all(audioFiles.map(async name => {
  const path = '/audio/'+name+'.mp3';
  const bytes = await readFile(new URL('../app'+path,import.meta.url));
  return [path, bytes.toString('base64')];
})));
const photo = await readFile(new URL('../app/quiz-stage.webp',import.meta.url));
const out = new URL('../dist/', import.meta.url);
await mkdir(new URL('server/',out),{recursive:true});
const worker = await readFile(new URL('../worker/index.js', import.meta.url),'utf8');
const source = 'const assets = '+JSON.stringify(assets)+';\nconst audioAssets = '+JSON.stringify(audioAssets)+';\nconst photo = '+JSON.stringify(photo.toString('base64'))+';\nconst original = '+JSON.stringify(bank)+';\n'+
  assets['validate.js'].replace('export {filteredEdits};','')+'\n'+worker;
await writeFile(new URL('server/index.js',out),source);
