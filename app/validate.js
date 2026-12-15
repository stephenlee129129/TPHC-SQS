function optionalText(value, max) {
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.length > max) throw new Error('text');
  return value.trim();
}

function filteredEdits(data, original) {
  const letters = ['A','B','C','D'];
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('format');
  return Object.fromEntries(Object.entries(data).map(([id, q]) => {
    const [role, n] = id.split(':');
    if (id !== `${role}:${Number(n)}` || !Object.hasOwn(original,role) || !original[role][Number(n)-1]) throw new Error('question');
    if (!q || typeof q.question !== 'string' || !q.question.trim() || q.question.length > 600 || !letters.includes(q.correct)) throw new Error('fields');
    const options = Object.fromEntries(letters.map((letter) => {
      const option = q.options?.[letter];
      if (!option || typeof option.text !== 'string' || !option.text.trim() || option.text.length > 350 ||
        typeof option.feedback !== 'string' || !option.feedback.trim() || option.feedback.length > 900) throw new Error('option');
      const audienceReason = optionalText(option.audienceReason, 300);
      return [letter,{text:option.text.trim(),feedback:option.feedback.trim(),...(audienceReason ? {audienceReason} : {})}];
    }));
    if (new Set(Object.values(options).map(o=>o.text)).size !== 4) throw new Error('duplicate');
    const phoneExample = optionalText(q.phoneExample, 650);
    return [id,{question:q.question.trim(),correct:q.correct,options,...(phoneExample ? {phoneExample} : {})}];
  }));
}

export {filteredEdits};
