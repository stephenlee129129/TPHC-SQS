import {bank as sqsBank} from './questions.js';
import {cyberBank} from './common-training.js';
import {nationalBank} from './national-training.js';
import {safetyBank} from './safety-training.js';

export const modeLabels = {
  sqs: 'SQS', safety: '職安健', national: '國安', cyber: '資訊科技安全', mixed: '混合',
};

export const learningSources = {
  safety: 'https://www.labour.gov.hk/tc/public/pdf/oh/MHO.pdf',
  national: 'https://www.hknslannot.gov.hk/tc/',
  cyber: 'https://www.hkcert.org/tc/publications/all-out-anti-phishing',
};

export const editionLabels = {
  frontline: '前線版',
  office: '辦公室版',
};

const editionsByRole = {
  '家居照顧員及復康幹事': 'frontline',
  '廚房廚師及助廚': 'frontline',
  '司機': 'frontline',
  '文職同事': 'office',
  '社工': 'office',
  '護士及醫療專職同事': 'office',
};

export const questionBanks = {
  sqs: sqsBank,
  safety: safetyBank,
  national: nationalBank,
  cyber: cyberBank,
};

export function usesEditions(mode) {
  return mode === 'national' || mode === 'cyber';
}

export function questionEditKey(mode, scope, number) {
  return mode === 'sqs' ? `${scope}:${number}` : `${mode}:${scope}:${number}`;
}

// Old shared edits are copied to both editions when read or imported.
export const questionKeyTargets = Object.fromEntries(
  Object.entries(questionBanks).flatMap(([mode, bank]) => {
    const entries = Object.entries(bank).flatMap(([scope, questions]) => questions.map(question => {
      const key = questionEditKey(mode, scope, question.number);
      return [key, [key]];
    }));
    if (usesEditions(mode)) {
      for (const question of bank.frontline) {
        entries.push([`${mode}:${question.number}`, Object.keys(editionLabels).map(edition =>
          questionEditKey(mode, edition, question.number)
        )]);
      }
    }
    return entries;
  })
);

export function questionsFor(mode, scope, edits) {
  return questionBanks[mode][scope].map(question => ({
    ...question,
    ...(usesEditions(mode) ? {standard: editionLabels[scope]} : {}),
    ...edits[questionEditKey(mode, scope, question.number)],
  }));
}

export function shuffled(items) {
  const order = [...items];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i],order[j]] = [order[j],order[i]];
  }
  return order;
}

export function drawQuestions(mode, role, edits) {
  const draw = category => shuffled(questionsFor(category, usesEditions(category) ? editionsByRole[role] : role, edits));
  if (mode !== 'mixed') return draw(mode);
  return shuffled(Object.keys(questionBanks).flatMap(category => draw(category).slice(0, 4)));
}

export function questionLabel(question) {
  const mode = question.mode ?? 'sqs';
  return `${modeLabels[mode]} ${question.number}`;
}

export function discussionPrompt(question) {
  return {
    safety: '呢個做法點樣控制現場風險？情況一變，仲適唔適用？',
    national: '呢個判斷有冇條文、正式資料或者已核實嘅事實支持？',
    cyber: '如果訊息或者資料有可疑之處，用邊個正式渠道可以核實？',
  }[question.mode];
}
