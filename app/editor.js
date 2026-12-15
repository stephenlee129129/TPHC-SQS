import {bank as original} from './questions.js';
import {roleLabel} from './labels.js';
import {filteredEdits as validate} from './validate.js';

const bank = structuredClone(original);
const key = 'sqs-care-quiz-edits-v1';
const letters = ['A','B','C','D'];
const roles = Object.keys(original);
const editor = document.querySelector('#editor');
let edits = {};
let dirty = false;
let revision = '';
let saving = false;
const filteredEdits = (data) => validate(data, original);


function apply() {
  for (const role of roles) {
    bank[role] = original[role].map((q) => ({...q,...edits[`${role}:${q.number}`]}));
  }
}

async function save(next) {
  if (saving || !revision) throw new Error('busy');
  saving = true;
  try {
    const response = await fetch('/api/questions', {
      method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({revision,edits:next})
    });
    if (response.status === 403) throw new Error('locked');
    if (response.status === 409) throw new Error('conflict');
    if (!response.ok) throw new Error('write');
    const result = await response.json();
    revision = result.revision;
    edits = next;
    apply();
  } finally {
    saving = false;
  }
}

editor.innerHTML = `<h1 id="editor-title">編輯題目</h1>
  <p class="muted">揀職系同 SQS 題號，核對題幹、選項、正確答案同講解，再撳「儲存並更新題庫」。改寫題目時，可同時補上觀眾點解會揀各選項，以及李sir嘅工作情境例子。</p>
  <form id="editor-form"><fieldset id="editor-controls" disabled>
    <div class="editor-selects"><label>職系<select id="editor-role"></select></label><label>題目<select id="editor-item"></select></label></div>
    <label>題幹<textarea name="question" rows="2" required maxlength="600"></textarea></label>
    <label>正確選項<select name="correct">${letters.map(l=>`<option>${l}</option>`).join('')}</select></label>
    <div class="editor-options">${letters.map(l=>`<fieldset><legend>選項 ${l}</legend><label>文字<textarea name="text-${l}" rows="2" required maxlength="350"></textarea></label><label>答題講解<textarea name="feedback-${l}" rows="2" required maxlength="900"></textarea></label><label>觀眾揀呢項嘅理由（選填）<textarea name="reason-${l}" rows="2" maxlength="300"></textarea></label></fieldset>`).join('')}</div>
    <label>李sir工作情境例子（選填）<textarea name="phoneExample" rows="3" maxlength="650" aria-describedby="example-help"></textarea></label>
    <p class="muted" id="example-help">用模擬情境寫出做法會帶來咩分別。留空時，錦囊會按本題內容提供解說。改題幹、選項或正確答案時，請同步更新相關對話。</p>
    <div class="action-row"><button class="primary" type="submit">儲存並更新題庫</button><button type="button" class="quiet" id="editor-reset">還原本題</button></div>
  </fieldset></form>
  <div class="action-row"><button type="button" class="quiet" id="editor-export" disabled>匯出修改</button><button type="button" class="quiet" id="editor-import" disabled>匯入修改</button><input id="editor-file" type="file" accept=".json,application/json" hidden></div>
  <p><button type="button" class="quiet" id="editor-legacy" hidden>匯入此瀏覽器嘅舊修改</button></p><p id="editor-status" class="muted" role="status"></p>`;
const form = document.querySelector('#editor-form');
const roleSelect = document.querySelector('#editor-role');
const itemSelect = document.querySelector('#editor-item');
const status = document.querySelector('#editor-status');
const fileInput = document.querySelector('#editor-file');
const controls = document.querySelector('#editor-controls');
const legacy = document.querySelector('#editor-legacy');
const exportButton = document.querySelector('#editor-export');
const importButton = document.querySelector('#editor-import');
const busy = (value) => {
  controls.disabled = value;
  exportButton.disabled = value;
  importButton.disabled = value;
  legacy.disabled = value;
};
const reportFailure = (error, message) => {
  if (error.message === 'locked') {
    status.textContent = '管理員工作階段已鎖定。請先記低未儲存嘅修改，再重新開啟管理員頁面。';
    return;
  }
  status.textContent = error.message === 'conflict' ? '有人已更新題庫。請先抄低未儲存嘅修改，再重新開啟本頁。' : message;
};
let currentRole = roles[0];
let currentItem = 1;
for (const role of roles) roleSelect.add(new Option(roleLabel(role),role));

