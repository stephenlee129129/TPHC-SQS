import {access, cp, mkdir, rm} from 'node:fs/promises';

const source = new URL('../pages-static/', import.meta.url);
const output = new URL('../dist/pages/', import.meta.url);

await Promise.all([
  access(new URL('index.html', source)),
  access(new URL('question-edits.json', source)),
  access(new URL('audio/', source)),
]);

await mkdir(new URL('../dist/', import.meta.url), {recursive: true});
await rm(output, {recursive: true, force: true});
await cp(source, output, {recursive: true});

console.log('Pages ready in dist/pages');
