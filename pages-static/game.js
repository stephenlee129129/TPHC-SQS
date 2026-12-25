import {bank} from './questions.js';
import {gameTitle, roleLabel} from './labels.js';
import {openPhone} from './phone.js';
import {audienceReason, discussionChecks} from './scenarios.js';
import {concise, situationFor} from './lifeline-dialogue.js';
import {discussionPrompt, drawQuestions, learningSources, modeLabels, questionLabel, shuffled} from './training.js';
import {createScoreImage} from './score-image.js';
import {enableSound, disableSound, ensureBackground, startIntro, playAnswerSound, playLifelineSound, returnToBackground} from './music.js';
async function loadEdits() {
  try {
    const response = await fetch('./question-edits.json', {cache:'no-cache'});
    if (response.ok) return (await response.json()).edits;
  } catch {}
  return {};
}

const scores = [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 750000, 1000000];
const checkpoints = [4, 8, 12];
const icons = ['✚', '▤', '▣', '◇', '✦', '◈'];
const stage = document.querySelector('#stage');
const ladder = document.querySelector('#ladder');
const rules = document.querySelector('#rules');
const leaveDialog = document.querySelector('#leave-dialog');
const formatter = new Intl.NumberFormat('zh-HK');
const format = (value) => formatter.format(value);
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
const icon = '<svg viewBox="0 0 300 300" role="presentation" aria-hidden="true"><circle cx="150" cy="150" r="132" fill="none" stroke="#c3c58c" stroke-opacity=".32" stroke-dasharray="2 7"/><circle cx="150" cy="150" r="114" fill="#213d2d" stroke="#ad9864"/><circle cx="150" cy="150" r="102" fill="none" stroke="#ad9864" stroke-opacity=".42"/><path d="M150 47v206M47 150h206M77 77l146 146M77 223L223 77" stroke="#ad9864" stroke-opacity=".27"/><path d="M150 77l73 73-73 73-73-73z" fill="#254734" stroke="#f5ce78" stroke-width="1.5"/><path d="M150 91l59 59-59 59-59-59z" fill="none" stroke="#f5ce78" stroke-opacity=".52"/><text x="150" y="170" text-anchor="middle" font-size="62" font-weight="800" fill="#f5ce78" font-family="system-ui">16</text><circle cx="150" cy="30" r="4" fill="#f5ce78"/><circle cx="270" cy="150" r="4" fill="#f5ce78"/><circle cx="150" cy="270" r="4" fill="#f5ce78"/><circle cx="30" cy="150" r="4" fill="#f5ce78"/></svg>';

let role = '';
let mode = 'sqs';
let playerName = '';
let screen = 'welcome';
let round;
const current = () => round.questions[round.index];
const safeLevel = () => checkpoints.filter((level) => round.right >= level).at(-1) ?? 0;
const failed = () => round.locked && round.selected !== current().correct;
const endOfRound = () => failed() || round.index === 15;

function renderLadder() {
  ladder.innerHTML = scores.map((score, i) => {
    const level = i + 1;
    const isCurrent = screen === 'game' && round.index === i;
    const completed = (screen === 'game' || screen === 'result') && round.right >= level;
    const checkpoint = checkpoints.includes(level);
    const label = level === 16 ? '終極關' : checkpoint ? '保分關' : '';
    return `<li class="step ${checkpoint?'checkpoint':''} ${isCurrent?'current':''} ${completed?'passed':''} ${level===16?'goal':''}" ${isCurrent?'aria-current="step"':''}><span>${level}</span><span>${label}${completed?' ✓':''}</span><strong>${format(score)}</strong></li>`;
  }).reverse().join('');
}

function welcome() {
  stage.innerHTML = `<section class="card welcome">
    <div class="welcome-copy">
      <h1 id="screen-title" tabindex="-1">${escape(gameTitle)}</h1>
      <button type="button" class="primary" data-action="enter">進入挑戰</button>
    </div>
  </section>`;
  const instructions = rules.querySelector('.rules-copy').cloneNode(true);
  instructions.querySelector('h2').removeAttribute('id');
  stage.querySelector('#screen-title').after(instructions);
}

