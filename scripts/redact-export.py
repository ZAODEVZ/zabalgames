#!/usr/bin/env python3
"""Redact a KV export before it is committed to a PUBLIC repository.

WHY THIS EXISTS
---------------
The nightly backup solved the right problem - Season 1 lived only inside Upstash -
but it committed the whole keyspace to `ZAODEVZ/zabalgames`, which is public. The
first two runs (2026-08-12 01:07:57Z and 01:11:30Z) published 11 entrants' personal
email addresses and 50 per-voter ballots. Neither is public anywhere else, and none
of the addresses are on the `pii-hygiene.md` allowlist.

The export endpoint itself is admin-gated and stays COMPLETE - a restore needs
everything. This script sits between that endpoint and the public commit, so the
artifact in git is the part that is safe to publish.

WHAT IT REMOVES, AND WHY EACH ONE
---------------------------------
  qv:ballots:*            Per-voter ballots. Private by design; the aggregate
                          `qv:tally:*` is kept, so results stay reconstructable.
  zabal:agent:*           The agent auth TOKEN is a key NAME or a value (written at
                          api/submissions.mjs:417, authenticated at api/agent.mjs:71).
                          Currently empty, so this is a latent leak rather than a
                          live one - which is exactly why it must be handled before
                          the first agent registers, not after.
  zabal:profile:nonce:*   Short-lived auth nonces.
  zabal:notif:tokens      Push notification tokens.
  zabal:game:addr         Which handle owns which wallet.
  zabal:clips:addr        The same, for clippers.
  zabal:builds:fid        Which account owns which wallet.
  zabal:joins             The list of people who signed up.
  *:voters:*              Who voted for or liked one item. The counts are kept.
  zabal:present:*, zabal:live:present   Who was on the site on a given day.
  zg:bonfire:*            What people typed into the search box.
  rl:*, zabal:gamenonce:*, zabal:winqueue   Short-lived. A rate-limit key can hold an IP address.

  Wallet addresses that stand alone or sit inside an id, in values, field names and key
  names, replaced in place. Each wallet gets its own number, so two records stay two.
  Cast hashes have the same shape and are public, so `castHash` and the list of cast
  hashes already read are left alone. An address inside a sentence or a link stays: that is text
  the entrant wrote for the public page.

  ...plus every email-shaped string in any remaining value, replaced in place.
  Submission documents carry entrant contact details, so dropping whole keys is
  not enough - the addresses have to come out of the values too.

WHAT THIS COSTS - SAY IT PLAINLY
--------------------------------
The committed backup can no longer restore entrant contact details, wallets, sign-ups,
agent keys, private review notes or individual ballots. It CAN restore every submission, the tallies, the points board, profiles,
clips, comments and the rest of the keyspace. That is the trade: the public copy
reconstructs the season, not the people.

If a complete restore is ever needed, take it from `GET /api/export` directly with
the admin key. That path is unchanged and still returns everything.

HONEST FAILURE
--------------
A redactor that silently passes data through is worse than none, because the commit
looks reviewed. This exits non-zero on any error, and it writes a `redacted` block
into the output recording exactly what it dropped, so the file states its own limits.
"""

import json
import re
import sys

# Whole keys dropped by prefix. Exact-match keys are listed without a trailing colon.
DROP_PREFIXES = (
    "qv:ballots:",
    # Every agent key. `tok:` has the token in its name, `by:` and `byfid:` have it as the value.
    "zabal:agent:",
    "zabal:profile:nonce:",
    # Who owns which wallet, and who signed up. The app shows counts and scores, not these lists.
    "zabal:game:addr",
    "zabal:clips:addr",
    "zabal:builds:fid",
    "zabal:joins",
    # Who was here, what they searched for, and short-lived keys.
    "zabal:present:",
    "zabal:live:present",
    "zg:bonfire:",
    "rl:",
    "zabal:gamenonce:",
    "zabal:winqueue",
    # Referral attribution. Every one of these keys is a social-graph edge - "this handle
    # brought that submitter" - that neither party published, and the whole point of the
    # Season 2 referral design is that it is INVISIBLE. Committing it to a public repo is the
    # opposite. Added 2026-09-08 when the ref started being recorded at submit time.
    "zabal:ref:",
)
DROP_EXACT = ("zabal:notif:tokens",)
# Every "who voted for this" set has this in the middle of its name.
DROP_CONTAINS = (":voters:",)

