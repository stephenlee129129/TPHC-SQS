import {audienceReason} from './scenarios.js';
import {concise, lifelineExample} from './lifeline-dialogue.js';
import {questionLabel} from './training.js';

const remarks = [
  '等我放低杯奶茶先。',
  '收到，呢題要睇清楚。',
  '聽到，等我睇一睇。',
  '好，我哋逐個拆。',
];
const dialog = document.querySelector('#phone-dialog');
const reveal = dialog.querySelector('#phone-reveal');
const response = dialog.querySelector('#phone-response');
const analysis = dialog.querySelector('#phone-analysis');

reveal.addEventListener('click', () => {
  response.hidden = false;
  reveal.setAttribute('aria-expanded', 'true');
  analysis.focus();
});

export function openPhone(question, role, removed = []) {
  const {correct, options} = question;
  const wrong = Object.keys(options).filter(letter => letter !== correct && !removed.includes(letter));
  const tempting = wrong[(question.number - 1) % wrong.length];
  dialog.querySelector('#phone-standard').textContent = `${questionLabel(question)} · ${question.standard}`;
  dialog.querySelector('#phone-intro').textContent = `喂，你好！${remarks[(question.number - 1) % remarks.length]}`;
  analysis.textContent = `${tempting} 有人會心動：「${concise(audienceReason(role, question, tempting), 57)}」但逐個睇返就有分別。`;
  const lines = wrong.map(letter => {
    const line = document.createElement('li');
    const choice = document.createElement('strong');
    choice.textContent = `${letter}　`;
    line.append(choice, concise(options[letter].feedback, 62));
    return line;
  });
  dialog.querySelector('#phone-options').replaceChildren(...lines);
  dialog.querySelector('#phone-example').textContent = lifelineExample(question, role);
  dialog.querySelector('#phone-reason').textContent = concise(options[correct].feedback, 82);
  dialog.querySelector('#phone-answer').textContent = `我會揀 ${correct}。`;
  response.hidden = true;
  reveal.setAttribute('aria-expanded', 'false');
  dialog.showModal();
}
