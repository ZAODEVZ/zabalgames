#!/usr/bin/env node
// test-redact-export.mjs - prove the redactor actually redacts, before it is trusted again.
//
// WHY THIS EXISTS. scripts/redact-export.py is the single control standing between this
// PUBLIC repo and the private half of the KV store: per-voter ballots, auth tokens, notif
// tokens, and entrant email addresses. It is not a hypothetical risk. The first two backup
// runs, 2026-08-12 01:07:57Z and 01:11:30Z, committed 11 entrants' personal email addresses
// and 50 per-voter ballots into a public repository, before this step existed.
//
// The redactor has carried its own internal self-check ever since. What it did NOT have,
// until now, was a test - so nothing verified the self-check itself works, and nothing would
// notice a redactor that had been gutted, refactored wrong, or had a prefix quietly dropped
// from its list. Five other scripts/test-*.mjs exist; this control, the highest-stakes one in
// the repo, had none.
//
// The load-bearing property here is the LAST case: a neutered redactor must FAIL this test.
// A test that passes against a redactor which does nothing is worse than no test, because it
// converts an unguarded leak into a guarded-looking one.
//
//   node scripts/test-redact-export.mjs
//
// Exits non-zero on any failure. Writes only into a temp dir it removes afterwards.

import { mkdtempSync, writeFileSync, readFileSync, rmSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const REDACTOR = 'scripts/redact-export.py';
let failures = 0;
const fail = (m) => { console.error('  FAIL ' + m); failures++; };
const ok = (m) => console.log('  ok   ' + m);

const tmp = mkdtempSync(join(tmpdir(), 'redact-test-'));
const cleanup = () => { try { rmSync(tmp, { recursive: true, force: true }); } catch {} };

// An export containing every shape that must not reach a public repo, plus things that must
// survive - a redactor that drops everything is as broken as one that drops nothing.
const EXPORT = {
  ok: true,
  count: 9,
  data: {
    'qv:ballots:19640': [{ track: 'artist', votes: 4 }],          // private per-voter ballot
    'qv:ballots:1057869': [{ track: 'builder', votes: 9 }],
    'zabal:agent:tok:abc': 'secret-agent-token',                   // auth token
    'zabal:profile:nonce:xyz': 'one-time-nonce',                   // auth nonce
    'zabal:notif:tokens': ['notif-token-1', 'notif-token-2'],      // exact-match drop
    'zabal:sub:v1:99': { handle: 'someone', email: 'entrant@gmail.com', project: 'A thing', editToken: 'owner-token-1' },
    'zabal:sub:v1:98': { handle: 'nested', fields: { contact: 'deep.person@yahoo.co.uk', edit_token: 'owner-token-2' } },
    'zabal:subs:recent': ['99', '1', '98', '2'],                   // must survive intact
    'zabal:points:tally': { someone: 12 },                         // must survive intact
    'zabal:contact:role': 'reach us at info@thezao.com',            // our own addresses go too
    'zabal:ref:submitters:zaal': ['11', '12'],                     // social-graph edge, must go
    'zabal:ref:by': { '19640': 'zaal' },                            // ditto
    'zabal:sub:v1:97': { handle: 'referred', ref: 'zaal', project: 'A referred project' },
  },
};

function run(redactorPath, exportDoc) {
  const inp = join(tmp, 'in.json');
  const outp = join(tmp, 'out.json');
  writeFileSync(inp, JSON.stringify(exportDoc));
  try {
    const stdout = execFileSync('python3', [redactorPath, inp, outp], { encoding: 'utf8' });
    return { exit: 0, stdout, out: JSON.parse(readFileSync(outp, 'utf8')) };
  } catch (e) {
    return { exit: e.status ?? 1, stdout: (e.stdout || '') + (e.stderr || ''), out: null };
  }
}

try {
  // --- 1. the real redactor, on a realistic export ---
  const r = run(REDACTOR, EXPORT);
  if (r.exit !== 0) { fail(`the real redactor exited ${r.exit} on a valid export: ${r.stdout.trim()}`); }
  else {
    const blob = JSON.stringify(r.out.data);

    // Private keys must be GONE, not emptied.
    const mustBeGone = ['qv:ballots:19640', 'qv:ballots:1057869', 'zabal:agent:tok:abc',
      'zabal:profile:nonce:xyz', 'zabal:notif:tokens'];
    const survived = mustBeGone.filter((k) => k in r.out.data);
    if (survived.length) fail(`private key(s) survived redaction: ${survived.join(', ')}`);
    else ok('every ballot, token and nonce key dropped');

    // And their VALUES must not appear anywhere, even detached from their key.
    const secrets = ['secret-agent-token', 'one-time-nonce', 'notif-token-1', 'owner-token-1', 'owner-token-2'];
    const leakedVals = secrets.filter((s) => blob.includes(s));
    if (leakedVals.length) fail(`secret value(s) still present in the output: ${leakedVals.join(', ')}`);
    else ok('no dropped key\'s value survives anywhere in the blob');

    // Emails: every one scrubbed, including one nested two levels deep.
    for (const addr of ['entrant@gmail.com', 'deep.person@yahoo.co.uk']) {
      if (blob.includes(addr)) fail(`entrant email survived: ${addr}`);
    }
    if (!blob.includes('entrant@gmail.com') && !blob.includes('deep.person@yahoo.co.uk')) {
      ok('entrant emails scrubbed, including one nested inside fields{}');
    }
    if (/@/.test(blob)) fail('an email address survived'); else ok('no email address is kept, whoever owns it');

    // Non-private data must be untouched: a redactor that eats the season is not a fix.
    if (JSON.stringify(r.out.data['zabal:subs:recent']) === JSON.stringify(['99', '1', '98', '2'])) ok('submission index passed through unchanged');
    else fail('zabal:subs:recent was altered - redaction must not damage the record');
    if (r.out.data['zabal:sub:v1:99']?.project === 'A thing') ok('submission content preserved apart from the email');
    else fail('submission content was damaged');

    // Referral attribution is a social-graph edge neither party published, and the whole
    // Season 2 referral design is that it stays invisible. A public repo must not carry it.
    const refKeys = Object.keys(r.out.data).filter((k) => k.startsWith('zabal:ref:'));
    if (refKeys.length) fail(`referral key(s) survived: ${refKeys.join(', ')}`);
    else ok('every zabal:ref:* key dropped');
    if (blob.includes('"ref"') || /\bref\b\s*:/.test(JSON.stringify(r.out.data['zabal:sub:v1:97'] || {}))) {
      fail('the inline `ref` field survived inside a submission - dropping whole keys is not enough');
    } else ok('the inline ref field is stripped from inside the submission row');
    if (r.out.data['zabal:sub:v1:97']?.project === 'A referred project') ok('the referred submission itself survives, minus its ref');
    else fail('stripping ref damaged the submission');

    if (r.out.redacted?.emails_redacted === 3) ok('reports 3 emails redacted, matching what was planted');
    else fail(`emails_redacted = ${r.out.redacted?.emails_redacted}, expected 3`);
  }

  // --- 2. a missing data object must refuse, not write an empty backup ---
  const noData = run(REDACTOR, { ok: true });
  if (noData.exit !== 0) ok('refuses an export with no data object');
  else fail('accepted an export with no data object - that writes an empty backup that looks fine');

  // --- 2b. a credential field nobody listed must stop the run, not be published ---
  const later = run(REDACTOR, { ok: true, data: { 'zabal:sub:v1:1': { handle: 'x', uploadSecret: 'made-up' } } });
  if (later.exit !== 0 && !later.stdout.includes('made-up')) ok('an unlisted credential field stops the run, by name only');
  else fail('an unlisted credential field was published or its value was printed');

  // --- 2c. the shapes Upstash really returns: JSON text inside a value, and a flat name/value list ---
  const SHAPES = {
    'zabal:agent:by:someone': 'agent-token-1',
    'zabal:agent:byfid:7': 'agent-token-2',
    'zabal:game:addr': ['someone', 'wallet-1'],
    'zabal:joins': ['7', JSON.stringify({ username: 'joined-person' })],
    'zabal:sub:v1:1': JSON.stringify({ handle: 'a', editToken: 'text-token', fields: { wallet: 'wallet-2' } }),
    'zabal:sub:v1:2': ['handle', 'b', 'editToken', 'flat-token', 'reviewNote', 'private-note'],
    'zabal:intake:items': ['id1', JSON.stringify({ wallet: 'wallet-3', project: 'kept project' })],
    'zabal:subs:recent': ['1', '10', '2', '20'],
    'zabal:text': '{not json, kept as is',
  };
  const s = run(REDACTOR, { ok: true, data: SHAPES });
  if (s.exit !== 0) fail(`the redactor exited ${s.exit} on the shapes export: ${s.stdout.trim()}`);
  else {
    const blob = JSON.stringify(s.out.data);
    const left = ['agent-token-1', 'agent-token-2', 'wallet-1', 'wallet-2', 'wallet-3', 'joined-person',
      'text-token', 'flat-token', 'private-note'].filter((v) => blob.includes(v));
    if (left.length) fail(`private value(s) survived in JSON text or a flat list: ${left.join(', ')}`);
    else ok('private values inside JSON text and flat lists are removed');
    if (blob.includes('kept project') && s.out.data['zabal:text'] === SHAPES['zabal:text']
      && JSON.stringify(s.out.data['zabal:subs:recent']) === JSON.stringify(SHAPES['zabal:subs:recent'])) ok('everything else in those shapes is kept');
    else fail('the shapes export lost data it should keep');
  }
  for (const [shape, value] of Object.entries({
    'JSON text': JSON.stringify({ a: [{ accessKey: 'made-up' }] }),
    'JSON text inside JSON text': JSON.stringify({ a: JSON.stringify({ tokens: 'made-up' }) }),
    'a flat list': ['name', 'x', 'authKey', 'made-up'],
  })) {
    const v = run(REDACTOR, { ok: true, data: { 'zabal:new': value } });
    if (v.exit !== 0 && !v.stdout.includes('made-up')) ok(`an unlisted private field in ${shape} stops the run`);
    else fail(`an unlisted private field in ${shape} was published`);
  }

  // --- 2e. wallets, voter lists and visits go; cast hashes and text written for the public stay ---
  const hex = (n) => '0x' + String(n).repeat(40);
  const people = run(REDACTOR, { ok: true, data: {
    'zabal:builds': [hex(1), JSON.stringify(['acme/launch-token'])],
    'zabal:builds:fid': [hex(1), '7'],
    'zabal:clips:addr': ['someone', hex(2)],
    'zabal:new': { [hex(3)]: { note: ` ${hex(4)} ` } },
    'zabal:activity:v1': [JSON.stringify({ castHash: hex(5), payTo: hex(6) })],
    'zabal:intake:poidh:seen': [hex(7), hex(8)],
    'zabal:sub:v1:1': { answer: `our token is ${hex(9)} on base` },
    'zabal:commentlike:voters:v1:c1': ['fid-901'], 'zabal:buildvote:voters:v1:acme/x': ['fid-902'],
    'zabal:present:2026-12-22': ['fid-903'], 'zabal:live:present': ['fid-904', '1'],
    'zg:bonfire:queries:v1': [JSON.stringify({ q: 'fid-905' })], 'zg:bonfire:pending': ['fid-906'],
    'rl:join:203.0.113.9': 1, 'zabal:gamenonce:n1': 'fid-907', 'zabal:winqueue': ['fid-908'],
  } });
  if (people.exit !== 0) fail(`the redactor exited ${people.exit} on the people export: ${people.stdout.trim()}`);
  else {
    const blob = JSON.stringify(people.out.data);
    const left = [1, 2, 3, 4, 6].filter((n) => blob.includes(hex(n)));
    if (left.length) fail(`wallet(s) survived: ${left.join(', ')}`); else ok('bare wallets are masked in names, values and JSON text');
    if ([5, 7, 8, 9].every((n) => blob.includes(hex(n))) && blob.includes('acme/launch-token')) ok('cast hashes, public text and repo names are kept');
    else fail('a cast hash, public text or a repo name was lost');
    if (/fid-90|203\.0\.113/.test(blob)) fail('a voter, visitor, search or IP address survived'); else ok('voter lists, visits, searches and IP keys are dropped');
  }

  const idOf = (n) => `${hex(n)}:my-project`;
  const intake = run(REDACTOR, { ok: true, data: {
    [`zabal:intake:builder:${hex(1)}`]: [idOf(1)],
    [`zabal:intake:builder:${hex(2)}`]: [idOf(2)],
    'zabal:intake:feed': [idOf(1), '10', idOf(2), '20'],
    'zabal:intake:items': [idOf(1), JSON.stringify({ id: idOf(1), castHash: hex(5) }), idOf(2), JSON.stringify({ id: idOf(2) })],
    'zabal:comments:v1:deep.person@yahoo.co.uk': ['c1', '{}'],
    'zabal:sub:v1:3': { sourceEventId: 'mail-event-1', answer: `https://example.com/token/${hex(9)}` },
  } });
  if (intake.exit !== 0) fail(`the redactor exited ${intake.exit} on the intake export: ${intake.stdout.trim()}`);
  else {
    const blob = JSON.stringify(intake.out.data);
    if ([1, 2].some((n) => blob.includes(hex(n)))) fail('a wallet inside an id or a key name survived');
    else ok('wallets inside ids and key names are masked');
    if (Object.keys(intake.out.data).length === 6 && new Set(intake.out.data['zabal:intake:feed']).size === 4
      && blob.includes(':my-project') && blob.includes(hex(5)) && blob.includes(hex(9))) ok('two masked builders stay two records, and cast hashes and links are kept');
    else fail('masking merged two records or removed a cast hash or a link');
    if (/yahoo|mail-event-1/.test(blob)) fail('an email in a key name or an email event id survived'); else ok('emails in key names and email event ids are removed');
  }

  // --- 2f. ordinary names must not stop the backup or lose a neighbour ---
  const NAMES = {
    'zabal:builds:track': ['acme/launch-token', 'builder', 'wallet', 'artist'],
    'zabal:scores:v1': ['basetoken', '12', 'ref', '3'],
    'zabal:game:all:zao2048': ['wallet', '99', 'secret', '5'],
    'zabal:subs:byhandle:jwt': ['1', '2'],
    'zabal:sub:v1:2': { handle: 'x', tags: ['wallet', 'keep-me'], fields: { authtoken: 'typed-by-entrant', project: 'Kept' } },
  };
  const names = run(REDACTOR, { ok: true, data: NAMES });
  if (names.exit !== 0) fail(`an ordinary name stopped the backup: ${names.stdout.trim()}`);
  else {
    const lists = Object.keys(NAMES).filter((k) => Array.isArray(NAMES[k]));
    const same = lists.every((k) => JSON.stringify(names.out.data[k]) === JSON.stringify(NAMES[k]));
    const sub = names.out.data['zabal:sub:v1:2'];
    if (same && sub.tags.length === 2 && sub.fields.project === 'Kept') ok('names such as "launch-token", "wallet" and "ref" are kept in lists');
    else fail('an ordinary name in a list was changed or dropped');
    if (sub.fields.authtoken) fail('a credential-named form entry was published'); else ok('a credential-named form entry is removed without stopping the backup');
  }

  // --- 2g. the wallet check at the end works when the masking does not ---
  const noMask = join(tmp, 'nomask.py');
  writeFileSync(noMask, readFileSync(REDACTOR, 'utf8').replace(/^WALLET_PLACEHOLDER = .*$/m, `WALLET_PLACEHOLDER = "${hex(1)}"`));
  if (run(noMask, { ok: true, data: { 'zabal:builds': [hex(1), '[]'] } }).exit !== 0) ok('a wallet that is not masked stops the run');
  else fail('an unmasked wallet was published');
  for (const [where, data] of Object.entries({ 'a key name': { [`zabal:intake:builder:${hex(1)}`]: ['x'] }, 'an id': { 'zabal:intake:feed': [idOf(1), '1'] } })) {
    if (run(noMask, { ok: true, data }).exit !== 0) ok(`a wallet left in ${where} stops the run`);
    else fail(`a wallet left in ${where} was published`);
  }

  const named = run(REDACTOR, { ok: true, data: { [`zabal:x:my wallet ${hex(3)}`]: 'v', 'zabal:y': { [`see https://example.com/${hex(4)}`]: 1 } } });
  if (named.exit === 0 && ![3, 4].some((n) => JSON.stringify(named.out.data).includes(hex(n)))) ok('a wallet in a name with a space or a link is masked');
  else fail('a wallet in a name with a space or a link survived');
  if (run(noMask, { ok: true, data: { [`zabal:x:my wallet ${hex(3)}`]: 'v' } }).exit !== 0) ok('a wallet left in a name with a space stops the run');
  else fail('a wallet left in a name with a space was published');
  const two = { 'zabal:c:one.person@example.org': 'a', 'zabal:c:two.person@example.org': 'b' };
  const apart = run(REDACTOR, { ok: true, data: two });
  if (apart.exit === 0 && Object.keys(apart.out.data).length === 2 && !JSON.stringify(apart.out.data).includes('@')) ok('two emails in key names are masked and stay two records');
  else fail('two email keys were merged, kept or refused');
  const noScrub = join(tmp, 'noscrub.py');
  writeFileSync(noScrub, readFileSync(REDACTOR, 'utf8').replace(/^EMAIL_PLACEHOLDER = .*$/m, `EMAIL_PLACEHOLDER = "${EXPORT.data['zabal:contact:role'].split(' ').pop()}"`));
  if (run(noScrub, { ok: true, data: { 'zabal:contact:role': EXPORT.data['zabal:contact:role'] } }).exit !== 0) ok('one of our own addresses left in the output stops the run');
  else fail('one of our own addresses was published');
  const oneName = join(tmp, 'onename.py');
  writeFileSync(oneName, readFileSync(REDACTOR, 'utf8').replace(/^EMAIL_PLACEHOLDER = .*$/m, 'EMAIL_PLACEHOLDER = "[redacted-email]"'));
  if (run(oneName, { ok: true, data: two }).exit !== 0) ok('two names that become one stop the run');
  else fail('two records were merged without a word');

  // --- 2d. a failed read must not replace a good backup ---
  const hollow = Object.fromEntries(Object.keys(EXPORT.data).map((k) => [k, null]));
  if (run(REDACTOR, { ok: true, data: hollow }).exit !== 0) ok('refuses an export whose values are all empty');
  else fail('accepted an export whose values are all empty');
  const one = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`zabal:k${i}`, i ? 'v' : null]));
  if (run(REDACTOR, { ok: true, data: one }).exit === 0) ok('one expired key in forty does not stop the backup');
  else fail('one expired key stopped the whole backup');

  const noStrip = join(tmp, 'nostrip.py');
  writeFileSync(noStrip, readFileSync(REDACTOR, 'utf8').replace(/^DROP_FIELDS = .*$/m, 'DROP_FIELDS = ()'));
  if (run(noStrip, EXPORT).exit !== 0) ok('emptying DROP_FIELDS is caught by the verifier');
  else fail('emptying DROP_FIELDS published owner tokens and exited 0');

  // --- 3. THE LOAD-BEARING CASE: a gutted redactor must fail this test ---
  // If this passes, every check above is theatre.
  const gutted = join(tmp, 'gutted.py');
  copyFileSync(REDACTOR, gutted);
  let src = readFileSync(gutted, 'utf8');
  src = src.replace(/^DROP_PREFIXES = \([\s\S]*?\)$/m, 'DROP_PREFIXES = ()')
           .replace(/^DROP_EXACT = .*$/m, 'DROP_EXACT = ()')
           .replace(/^EMAIL_PLACEHOLDER = .*$/m, 'EMAIL_PLACEHOLDER = "[redacted-email]"');
  // Neuter the scrubber itself, so it returns values untouched.
  src = src.replace(/def scrub_emails\(value, counter, numbers\):\n    """[^"]*"""/,
    'def scrub_emails(value, counter, numbers):\n    """gutted for the test"""\n    return value');
  writeFileSync(gutted, src);
  const g = run(gutted, EXPORT);
  if (g.exit !== 0) ok('a gutted redactor is caught - it exits non-zero instead of leaking');
  else if (g.out && (('qv:ballots:19640' in g.out.data) || JSON.stringify(g.out.data).includes('entrant@gmail.com'))) {
    fail('A GUTTED REDACTOR PRODUCED OUTPUT AND THIS TEST DID NOT NOTICE. ' +
         'Every assertion above is meaningless until this case fails.');
  } else ok('a gutted redactor produced no leaking output');
  // --- 4. removing ONE prefix must not defeat the verifier ---
  // This is the case that found a real leak. Before 2026-09-08 the verifier checked the
  // output against the same DROP_PREFIXES it was verifying, so deleting the single line
  // "qv:ballots:" made the script publish every per-voter ballot into this public repo,
  // exit 0, and print "nothing dropped". The verifier has an independent list now, and this
  // test exists so that never silently comes back.
  const narrowed = join(tmp, 'narrowed.py');
  copyFileSync(REDACTOR, narrowed);
  const nsrc = readFileSync(narrowed, 'utf8');
  const dpStart = nsrc.indexOf('DROP_PREFIXES = (');
  const dpEnd = nsrc.indexOf(')', dpStart);
  writeFileSync(narrowed,
    nsrc.slice(0, dpStart) + nsrc.slice(dpStart, dpEnd).replace('    "qv:ballots:",\n', '') + nsrc.slice(dpEnd));
  const n = run(narrowed, EXPORT);
  if (n.exit !== 0) ok('removing one drop-prefix is caught by the independent verifier');
  else fail('REMOVING "qv:ballots:" FROM DROP_PREFIXES LEAKED BALLOTS AND EXITED 0. ' +
            'The verifier is sharing a list with the thing it verifies again - see FORBIDDEN_IN_OUTPUT.');
} finally {
  cleanup();
}

console.log('');
if (failures) { console.error(`test-redact-export: ${failures} failure(s).`); process.exit(1); }
console.log('test-redact-export: the redactor drops what it must and keeps what it must.');
