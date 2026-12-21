import {readFileSync} from 'node:fs';
import {createPublicKey, verify} from 'node:crypto';
import assert from 'node:assert/strict';
const read = path => JSON.parse(readFileSync(path,'utf8'));
const p = read('protocol/profile.json');
function run(file, purpose, opposite = false) {
  const {context:c, key, cases} = read(file);
  if (opposite) {
    // Keep the original trusted signing key to isolate profile separation.
    if (purpose === 'WEB_APPLICATION') c.scope.application_id = '00000000-0000-4000-8000-000000000002';
    else delete c.scope.application_id;
  }
  const profile = p.profiles[purpose];
  const ids = ['sub','installation_id','organization_id',...profile.extraIds];
  const publicKey = createPublicKey({key,format:'jwk'});
  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
  const id = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(x);
  const positive = x => Number.isSafeInteger(x) && x > 0;
  const fields = (x, names) => Object.keys(x).length === names.length && names.every(k=>Object.hasOwn(x,k));
  assert(fields(c.scope,['iss','origin',...ids]));
  function decode(x) {
    const b = Buffer.from(x,'base64url');
    assert(x && b.toString('base64url') === x);
    return b;
  }
  function hasDuplicateJsonKeys(json) {
    const stack = [];
    for (let i = 0; i < json.length; i++) {
      const ch = json[i];
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') continue;
      if (ch === '{') { stack.push({type: 'obj', keys: new Set(), expectKey: true}); continue; }
      if (ch === '[') { stack.push({type: 'arr', expectKey: false}); continue; }
      if (ch === '}' || ch === ']') { stack.pop(); continue; }
      if (ch === ',') {
        const top = stack[stack.length - 1];
        if (top && top.type === 'obj') top.expectKey = true;
        continue;
      }
      if (ch === ':') {
        const top = stack[stack.length - 1];
        if (top && top.type === 'obj') top.expectKey = false;
        continue;
      }
      if (ch === '"') {
        const start = i++;
        while (i < json.length) {
          if (json[i] === '\\') { i += 2; continue; }
          if (json[i] === '"') break;
          i++;
        }
        const raw = json.slice(start, i + 1);
        const top = stack[stack.length - 1];
        if (top && top.type === 'obj' && top.expectKey) {
          const decoded = JSON.parse(raw);
          if (top.keys.has(decoded)) return true;
          top.keys.add(decoded);
        }
      }
    }
    return false;
  }
  assert.equal(hasDuplicateJsonKeys('{"a":1,"a":2}'), true);
  assert.equal(hasDuplicateJsonKeys('{"a":{"b":1,"b":2}}'), true);
  assert.equal(hasDuplicateJsonKeys('{"a":1,"b":{"a":2}}'), false);
  function decide({token,now}) {
    const parts = token.split('.');
    assert(parts.length === 3 && token.length <= p.maxTokenBytes);
    const [h,b,s] = parts.map(decode);
    const signature = verify(null,Buffer.from(parts[0]+'.'+parts[1]),publicKey,s);
    if (!signature) return 'signature';
    const hStr = h.toString('utf8');
    if (hasDuplicateJsonKeys(hStr)) return 'header';
    const header = JSON.parse(hStr);
    if (!fields(header,['alg','typ','kid']) || header.alg !== p.header.alg ||
        header.typ !== p.header.typ || header.kid !== key.kid || !id(header.kid)) return 'header';
    const bStr = b.toString('utf8');
    if (hasDuplicateJsonKeys(bStr)) return 'profile';
    const t = JSON.parse(bStr);
    if (!fields(t,[...p.required,...profile.extraIds]) || t.v !== p.version || t.aud !== profile.audience ||
        t.purpose !== purpose || t.binding !== p.binding) return 'profile';
    if (!Object.entries(c.scope).every(([k,v])=>t[k] === v) ||
        ![...ids,'jti'].every(k=>
          typeof t[k] === 'string' && uuid.test(t[k]))) return 'scope';
    if (!positive(t.generation) || t.generation !== c.generation ||
        t.iat < c.lastIat || now < c.lastSeen) return 'rollback';
    if (!p.statuses.includes(t.status) || !id(t.tier) || !Array.isArray(t.features) ||
        t.features.length > 128 || !t.features.every(id) ||
        new Set(t.features).size !== t.features.length) return 'rights';
    if (!['iat','nbf','exp','refresh_after','valid_until','offline_grace_until'].every(k=>positive(t[k])) ||
        t.nbf !== t.iat || t.valid_until <= t.iat ||
        t.exp !== Math.min(t.iat+p.maxLifetimeSeconds,t.valid_until) ||
        t.offline_grace_until !== t.exp ||
        t.refresh_after !== Math.min(t.iat+p.refreshSeconds,t.exp)) return 'window';
    if (now < t.nbf || now >= t.exp) return 'time';
    return now >= t.refresh_after ? 'refresh' : 'allow';
  }
  if (opposite) {
    assert.equal(decide(cases.find(t => t.expected === 'allow')), 'profile');
    return;
  }
  assert(cases.length >= 10 && new Set(cases.map(x=>x.name)).size === cases.length);
  for (const test of cases) assert.equal(decide(test),test.expected,test.name);
  console.log(purpose,cases.length+' domain decisions passed. refresh means valid and due for renewal.');
}
run('vectors/domain.json','WEB_APPLICATION');
run('vectors/platform.json','SELFHOSTED_PLATFORM');
run('vectors/domain.json','SELFHOSTED_PLATFORM',true);
run('vectors/platform.json','WEB_APPLICATION',true);
console.log('Both cross-profile checks passed.');
