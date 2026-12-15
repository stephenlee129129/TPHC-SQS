import './build.mjs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {bank} from '../app/questions.js';
import {filteredEdits} from '../app/validate.js';
import {mockBucket} from './mock-bucket.mjs';
const {default:worker} = await import('../dist/server/index.js');
const snapshot = JSON.parse(await readFile(new URL('../question-edits.json', import.meta.url), 'utf8'));
const BUCKET = mockBucket(filteredEdits(snapshot, bank));
const portArg = process.argv.indexOf('--port');
const port = Number(portArg >= 0 ? process.argv[portArg + 1] : process.env.PORT || 4173);
createServer(async (incoming, outgoing) => {
  try {
    const headers = new Headers(incoming.headers);
    headers.set('oai-authenticated-user-id','preview-user');
    headers.set('oai-authenticated-user-email',headers.get('x-preview-role')==='staff'?'staff@example.test':'admin@example.test');
    const init = {method:incoming.method,headers};
    if (incoming.method !== 'GET' && incoming.method !== 'HEAD') {
      init.body = incoming;
      init.duplex = 'half';
    }
    const response = await worker.fetch(new Request('http://'+incoming.headers.host+incoming.url,init),{BUCKET,SQS_ADMIN_EMAIL:'admin@example.test',SQS_ADMIN_PIN:'1357',SQS_ADMIN_SESSION_KEY:'preview-only-test-key-not-for-hosting'});
    outgoing.writeHead(response.status,Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    outgoing.writeHead(500).end();
  }
}).listen(port,'127.0.0.1');
