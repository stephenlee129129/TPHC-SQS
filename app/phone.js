import {audienceReason, discussionChecks, phoneExample} from './scenarios.js';

const remarks = [
  '等我擺低杯奶茶先。你讀慢啲，我哋逐個拆。',
  '收到！茶餐廳落單可以快，揀答案畀多我兩秒。',
  '聽得好清楚。你唔使嗌大聲，留返啖氣慢慢諗。',
  '等陣，我撳錯咗計數機。好，依家同你睇題。',
];
const analysisOpeners = [
  '四個選項排排坐，逐個過嚟面試。先聽吓佢哋點解令人心動，再睇實際做成點。',
  '有啲答案快到似撳電梯關門掣。等一等，諗埋下一更接棒嗰陣會見到乜。',
  '我將呢題搬返入工作現場先。逐個選項問一句，照佢做，收工前仲有咩要跟？',
];
const dialog = document.querySelector('#phone-dialog');
const reveal = dialog.querySelector('#phone-reveal');
const response = dialog.querySelector('#phone-response');
const revealVerdict = dialog.querySelector('#phone-reveal-verdict');
const verdict = dialog.querySelector('#phone-verdict');

reveal.addEventListener('click', () => {
  response.hidden = false;
  reveal.setAttribute('aria-expanded', 'true');
  dialog.querySelector('#phone-analysis').focus();
});

revealVerdict.addEventListener('click', () => {
  verdict.hidden = false;
  revealVerdict.setAttribute('aria-expanded', 'true');
  dialog.querySelector('#phone-example-label').focus();
});

export function openPhone(question, role) {
  const answer = question.options[question.correct];
  dialog.querySelector('#phone-standard').textContent = `SQS ${question.number} · ${question.standard}`;
  dialog.querySelector('#phone-intro').textContent = `喂，你好！${remarks[(question.number - 1) % remarks.length]}`;
  dialog.querySelector('#phone-analysis').textContent = analysisOpeners[(question.number - 1) % analysisOpeners.length];
  const options = Object.entries(question.options).map(([letter, option]) => {
    const line = document.createElement('li');
    const choice = document.createElement('strong');
    choice.textContent = `${letter}「${option.text}」`;
    const motive = document.createElement('p');
    motive.textContent = audienceReason(role, question, letter);
    const assessment = document.createElement('p');
    assessment.textContent = option.feedback;
    line.append(choice, motive, assessment);
    return line;
  });
  dialog.querySelector('#phone-options').replaceChildren(...options);
  const example = phoneExample(role, question);
  const learner = dialog.querySelector('#phone-followup');
  learner.textContent = example ? '咁如果聽日返工遇到，實際有咩分別？' : '如果我真係遇到題目呢個情況，點判斷邊個做法較好？';
  dialog.querySelector('#phone-example-label').textContent = example ? '工作情境例子（模擬）' : '將答案用返喺工作現場';
  dialog.querySelector('#phone-example').textContent = example ?? `將題目放返落你當更嗰刻，諗吓呢條問題。 ${discussionChecks[question.number - 1]}`;
  dialog.querySelector('#phone-reason').textContent = `我咁揀有個原因。 ${answer.feedback}`;
  dialog.querySelector('#phone-answer').textContent = `好，開估喇。正確答案係 ${question.correct}「${answer.text}」。`;
  response.hidden = true;
  verdict.hidden = true;
  reveal.setAttribute('aria-expanded', 'false');
  revealVerdict.setAttribute('aria-expanded', 'false');
  dialog.showModal();
}