function setup() {
  stage.innerHTML = `<div class="card hero">
    <div class="hero-copy"><h1 tabindex="-1" id="screen-title">${escape(gameTitle)}</h1><p>揀遊戲模式同職系，逐關挑戰工作情境。答對全部 16 題，贏取 100 萬積分。</p></div>
    <div class="orb">${icon}</div>
  </div>
  <div class="card setup">
    <div class="player-details">
      <div class="player-field">
      <label for="player-name">職員號碼</label>
      <input id="player-name" type="text" maxlength="60" autocomplete="off" value="${escape(playerName)}" placeholder="例如A1234">
      <label for="quiz-mode">遊戲模式</label>
      <select id="quiz-mode">${Object.entries(modeLabels).map(([key, label]) => `<option value="${key}" ${key === mode ? 'selected' : ''}>${label}</option>`).join('')}</select>
      </div>
      <img src="./quiz-stage.webp" alt="電視問答節目現場，參賽者站喺觀眾席前" width="1430" height="1100">
    </div>
    <h2>選擇職系</h2>
    <div class="roles" role="group" aria-label="職系">${Object.keys(bank).map((name,i)=>`<button type="button" class="role" data-action="role" data-value="${escape(name)}" aria-pressed="${name===role}"><span aria-hidden="true" class="role-icon">${icons[i]}</span><span>${escape(roleLabel(name))}</span></button>`).join('')}</div>
    <div class="start-row"><button type="button" class="primary" data-action="start" ${role&&playerName.trim()?'':'disabled'}>開始答題</button>
</div>
  </div>`;
}

function enterGame(withSound = true) {
  if (withSound) enableSound();
  else disableSound();
  screen = 'setup';
  window.scrollTo(0,0);
  render('#screen-title');
}

function feedback(q) {
  const right = round.selected === q.correct;
  return `<section class="feedback" aria-labelledby="feedback-title">
    <h3 tabindex="-1" id="feedback-title">${right?'答啱喇！':`正確答案係 ${q.correct}`}</h3>
    <p class="muted">${questionLabel(q)} · ${escape(q.indicator ?? q.standard)}</p>
    <ol>${Object.entries(q.options).map(([letter, option])=>`<li><b>${letter}　${escape(option.text)}</b> ${letter===q.correct?'<strong>｜正確</strong>':letter===round.selected?'<span>｜你揀嘅答案</span>':''}<p>${escape(option.feedback)}</p></li>`).join('')}</ol>
    ${learningSources[q.mode] ? `<a href="${learningSources[q.mode]}" target="_blank" rel="noopener noreferrer">查閱本類別參考資料</a>` : ''}
  </section>`;
}

function simulateAudience(question, removed) {
  const letters = Object.keys(question.options);
  const wrong = letters.filter(letter => letter !== question.correct && !removed.includes(letter));
  const votes = Object.fromEntries(letters.map(letter=>[letter,0]));
  const tempting = round.crowdOrder.find(letter => wrong.includes(letter));
  const split = wrong.length === 1;
  const confidence = split ? 0.49 + Math.random() * 0.16 : 0.37 + Math.random() * 0.15;
  const temptation = split ? 1 : 0.56 + Math.random() * 0.27;
  const other = wrong.filter(letter => letter !== tempting);
  for (let i = 0; i < 100; i++) {
    const vote = Math.random() < confidence ? question.correct :
      Math.random() < temptation ? tempting : other[Math.floor(Math.random() * other.length)];
    votes[vote] += 1;
  }
  return votes;
}

function audienceResults(question, poll) {
  const [leading, alternate] = Object.keys(poll)
    .filter(letter => !round.removed.includes(letter))
    .sort((a, b) => poll[b] - poll[a]);
  return `<section class="audience" aria-labelledby="audience-title">
    <h2 id="audience-title" tabindex="-1">現場觀眾｜模擬投票</h2>
    <ul>${Object.entries(poll).map(([letter, percent])=>`<li><span>${letter}</span><meter min="0" max="100" value="${percent}" aria-label="選項 ${letter} 得票百分比"></meter><strong>${percent}%</strong></li>`).join('')}</ul>
    ${audienceExchange(question, leading, alternate, poll[leading] === poll[alternate] ? '票數咁接近，我偏向' : '我投咗')}
    <p class="muted">模擬意見，可能估錯。</p>
  </section>`;
}

function opening() {
  stage.innerHTML = `<section class="card opening">
    <p class="kicker">${modeLabels[mode]} · ${escape(roleLabel(role))}</p>
    <h1 id="screen-title" tabindex="-1">挑戰即將開始</h1>
    <p class="muted">第一題準備中…</p>
  </section>`;
}