# DELIBERATELY DUPLICATED - do not refactor these two into one list.
#
# The verification step at the bottom used to check the output against DROP_PREFIXES and
# DROP_EXACT, i.e. against the very constants it was verifying. That made it tautological:
# measured 2026-09-08, deleting the single line "qv:ballots:" from DROP_PREFIXES made this
# script publish every per-voter ballot into this PUBLIC repo, exit 0, and print
# "redacted: 2 keys kept, nothing dropped" - a green run committing the exact data the first
# two backup runs leaked on 2026-08-12.
#
# So the verifier now checks against its own independent list. Editing one list can no longer
# silently defeat the check; you have to edit both, which is friction on purpose. If you are
# deliberately narrowing what gets dropped, do it in both places and say why in the commit.
FORBIDDEN_IN_OUTPUT = (
    "qv:ballots:",
    "zabal:agent:",
    "zabal:game:addr",
    "zabal:joins",
    "zabal:clips:addr",
    "zabal:builds:fid",
    "zabal:present:",
    "zabal:live:present",
    "zg:bonfire:",
    "rl:",
    "zabal:gamenonce:",
    "zabal:winqueue",
    "zabal:profile:nonce:",
    "zabal:notif:tokens",
    "zabal:ref:",
)
FORBIDDEN_ANYWHERE_IN_KEY = re.compile(r":voters:")

# Fields removed wherever they appear inside a value. Submissions are committed whole, so
# dropping keys is not enough. Matched without case, "_" or "-". `reviewNote` is a private
# note to one entrant, and a submission's `wallet` is shown to its owner only.
DROP_FIELDS = ("edittoken", "tokenhash", "reviewnote", "wallet", "sourceeventid", "sourcemessageid")

# The verifier's own rule, kept apart from DROP_FIELDS for the reason given above: any
# field whose name says it is a credential fails the run, including ones added later.
CREDENTIAL_FIELD = re.compile(
    r"(tokens?|tokenhash|secrets?|passwords?|passphrase|nonces?|(api|private|access|auth|admin|signing)keys?|credentials?|jwt|bearer)$"
)
PRIVATE_FIELD = re.compile(r"^(reviewnote|wallet|walletaddress|source(event|message)id)$")

# Lists whose members are data: a handle, a repo, an id. A repo
# called "launch-token" is an ordinary name, not a credential field. The site stores no record
# as a flat list today. A list under any other key IS read as name, value.
DATA_LISTS = (
    "qv:tally:",
    "zabal:activity:",
    "zabal:buildideas:",
    "zabal:buildideavotes:",
    "zabal:builds",
    "zabal:buildvotes:",
    "zabal:clipbounties:",
    "zabal:cliplikes:",
    "zabal:clips:",
    "zabal:commentlikes:",
    "zabal:comments:",
    "zabal:dreamvotes:",
    "zabal:finals:picks",
    "zabal:game:",
    "zabal:intake:",
    "zabal:points:",
    "zabal:pops:",
    "zabal:raffle:",
    "zabal:scores:",
    "zabal:subs:",
)

WALLET = re.compile(r"0[xX][0-9a-fA-F]{40}(?![0-9a-fA-F])")
WALLET_PLACEHOLDER = "[redacted-wallet-%d]"
# These hold cast hashes, which are public and look the same as a wallet.
CAST_HASH_FIELD = "castHash"
CAST_HASH_KEYS = ("zabal:intake:poidh:seen",)


def plain_name(name):
    return re.sub(r"[_-]", "", str(name)).lower()


def as_json(value):
    """The object or list written inside a string, or None. Upstash returns many values this way."""
    if isinstance(value, str) and value.lstrip()[:1] in ("{", "["):
        try:
            inner = json.loads(value)
        except ValueError:
            return None
        return inner if isinstance(inner, (dict, list)) else None
    return None


def is_record_list(key, value):
    """True for a list that has to be read as name, value, name, value."""
    return (
        isinstance(value, list)
        and not key.startswith(DATA_LISTS)
        and len(value) >= 2
        and len(value) % 2 == 0
        and all(isinstance(name, str) and name for name in value[::2])
    )


