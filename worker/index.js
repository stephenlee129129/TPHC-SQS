const key = 'sqs-question-edits-v1.json';
const noStore = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const mime = {html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};

function json(data, status=200) {
  return Response.json(data,{status,headers:noStore});
}
function asset(name, content = assets[name]) {
  return new Response(content,{headers:{...noStore,
    'Content-Type':mime[name.split('.').at(-1)],
    'Referrer-Policy':'strict-origin-when-cross-origin',
  }});
}
function isAdmin(request, env) {
  return Boolean(request.headers.get('oai-authenticated-user-id') &&
    env.SQS_ADMIN_EMAIL && request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase() === env.SQS_ADMIN_EMAIL.trim().toLowerCase());
}
const cookieName = '__Host-sqs-admin';
const sessionSeconds = 4 * 60 * 60;
const encode = new TextEncoder();

function matchingPin(value, pin) {
  if (typeof value !== 'string' || !/^[0-9]{4}$/.test(value) || !/^[0-9]{4}$/.test(pin)) return false;
  let difference = 0;
  for (let i = 0; i < 4; i++) difference |= value.charCodeAt(i) ^ pin.charCodeAt(i);
  return difference === 0;
}

async function signingKey(env) {
  return crypto.subtle.importKey('raw',encode.encode(env.SQS_ADMIN_SESSION_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}

function payload(request, env, expires) {
  return encode.encode(JSON.stringify([request.headers.get('oai-authenticated-user-id'),env.SQS_ADMIN_PIN,expires]));
}

async function unlockCookie(request, env) {
  const expires = Math.floor(Date.now()/1000) + sessionSeconds;
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC',await signingKey(env),payload(request,env,expires)));
  const hex = Array.from(signature,byte=>byte.toString(16).padStart(2,'0')).join('');
  return `${cookieName}=${expires}.${hex}; Path=/; Max-Age=${sessionSeconds}; HttpOnly; Secure; SameSite=Strict`;
}

async function hasUnlock(request, env) {
  if (!env.SQS_ADMIN_SESSION_KEY || !env.SQS_ADMIN_PIN) return false;
  const cookies = request.headers.get('Cookie')?.split(';') ?? [];
  const raw = cookies.map(cookie=>cookie.trim()).find(cookie=>cookie.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  const match = raw?.match(/^(\d{1,12})\.([0-9a-f]{64})$/);
  if (!match || Number(match[1]) <= Date.now()/1000) return false;
  const signature = Uint8Array.from(match[2].match(/../g),byte=>parseInt(byte,16));
  return crypto.subtle.verify('HMAC',await signingKey(env),signature,payload(request,env,Number(match[1])));
}

function gate(message = '', status = 200) {
  const notice = message ? `<p class="error" role="alert">${message}</p>` : '';
  return new Response(assets['admin-lock.html'].replace('<!-- lock error -->',notice),{
    status,headers:{...noStore,'Content-Type':mime.html,'Content-Security-Policy':"frame-ancestors 'none'; form-action 'self'"},
  });
}

async function adminPage(request, env, url, admin) {
  if (!admin) {
    if (request.method === 'GET' && !request.headers.get('oai-authenticated-user-id')) {
      return new Response(null,{status:302,headers:{...noStore,Location:'/signin-with-chatgpt?return_to=%2Fadmin'}});
    }
    return new Response('題庫管理只供已獲授權嘅管理員使用。',{status:403,headers:{...noStore,'Content-Type':'text/plain; charset=utf-8'}});
  }
  if (request.method === 'GET' && url.pathname !== '/admin/lock') {
    return await hasUnlock(request,env) ? asset('admin.html') : gate();
  }
  if (request.method !== 'POST') return new Response(null,{status:405});
  if (request.headers.get('Origin') !== url.origin) return new Response(null,{status:403});
  if (url.pathname === '/admin/lock') {
    return new Response(null,{status:303,headers:{...noStore,Location:'/admin','Set-Cookie':`${cookieName}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`}});
  }
  if (!env.SQS_ADMIN_SESSION_KEY || !env.SQS_ADMIN_PIN) return gate('暫時未能解鎖，請稍後再試。',503);
  if (Number(request.headers.get('Content-Length')) > 1024) return gate('請輸入四位數密碼。',400);
  let form;
  try { form = await request.formData(); }
  catch { return gate('請輸入四位數密碼。',400); }
  if (!matchingPin(form.get('pin'),env.SQS_ADMIN_PIN)) {
    await new Promise(resolve=>setTimeout(resolve,350));
    return gate('密碼唔啱，請再試。',403);
  }
  return new Response(null,{status:303,headers:{...noStore,Location:'/admin','Set-Cookie':await unlockCookie(request,env)}});
}

function correctKnownAnswer(edits) {
  const question = edits['護士及醫療專職同事:8'];
  if (question?.correct === 'C' &&
      question.question === '中心註冊護士在為長者提供上門傷口護理及藥物管理服務時，必須嚴格遵守香港相關法例與專業守則。以下哪一項做法符合 SQS 8 的合規要求？' &&
      question.options?.C?.text === '為了節省醫療開支，將已經過期半年的無菌敷料及生理鹽水繼續用於為長者清洗傷口' &&
      question.options?.D?.text === '確保個人專業執業註冊持續有效、嚴格遵照註冊醫生有效處方核對「三核五對」派藥、妥善存備受管制藥物及護理記錄，並遵守醫療廢物管理法例') {
    question.correct = 'D';
  }
  return edits;
}

async function questions(request, env, url, admin) {
  if (request.method !== 'GET' && request.method !== 'PUT') return json({error:'method'},405);
  if (request.method === 'PUT' && (!admin || !await hasUnlock(request,env))) return json({error:'forbidden'},403);
  if (request.method === 'PUT' && request.headers.get('Origin') !== url.origin) return json({error:'origin'},403);
  try {
    if (request.method === 'GET') {
      const object = await env.BUCKET.get(key);
      if (!object) return json({edits:{},revision:'empty'});
      return json({edits:correctKnownAnswer(await object.json()),revision:object.httpEtag});
    }
    if (Number(request.headers.get('Content-Length')) > 2_000_000) return json({error:'size'},413);
    let data, edits;
    try {
      data = await request.json();
      edits = correctKnownAnswer(filteredEdits(data.edits, original));
      if (!/^"[^"\r\n]+"$/.test(data.revision) && data.revision !== 'empty') throw new Error('revision');
    } catch { return json({error:'invalid'},400); }
    const condition = data.revision === 'empty' ? {'If-None-Match':'*'} : {'If-Match':data.revision};
    const result = await env.BUCKET.put(key, JSON.stringify(edits), {
      onlyIf:new Headers(condition), httpMetadata:{contentType:'application/json'}
    });
    if (!result) return json({error:'conflict'},409);
    return json({revision:result.httpEtag});
  } catch {
    return json({error:'storage'},503);
  }
}

function serveAudio(request, data) {
  const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
  const headers = {
    'Content-Type':'audio/mpeg',
    'Accept-Ranges':'bytes',
    'Cache-Control':'public, max-age=3600',
    'X-Content-Type-Options':'nosniff',
    'Content-Length':String(bytes.length),
  };
  if (request.method === 'HEAD') return new Response(null,{headers});
  const range = request.headers.get('Range');
  if (!range) return new Response(bytes,{headers});
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const start = !match ? NaN : match[1] ? Number(match[1]) : Math.max(0,bytes.length-Number(match[2]));
  const end = match?.[1] && match[2] ? Math.min(bytes.length-1,Number(match[2])) : bytes.length-1;
  if (!Number.isSafeInteger(start) || start >= bytes.length || start > end) {
    return new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.length}`}});
  }
  headers['Content-Range'] = `bytes ${start}-${end}/${bytes.length}`;
  headers['Content-Length'] = String(end-start+1);
  return new Response(bytes.subarray(start,end+1),{status:206,headers});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/quiz-stage.webp' && request.method === 'GET') {
      return new Response(Uint8Array.from(atob(photo), char => char.charCodeAt(0)),{
        headers:{...noStore,'Content-Type':'image/webp'},
      });
    }
    const admin = isAdmin(request,env);
    if (Object.hasOwn(audioAssets,path) && ['GET','HEAD'].includes(request.method)) return serveAudio(request,audioAssets[path]);
    if (path === '/api/questions') return questions(request,env,url,admin);
    if (path === '/admin' || path === '/admin/' || path === '/admin/lock') return adminPage(request,env,url,admin);
    if (request.method !== 'GET') return new Response(null,{status:405});
    if (path === '/' || path === '/index.html') {
      const link = admin ? '<a class="quiet" href="/admin">題庫管理</a>' : '';
      return asset('index.html',assets['index.html'].replace('<!-- admin link -->',link));
    }
    const name = path.slice(1);
    if (name.endsWith('.html') || !Object.hasOwn(assets,name)) return new Response(null,{status:404});
    return asset(name);
  },
};