function audienceComment(speaker, opener, question, letter, reason) {
  const punctuation = /[。！？!?…]$/.test(reason) ? '' : '。';
  return `<div class="phone-bubble"><strong>${speaker}</strong>
    <p>${opener} <b>${letter}</b>「${escape(concise(question.options[letter].text, 45))}」。${escape(reason)}${punctuation}</p>
  </div>`;
}

function audienceExchange(question, first, second, opener) {
  const firstReason = audienceReason(role, question, first);
  const secondReason = audienceReason(role, question, second);
  const reply = secondReason === firstReason
    ? (situationFor(question) ?? discussionPrompt(question) ?? discussionChecks[question.number - 1])
    : secondReason;
  return audienceComment('觀眾阿晴', opener, question, first, firstReason) +
    audienceComment('觀眾阿朗', '我明，但我會考慮', question, second, reply);
}

function crowd(question) {
  const available = round.crowdOrder.filter(letter => !round.removed.includes(letter));
  const first = round.selected || available[0];
  const otherChoices = available.filter(letter => letter !== first);
  const alternate = otherChoices.find(letter => letter !== question.correct) ?? otherChoices[0];
  return `<section class="audience crowd" aria-label="模擬現場觀眾對話">
    <h2>現場觀眾 <span class="muted">模擬討論 · 可能估錯</span></h2>
    ${audienceExchange(question, first, alternate, '我第一眼會考慮')}
  </section>`;
}

function game() {
  const q = current();
  stage.innerHTML = `<div class="card ${round.reveal ? 'question-reveal' : ''}">
    <div class="game-head"><strong>${escape(roleLabel(role))}</strong><span>第 ${round.index+1} / 16 關 · ${format(scores[round.index])} 分</span></div>
    <div class="track" role="progressbar" aria-label="答題進度" aria-valuemin="0" aria-valuemax="16" aria-valuenow="${round.index+1}"><span style="width:${(round.index+1)/16*100}%"></span></div>
    <p class="hint">提示　${questionLabel(q)} · ${escape(q.standard)}</p>
    <h1 class="question" tabindex="-1" id="screen-title">${escape(q.question)}</h1>
    <div class="answers" role="group" aria-label="作答選項">${Object.entries(q.options).map(([letter, option])=>{
      const removed = round.removed.includes(letter);
      const color = round.locked ? (letter===q.correct?'correct':letter===round.selected?'incorrect':'') : '';
      const disabled = round.locked || removed;
      return `<button type="button" class="answer ${color} ${removed&&!round.locked?'removed':''}" data-action="select" data-value="${letter}" aria-pressed="${round.selected===letter}" ${disabled?'disabled':''}><span class="letter">${letter}</span><span>${removed&&!round.locked?'已排除':escape(option.text)}</span></button>`;
    }).join('')}</div>
    ${round.locked?feedback(q):`${round.poll ? '' : crowd(q)}<div class="lifelines" role="group" aria-label="問答錦囊">
      <button type="button" class="quiet" data-action="half" ${round.usedHalf?'disabled':''}>二選一${round.usedHalf?'（已用）':''}</button>
      <button type="button" class="quiet" data-action="audience" ${round.usedAudience?'disabled':''}>問現場觀眾${round.usedAudience?'（已用）':''}</button>
      <button type="button" class="quiet" data-action="phone" ${round.usedPhone?'disabled':''}>打電話問李sir${round.usedPhone?'（已用）':''}</button>
    </div>${round.poll ? audienceResults(q, round.poll) : ''}`}
    <div class="action-row">
      ${round.locked?`<button class="primary" type="button" data-action="next">${endOfRound()?'睇成績':'下一關'}</button>`:`<button class="primary" type="button" data-action="lock" ${round.selected?'':'disabled'}>鎖定答案</button>`}
      <button class="quiet" type="button" data-action="exit">返回職系選擇</button>
    </div>
  </div>`;
}

const timeFormat = new Intl.DateTimeFormat('zh-HK', {
  dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Hong_Kong',
});

function roundScore() {
  const safe = safeLevel();
  return round.right === 16 ? scores.at(-1) : safe ? scores[safe - 1] : 0;
}