def private_fields(value):
    """Names of non-empty private fields at any depth, in objects and JSON text."""
    inner = as_json(value)
    if inner is not None:
        return private_fields(inner)
    if isinstance(value, list):
        return set().union(*(private_fields(v) for v in value))
    if not isinstance(value, dict):
        return set()
    named = {
        str(k) for k, v in value.items()
        if v and (CREDENTIAL_FIELD.search(plain_name(k)) or PRIVATE_FIELD.search(plain_name(k)))
    }
    return named.union(*(private_fields(v) for v in value.values()))


def private_fields_in_export(data):
    found = set()
    for key, value in data.items():
        found |= private_fields(value)
        if is_record_list(key, value):
            found |= private_fields([{k: v} for k, v in zip(value[::2], value[1::2])])
    return found


def name_holds_wallet(text):
    """The verifier's own test for a key or field name: an address anywhere in it."""
    return any(len(run) == 42 for run in re.findall(r"0x[0-9a-f]+", text.lower()))


def holds_wallet(text):
    """The same for a value, where an address in a sentence or a link may stay."""
    return len(text.split()) == 1 and "://" not in text and name_holds_wallet(text)


def wallets_left(value, name=None):
    """How many addresses are still there, not counting cast hashes."""
    inner = as_json(value)
    if inner is not None:
        return wallets_left(inner)
    if isinstance(value, str):
        return int(name != CAST_HASH_FIELD and holds_wallet(value))
    if isinstance(value, list):
        return sum(wallets_left(v) for v in value)
    if isinstance(value, dict):
        return sum(name_holds_wallet(str(k)) + wallets_left(v, k) for k, v in value.items())
    return 0


EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
EMAIL_PLACEHOLDER = "[redacted-email-%d]"



def renamed(pairs):
    """A dict from masked names. Two names that became one would lose a record without a word, so that stops the run."""
    pairs = list(pairs)
    out = dict(pairs)
    if len(out) != len(pairs):
        raise SystemExit("redaction failed: two names became the same after masking - refusing to write a backup")
    return out


def scrub_emails(value, counter, numbers):
    """Replace every email address anywhere inside a value. Each one gets its own number."""
    if isinstance(value, str):
        def sub(m):
            counter[0] += 1
            return EMAIL_PLACEHOLDER.replace("%d", str(numbers.setdefault(m.group(0).lower(), len(numbers) + 1)))
        return EMAIL_RE.sub(sub, value)
    if isinstance(value, list):
        return [scrub_emails(v, counter, numbers) for v in value]
    if isinstance(value, dict):
        return renamed((scrub_emails(k, counter, numbers), scrub_emails(v, counter, numbers)) for k, v in value.items())
    return value


