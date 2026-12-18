import {readFileSync} from 'node:fs';
import {createPublicKey, verify} from 'node:crypto';
import assert from 'node:assert/strict';
const read = path => JSON.parse(readFileSync(path,'utf8'));
const p = read('protocol/profile.json');
const {context:c, key, cases} = read('vectors/domain.json');
const publicKey = createPublicKey({key,format:'jwk'});
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const id = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(x);
const positive = x => Number.isSafeInteger(x) && x > 0;
const fields = (x, names) => Object.keys(x).sort().join('|') === [...names].sort().join('|');
function decode(x) {
  const b = Buffer.from(x,'base64url');
  assert(x && b.toString('base64url') === x);
  return b;
}
// Fixture-only parser. Production implementations must also reject duplicate JSON keys.
function decide({token,now}) {
  const parts = token.split('.');
  assert(parts.length === 3 && token.length <= p.maxTokenBytes);
  const [h,b,s] = parts.map(decode);
  const signature = verify(null,Buffer.from(parts[0]+'.'+parts[1]),publicKey,s);
  if (!signature) return 'signature';
  const header = JSON.parse(h);
  if (!fields(header,['alg','typ','kid']) || header.alg !== p.header.alg ||
      header.typ !== p.header.typ || header.kid !== key.kid || !id(header.kid)) return 'header';
  const t = JSON.parse(b);
  if (!fields(t,p.required) || t.v !== p.version || t.aud !== p.audience ||
      t.purpose !== p.purpose || t.binding !== p.binding) return 'profile';
  if (!Object.entries(c.scope).every(([k,v])=>t[k] === v) ||
      !['sub','installation_id','organization_id','application_id','jti'].every(k=>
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
assert(cases.length >= 20 && new Set(cases.map(x=>x.name)).size === cases.length);
for (const test of cases) assert.equal(decide(test),test.expected,test.name);
console.log(cases.length+' domain decisions passed. refresh means valid and due for renewal.');