async function shareResult(file, status) {
  if (navigator.share && navigator.canShare?.({files:[file]})) {
    try {
      await navigator.share({files:[file]});
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status.textContent = '已開始下載成績圖片，可喺社交程式附上圖片。';
  } catch {
    status.textContent = '暫時未能分享成績圖片，可自行截圖保留。';
  }
}

function result() {
  const safe = safeLevel();
  const full = round.right === 16;
  const total = roundScore();
  const answered = round.attempts.length;
  const states = {right:'答對', wrong:'答錯', pending:'未作答'};
  const scoreLabel = `積分 · ${full?'全數答對':safe?`已通過第 ${safe} 關保分關`:'未達保分關'}`;
  const stats = [['答對', round.right], ['答錯', answered - round.right], ['未作答', 16 - answered]];
  const lifelines = [
    ['二選一', round.usedHalf],
    ['問現場觀眾', round.usedAudience],
    ['打電話問李sir', round.usedPhone],
  ];
  const questions = round.questions.map((q, i) => ({
    label: questionLabel(q),
    number: round.mode === 'mixed' ? i + 1 : q.number,
    state: i >= answered ? 'pending' : round.attempts[i] ? 'right' : 'wrong',
  }));
  const breakdown = round.mode === 'mixed'
    ? Object.entries(modeLabels).filter(([key]) => key !== 'mixed').map(([key, label]) => [
        label, round.questions.filter((q, i) => (q.mode ?? 'sqs') === key && round.attempts[i]).length,
      ])
    : [];
  stage.innerHTML = `<article class="card scorecard" aria-labelledby="screen-title">
    <div class="kicker">${escape(gameTitle)}</div>
    <h1 id="screen-title" tabindex="-1">成績表</h1>
    <dl class="result-details">
      <div><dt>職員號碼</dt><dd>${escape(round.name)}</dd></div>
      <div><dt>職系</dt><dd>${escape(roleLabel(role))}</dd></div>
      <div><dt>遊戲模式</dt><dd>${modeLabels[round.mode]}</dd></div>
      <div><dt>結算時間（香港）</dt><dd>${escape(timeFormat.format(round.finishedAt))}</dd></div>
    </dl>
    <p class="result-number">${format(total)}</p>
    <p class="muted">${scoreLabel}</p>
    <dl class="stats">${stats.map(([label, count]) => `<div><dt>${label}</dt><dd>${count}</dd></div>`).join('')}</dl>
    <h2 class="result-section-title">錦囊紀錄</h2>
    <dl class="stats lifeline-stats">${lifelines.map(([label, used]) => `<div><dt>${label}</dt><dd>${used ? '已使用' : '未使用'}</dd></div>`).join('')}</dl>
    ${breakdown.length ? `<ul class="mode-breakdown" aria-label="各類別答啱題數">${breakdown.map(([label, count]) => `<li>${label}　答啱 ${count} / 4</li>`).join('')}</ul>` : ''}
    <div class="score-legend">${round.mode === 'mixed' ? '逐關結果' : modeLabels[round.mode] + ' 結果（按出題次序）'} <span>✓ 答對　× 答錯　– 未作答</span></div>
    <ol class="score-grid" aria-label="逐題結果">${questions.map(({label, number, state}, i)=>{
      const mark = {right:'✓',wrong:'×',pending:'–'}[state];
      return `<li class="${state}" title="${label}" aria-label="第 ${i+1} 關，${label}，${states[state]}">${number}<b aria-hidden="true">${mark}</b></li>`;
    }).join('')}</ol>
  </article>
  <p class="muted screenshot-note">歡迎截圖保留成績紀錄。</p>
  <div class="action-row">
    <button type="button" class="primary" id="share-score" disabled>分享成績</button>
  </div>
  <p class="muted" id="share-status" role="status"></p>
  <div class="action-row"><button type="button" class="primary" data-action="start">同一職系再玩</button>
    <button type="button" class="quiet" data-action="setup">返回職系選擇</button></div>`;
  const shareButton = document.querySelector('#share-score');
  const status = document.querySelector('#share-status');
  createScoreImage({
    title: gameTitle, mode: modeLabels[round.mode], role: roleLabel(role),
    finished: timeFormat.format(round.finishedAt), score: format(total), scoreLabel,
    stats, lifelines, breakdown, questions,
  }).then(file => {
    if (!file) throw new Error('Score image unavailable');
    shareButton.disabled = false;
    shareButton.addEventListener('click', () => void shareResult(file, status));
  }).catch(() => {
    status.textContent = '暫時未能製作成績圖片，可自行截圖保留。';
  });
}

function render(focus) {
  ({welcome, setup, opening, game, result})[screen]();
  renderLadder();
  if (focus) document.querySelector(focus)?.focus({preventScroll:true});
}

function returnToSetup() {
  returnToBackground();
  screen = 'setup';
  playerName = '';
  window.scrollTo(0,0);
  render('#screen-title');
}

leaveDialog.addEventListener('close', () => {
  if (screen === 'game' && leaveDialog.returnValue === 'leave') returnToSetup();
});

async function start() {
  if (!Object.hasOwn(bank, role) || !playerName.trim()) return;
  const intro = startIntro();
  screen = 'opening';
  window.scrollTo(0,0);
  render('#screen-title');
  const [edits] = await Promise.all([loadEdits(),intro]);
  const questions = drawQuestions(mode, role, edits);
  round = {name:playerName.trim(), mode, questions, attempts:[], index:0, right:0, selected:'',
    locked:false, usedHalf:false, usedAudience:false, usedPhone:false, removed:[], poll:null,
    crowdOrder:shuffled(Object.keys(questions[0].options)), reveal:true};
  screen = 'game';
  window.scrollTo(0,0);
  render('#screen-title');
  round.reveal = false;
}

stage.addEventListener('input', (event) => {
  if (event.target.id !== 'player-name') return;
  playerName = event.target.value;
  stage.querySelector('[data-action="start"]').disabled = !role || !playerName.trim();
});

stage.addEventListener('change', (event) => {
  if (event.target.id === 'quiz-mode') mode = event.target.value;
});

stage.addEventListener('click', (event) => {
  const control = event.target.closest('button[data-action]');
  if (!control || control.disabled) return;
  const { action, value } = control.dataset;
  if (action === 'enter') {
    enterGame();
  } else if (action === 'role') {
    role = value;
    render('[data-action="role"][aria-pressed="true"]');
  } else if (action === 'start') {
    start();
  } else if (action === 'exit') {
    leaveDialog.returnValue = '';
    leaveDialog.showModal();
  } else if (action === 'setup') {
    returnToSetup();
  } else if (action === 'select') {
    round.selected = value;
    render(`[data-action="select"][data-value="${value}"]`);
  } else if (action === 'half') {
    playLifelineSound(action);
    round.usedHalf = true;
    const wrong = Object.keys(current().options).filter((letter) => letter !== current().correct);
    wrong.splice(Math.floor(Math.random()*wrong.length),1);
    round.removed = wrong;
    if (round.poll) round.poll = simulateAudience(current(), round.removed);
    if (wrong.includes(round.selected)) round.selected = '';
    render('[data-action="select"]:not(:disabled)');
  } else if (action === 'audience') {
    playLifelineSound(action);
    round.usedAudience = true;
    round.poll = simulateAudience(current(),round.removed);
    render('#audience-title');
  } else if (action === 'phone') {
    playLifelineSound(action);
    round.usedPhone = true;
    render();
    document.querySelector('.answer:not(:disabled)')?.focus({preventScroll:true});
    openPhone(current(), role, round.removed);
  } else if (action === 'lock') {
    round.locked = true;
    const correct = round.selected === current().correct;
    playAnswerSound(correct);
    round.attempts.push(correct);
    if (correct) round.right += 1;
    render();
    document.querySelector('#feedback-title').focus();
  } else if (action === 'next') {
    void ensureBackground();
    if (endOfRound()) {
      round.finishedAt = new Date();
      screen = 'result';
    }
    else {
      round.index += 1;
      round.selected = '';
      round.locked = false;
      round.removed = [];
      round.poll = null;
      round.crowdOrder = shuffled(Object.keys(current().options));
    }
    window.scrollTo(0,0);
    render('#screen-title');
  }
});

function showRules(needsInteraction = false) {
  rules.querySelector('#rules-close').hidden = needsInteraction;
  rules.querySelector('#rules-entry').hidden = !needsInteraction;
  if (!rules.open) rules.showModal();
  rules.scrollTop = 0;
  rules.querySelector('.rules-game-title').focus({preventScroll:true});
}
document.querySelector('#rules-button').addEventListener('click', () => showRules());
rules.addEventListener('submit', event => {
  const choice = event.submitter?.value;
  if (choice !== 'enter' && choice !== 'silent') return;
  event.preventDefault();
  rules.close();
  enterGame(choice === 'enter');
});
history.scrollRestoration = 'manual';
render('#screen-title');
window.scrollTo(0,0);
enableSound().then(started => {
  if (!started && screen === 'welcome') showRules(true);
});