def redact(doc):
    data = doc.get("data")
    if not isinstance(data, dict):
        raise SystemExit("export has no data object - refusing to write a backup")

    # A read that failed gives keys with no value, and would replace a good backup with nothing.
    # One in twenty is allowed, because a short-lived key can expire between the scan and the read.
    empty = sum(v in (None, "", [], {}) for v in data.values())
    if empty * 20 > len(data):
        raise SystemExit("%d of %d values in the export are empty - refusing to write a backup" % (empty, len(data)))

    dropped = {}
    kept = {}
    for key, value in data.items():
        if key in DROP_EXACT:
            dropped[key] = dropped.get(key, 0) + 1
            continue
        prefix = next((p for p in DROP_PREFIXES if key.startswith(p)), None) or next(
            (p for p in DROP_CONTAINS if p in key), None)
        if prefix:
            dropped[prefix] = dropped.get(prefix, 0) + 1
            continue
        kept[key] = value

    counter = [0]
    kept = scrub_emails(kept, counter, {})

    # Dropping whole keys is not enough: the referrer handle rides INSIDE each submission
    # value as `ref`, and submissions are committed whole. Strip the field wherever it
    # appears, at any depth, so the backup cannot publish who referred whom.
    refs_dropped = [0]
    fields_dropped = [0]

    wallets_masked = [0]
    numbers = {}

    def drop(name, value, typed_by_entrant=False):
        if name == "ref" and isinstance(value, (str, type(None))):
            refs_dropped[0] += bool(value)
            return True
        plain = plain_name(name)
        # An entrant picks the names inside `fields`, so an odd one is taken out here
        # and does not reach the check at the end, which is for the fields we name ourselves.
        if plain in DROP_FIELDS or (typed_by_entrant and (CREDENTIAL_FIELD.search(plain) or PRIVATE_FIELD.search(plain))):
            fields_dropped[0] += 1
            return True
        return False

    def mask(text, is_name=False):
        if not is_name and (len(text.split()) != 1 or "://" in text):
            return text

        def number(match):
            wallets_masked[0] += 1
            return WALLET_PLACEHOLDER.replace("%d", str(numbers.setdefault(match.group(0).lower(), len(numbers) + 1)))
        return WALLET.sub(number, text)

    def strip(value, name=None):
        inner = as_json(value)
        if inner is not None:
            clean = strip(inner, name)
            # Rewritten only when something was taken out, so other values keep their exact text.
            return value if clean == inner else json.dumps(clean, ensure_ascii=False, separators=(",", ":"))
        if isinstance(value, str):
            return value if name == CAST_HASH_FIELD else mask(value)
        if isinstance(value, dict):
            return renamed((mask(str(k), True), strip(v, k)) for k, v in value.items() if not drop(k, v, name == "fields"))
        if isinstance(value, list):
            return [strip(v) for v in value]
        return value

    def strip_key(key, value):
        if key in CAST_HASH_KEYS:
            return value
        if is_record_list(key, value):
            pairs = zip(value[::2], value[1::2])
            return [x for k, v in pairs if not drop(k, v) for x in (mask(k, True), strip(v, k))]
        return strip(value)

    kept = renamed((mask(k, True), strip_key(k, v)) for k, v in kept.items())

    out = dict(doc)
    out["data"] = kept
    out["count"] = len(kept)
    out["redacted"] = {
        "note": (
            "This repository is public. Per-voter ballots, auth tokens/nonces, wallets and "
            "entrant email addresses are removed before commit. For a complete "
            "restore use GET /api/export with the admin key."
        ),
        "keys_dropped": dropped,
        "keys_kept": len(kept),
        "emails_redacted": counter[0],
        "referrals_stripped": refs_dropped[0],
        "fields_stripped": fields_dropped[0],
        "wallets_masked": wallets_masked[0],
    }
    return out


def main():
    if len(sys.argv) != 3:
        raise SystemExit("usage: redact-export.py <in.json> <out.json>")

    with open(sys.argv[1]) as fh:
        doc = json.load(fh)

    out = redact(doc)

    # Prove the redaction actually worked rather than trusting that it did. A
    # scrubber that quietly no-ops is the failure this whole change is about.
    blob = json.dumps(out["data"])
    leaked = set(EMAIL_RE.findall(blob))
    if leaked:
        raise SystemExit(
            "redaction failed: %d email address(es) survived" % len(leaked)
        )
    # Checked against FORBIDDEN_IN_OUTPUT, never against DROP_PREFIXES/DROP_EXACT - see the
    # comment on that constant. A verifier that shares a list with the thing it verifies
    # passes automatically the moment that list is wrong.
    for key in out["data"]:
        hit = next((f for f in FORBIDDEN_IN_OUTPUT if key == f or key.startswith(f)), None)
        hit = hit or (FORBIDDEN_ANYWHERE_IN_KEY.search(key) and ":voters:")
        if hit:
            raise SystemExit(
                "redaction failed: %s survived (matches forbidden pattern %r). "
                "This repo is PUBLIC - refusing to write the backup." % (key, hit)
            )

    wallets = sum(wallets_left(v) for k, v in out["data"].items() if k not in CAST_HASH_KEYS)
    wallets += sum(name_holds_wallet(k) for k in out["data"])
    wallets += sum(name_holds_wallet(str(n)) for k, v in out["data"].items() if is_record_list(k, v) for n in v[::2])
    if wallets:
        raise SystemExit("redaction failed: %d wallet address(es) survived" % wallets)

    named = sorted(private_fields_in_export(out["data"]))
    if named:
        raise SystemExit("redaction failed: private field(s) survived: %s" % ", ".join(named))

    with open(sys.argv[2], "w") as fh:
        json.dump(out, fh, indent=1, sort_keys=True)

    print(
        "redacted: %d keys kept, %s dropped, %d email(s) scrubbed"
        % (out["redacted"]["keys_kept"], dropped_summary(out), counter_summary(out))
    )


def dropped_summary(out):
    d = out["redacted"]["keys_dropped"]
    return ", ".join("%s x%d" % (k, v) for k, v in sorted(d.items())) or "nothing"


def counter_summary(out):
    return out["redacted"]["emails_redacted"]


if __name__ == "__main__":
    main()
