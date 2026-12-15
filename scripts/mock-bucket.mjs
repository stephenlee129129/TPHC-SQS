export function mockBucket(initialEdits = null) {
  let value = initialEdits === null ? null : JSON.stringify(initialEdits);
  let revision = 0;
  return {
    async get() {
      if (value === null) return null;
      return {httpEtag:'"'+revision+'"',json:async()=>JSON.parse(value)};
    },
    async put(_key, next, {onlyIf}={}) {
      if (onlyIf.get('If-None-Match')==='*' && value!==null) return null;
      if (onlyIf.has('If-Match') && (value===null || onlyIf.get('If-Match')!=='"'+revision+'"')) return null;
      revision += 1;
      value = next;
      return {httpEtag:'"'+revision+'"'};
    },
  };
}