function loadFields(role = currentRole, n = currentItem) {
  currentRole = role;
  currentItem = n;
  roleSelect.value = role;
  itemSelect.replaceChildren(...bank[role].map((q)=>new Option(`SQS ${q.number} · ${q.standard}`,q.number)));
  itemSelect.value = n;
  const q = bank[role][n-1];
  form.elements.question.value = q.question;
  form.elements.correct.value = q.correct;
  form.elements.phoneExample.value = q.phoneExample ?? '';
  for (const letter of letters) {
    form.elements[`text-${letter}`].value = q.options[letter].text;
    form.elements[`feedback-${letter}`].value = q.options[letter].feedback;
    form.elements[`reason-${letter}`].value = q.options[letter].audienceReason ?? '';
  }
  dirty = false;
}
const discard = () => !dirty || window.confirm('放棄未儲存嘅修改？');
function choose() {
  if (!discard()) {
    roleSelect.value = currentRole;
    itemSelect.value = currentItem;
    return;
  }
  const role = roleSelect.value;
  loadFields(role,role === currentRole ? Number(itemSelect.value) : 1);
  status.textContent = '';
}
roleSelect.addEventListener('change', choose);
itemSelect.addEventListener('change', choose);
form.addEventListener('input', (event) => {
  if (event.target !== roleSelect && event.target !== itemSelect) dirty = true;
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const previous = bank[currentRole][currentItem - 1];
  const question = data.get('question').trim();
  const correct = data.get('correct');
  const sameQuestion = question === previous.question && correct === previous.correct;
  const options = Object.fromEntries(letters.map(letter => {
    const text = data.get(`text-${letter}`).trim();
    const feedback = data.get(`feedback-${letter}`).trim();
    const reason = data.get(`reason-${letter}`).trim();
    const oldOption = previous.options[letter];
    const audienceReason = (sameQuestion && text === oldOption.text) || reason !== oldOption.audienceReason ? reason : '';
    return [letter, {text, feedback, audienceReason}];
  }));
  const example = data.get('phoneExample').trim();
  const sameAnswer = sameQuestion && options[correct].text === previous.options[correct].text &&
    options[correct].feedback === previous.options[correct].feedback;
  const phoneExample = sameAnswer || previous.phoneExample !== example ? example : '';
  const id = `${currentRole}:${currentItem}`;
  try {
    const next = filteredEdits({...edits,[id]:{question,correct,options,phoneExample}});
    busy(true);
    await save(next);
    loadFields();
    status.textContent = '共用題庫已更新。';
  } catch (error) {
    reportFailure(error, '儲存失敗。請核對題幹、四個不同選項同講解，或稍後再試。');
  } finally { busy(false); }
});
document.querySelector('#editor-reset').addEventListener('click', async () => {
  if (!Object.hasOwn(edits,`${currentRole}:${currentItem}`) && !dirty) {
    status.textContent = '呢題已經係原版。';
    return;
  }
  if (!window.confirm('將呢題還原做原版？')) return;
  const next = {...edits};
  delete next[`${currentRole}:${currentItem}`];
  try {
    busy(true);
    await save(next);
    loadFields();
    status.textContent = '已還原本題。';
  } catch (error) {
    reportFailure(error, '暫時未能還原，請稍後再試。');
  } finally { busy(false); }
});
document.querySelector('#editor-export').addEventListener('click', () => {
  if (!Object.keys(edits).length) {
    status.textContent = '暫時未有已儲存嘅修改可供匯出。';
    return;
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(edits,null,2)],{type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'SQS題目修改.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  status.textContent = '已匯出已儲存嘅修改。';
});
document.querySelector('#editor-import').addEventListener('click', () => {
  if (discard()) fileInput.click();
});
async function importEdits(data) {
  const imported = filteredEdits(data);
  const count = Object.keys(imported).length;
  if (!count) throw new Error('empty');
  if (!window.confirm(`將 ${count} 條題目嘅修改套用到共用題庫？`)) return;
  busy(true);
  try {
    await save({...edits,...imported});
    loadFields();
    status.textContent = `已更新 ${count} 條題目。`;
  } finally { busy(false); }
}
fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  fileInput.value = '';
  if (!file) return;
  try {
    if (file.size > 1024*1024) throw new Error('size');
    await importEdits(JSON.parse(await file.text()));
  } catch (error) {
    reportFailure(error, '未能匯入。請確認使用由本遊戲匯出嘅 JSON。');
  }
});
legacy.addEventListener('click', async () => {
  if (!discard()) return;
  try {
    await importEdits(JSON.parse(localStorage.getItem(key) ?? '{}'));
  } catch (error) {
    reportFailure(error, '未能匯入瀏覽器嘅舊修改。');
  }
});

try {
  const response = await fetch('/api/questions');
  if (!response.ok) throw new Error('read');
  const result = await response.json();
  edits = filteredEdits(result.edits);
  revision = result.revision;
  apply();
  loadFields();
  busy(false);
  try {
    legacy.hidden = !Object.keys(filteredEdits(JSON.parse(localStorage.getItem(key) ?? '{}'))).length;
  } catch {}
} catch {
  status.textContent = '暫時未能載入共用題庫。請重新開啟本頁再試。';
}
