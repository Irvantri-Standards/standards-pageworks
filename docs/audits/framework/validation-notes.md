# #176 successor contract validation - 0.2.0-pilot candidate

2026-12-09 WITA. Implementation preparation, Risk R2. Base main 3ea7d16f75232de855d2ae8b23ecfb95093f7fcd; branch docs/176-inspection-contract-v02. This section describes actual author-side contract checks, not independent acceptance, #171 implementation or an inspection. Historical notes below remain dated provenance and do not define the successor interface. #168 remains blocked.

## Executed checks and boundaries

- Real Python jsonschema 4.26.0 Draft202012Validator.check_schema on historical and successor schemas: PASS. No substitute evaluator. Empty referencing.Registry; schema permits local fragment refs only.
- Exact historical Git catalog bytes (git show at base) plus current schema and both Pending-only examples: zero structural errors. Catalog Git SHA-256 remains 78c9c08f6a70ec49f8059535c0d15da30da77e8ebcb408733e2bd9922651c3d5, with no catalog diff. Checkout JSON also validates. Catalog IDs/retired lineage and all original example definition snapshots/inventory rationales retained.
- Reconstructed historical 26+4 controls: 30/30 expectations matched. Explicitly migrated successor controls: 30/30 expectations matched, including intentionally tightened revision-one predecessor rejection.
- Additional C2 structural controls: 32/32; actual Plan inline facts, Report and decision fragments tested. Synthetic portable catalog/publication without Pageworks planning/UI/build fields: PASS. Additional finalized/correction/scope-change shapes: 6/6. These fictional approval/result shapes are only in this reproducible in-memory corpus, never saved as actual execution records; the two committed examples remain entirely Pending.
- Python/Node canonical exact bytes and SHA-256: 7/7 matches, including scalar ordering, numeric-looking keys, escapes, decomposed Unicode, array order and safe integer limits. Exact vector bytes/hashes print from the corpus below. This tests emission for prevalidated objects, not a production strict parser.
- Acyclic graph, deliberate report/final, scope/approval and result/candidate cycles, domain separation, scope isolation and final self-field exclusion: 10/10. This is a contract dependency control, not proof of real material authenticity or an implemented resolver.
- npm run check: exit 0, typecheck, 207/207 tests, production build and static checks PASS on existing dependencies. No package installation/pin change. Required remote verify/e2e are not run until an authorized PR push; docs-only E2E early exit is not browser/PDF inspection.

Schema SHA-256 for this candidate file: 192139a8128d24fa2e4e5fddf428eb84a75f198f4b6cac6ee3e06fa309558c45 (exact file bytes, not a canonical JSON hash). Pageworks example exact bytes SHA-256 4bf91fa0fa6699eb6a432047d94108f418d4a952e09c975d8a3ba974d8253de3; publication f25fdde48f1256e2c875e639fa02e9d4afa56351002281aed9288f8fcf281ac0. Independent review must confirm final Git blob identities and hashes at exact submitted head; never hash this note into itself.

## PR 177 independent review corrections

The [Gemini (Task) independent review](https://github.com/Irvantri-Standards/standards-pageworks/pull/177#issuecomment-7542048962) at f29dfc9aea34f477ab457b7f100fb57b77874f38 recommended Changes Required. Its independent reproduction confirmed historical/successor 26+4, 32 extra structural controls, portable support, six lifecycle/correction shapes, seven canonical vectors and ten digest controls; exact-head verify/e2e/Workers Builds succeeded. That review is not acceptance of this revised head.

FR-177-02: Draft now structurally forbids scopeDigest, approvalRef, frozenRef and correctionOf, execution attempts and Pass/Fail/Blocked. Ordinary drafts allow proposed Pending/N/A with zero attempts; exampleOnly=true requires draft, Pending-only, zero attempts. Existing revision rules mean draft is revision 1; corrective working snapshots use frozen mode with verified history. The saved examples remain unchanged.

FR-177-03: Removed result-v1 from attestation targetType and added explicit schema bindings for every decision: freeze/scope-change/override/exclusion/applicability -> freeze-v1; attempt-selection/attempt-correction/finding-closure/waiver/accepted-risk/protected-authorization -> decision-v1; candidate-review/candidate-approval/report-review -> candidate-v1. No digest projection algorithm or trust rule changed.

Actual author rerun: 71/71 review regression controls PASS; historical/successor 26+4, 32 additional structure controls, portable support, six lifecycle shapes, seven cross-runtime canonical vectors and ten dependency controls still PASS. npm run check exit 0 (207 tests, typecheck/build/static).

The corpus reproduces reviewer probes A/B/C as structurally accepted at f29dfc9, then asserts rejection on the revised schema; it also tests ordinary draft Pending/N/A positives, example N/A and executed draft negatives, each forbidden baseline field, non-draft example negatives and all 14 decisions against all four old target types (14 valid/42 invalid matrix cases). This is author-side remediation evidence; targeted independent re-review at the new exact head remains required. FR-177-01 platform registration/attribution remains open and is handled separately from #176; no AGENTS/ADR edits here. Nonblocking semantic observations remain #171 acceptance requirements.

## Execution environment and dependency provenance

Actual pre-provisioned runtime: Windows, Python 3.13.17 (64e080d), Node v26.14.0, npm 11.21.3; repository pin bun@1.4.5 unavailable. Installed Python set: jsonschema==4.26.0, attrs==26.1.0, jsonschema-specifications==2025.9.1, referencing==0.37.0, rpds-py==2026.9.1. pip 26.2.2 reports no broken requirements. No installation, downloaded package, dependency lock or repository runtime pin was added. Local Node differs from CI Node 22; CI uses pinned Bun frozen install and remains required.

Installed distributions say installer=pip with no direct_url.json. Installed RECORD SHA-256 entries checked with zero mismatches: jsonschema 45, attrs 35, jsonschema-specifications 28, referencing 19, rpds-py 9. This proves local metadata consistency only; it does not authenticate publisher, original wheel, provisioning chain or supply a portable lock. Source/wheel provenance and reproducible reinstall are not established. These are observed exact versions, not Owner-approved tooling pins. For #171, separately approve the complete runtime/dependency provenance and reproducible supply approach before implementation; installation or repository pin changes require separate authorization. #176 can run its documented contract checks with these existing tools, with this limitation explicit.

## Historical 26+4 migration map

Controls 1-26 preserve their accepted structural intent. Byte refs replace strings; scopeDigest/approvalRef replace separate planDigest/definitionDigest (the latter now live in exact typed refs). Execution/result/blocker move into stable attempts with explicit selection and baseline. Evidence sha256/immutable-commit modes become typed byte references; unavailable/unverified evidence is not an executed-evidence representation, while actual trust/access remains semantic. Legacy evidence commit references migrate to git-file with full commit AND exact bytes, rather than pretending a commit ID hashes a log.

| Control | Successor representation / expected structural result |
| --- | --- |
| 01 Draft Pageworks / 02 portable publication | 0.2 draft examples, Pending-only / valid. |
| 03 Frozen repository UI | Actual build object and fixture pins / valid shape. |
| 04 UI missing build / 05 UI flags false missing build | Missing build still invalid. |
| 06 SHA without URL | Incomplete build object invalid. |
| 07 Deployment-only technical requiresBuild | Missing build invalid. |
| 08 Portable publication | No UI/build fields required / valid shape. |
| 09 Empty fixture pins | Real source corpus still required at freeze / invalid. |
| 10 exampleOnly freeze / 11 retired row | Invalid. |
| 12 Pass / 13 Fail | Selected execution attempt with evidence; Fail has finding/issue / valid shape only. |
| 14 Unverified / 15 unavailable evidence | Invalid byte-identity/classification representation; actual missing verification also returns 3 semantically. |
| 16 Immutable Git evidence / 17 absent full commit | git-file with commit/path/bytes valid; missing commit invalid. |
| 18 Pending / 19 Blocked / 20 N/A with execution | Invalid execution/disposition shape. Blocked uses prerequisite attempt. |
| 21 Valid Blocked | Selected prerequisite with owner/retry, no execution/result / valid. |
| 22 Executed UI missing actual build / 23 execution with blocker | Invalid. |
| 24 Draft finalization / 25 finalized missing attestations | Invalid. |
| 26 revision2 missing predecessor | Invalid. |
| 27 Unrelated nonempty fixture / 28 different actual build | Still structurally valid; #171 semantic matching must reject (2). |
| 29 Calendar-impossible timestamp | Regex-only structural pass retained; #171 real-instant parser must reject (2). No FormatChecker assertion is claimed. |
| 30 revision1 with predecessor | Historical accepts; successor explicitly rejects structurally. |

Additional C2 structural controls cover unknown versions/catalog format/tag/field; untyped/absent refs/digest; applicability/fixture variant; invalid attempt kind/outcome/selection/baseline; correction reason/review; integer bound; unapproved override shape; scope change requirements; N/A contradiction; context mismatch; grade (G03 Measured/Judgment only); Fail trace; prerequisite owner; Plan self-ref prohibition; Report result binding/cycle fields; decision actor. Shape-valid receipt is still not authenticated approval.

## #171 semantic acceptance specification (not executed tooling)

Use synthetic clearly labelled material and independently established test trust configuration; each positive must genuinely supply verified facts for its declared mode, not placeholders. Negative proof contradictions return 2, unavailable proof 3, configuration failure 4. No production data/credentials or network evidence retrieval. Renderer repeats validation itself. Test every SV and C2 pair; this contract does not require a #171 implementation to merge.

| ID | Required positive and negative controls |
| --- | --- |
| SV-01 identity | Distinct IDs, exact catalog refs and reciprocal inventory links; duplicate group/definition/inventory/run/fixture/attempt IDs, duplicate context under fresh ID, broken backlinks reject. |
| SV-02 definitions | Exact full base snapshot and retired-to-active lineage; deleted/reused IDs, cycles/missing active leaves, retired/needs-expansion run rows, altered expectation/method and suppressed build provenance reject. |
| SV-03 scope | Actual approved Plan facts and all individual scope/override/N/A/exclusion decisions, fixed denominator; changed context/fixture/role/applicability/unsupported omission reject, new verified scope revision/reset trace accepts. |
| SV-04 provenance | Approved actual criteria, exact subject/manifest/build/fixture identities and calendar instants; unequal bytes/SHA/URL/fixture set, wrong provenance/time/criteria status reject. Publication/source-only corpus works without UI/build. |
| SV-05 authorization | Actual independent reviewer and Owner authority at decision time, exact decision target; unknown trust root/authority 3, contradictory roles/unauthorized actor 2; shared login alone proves nothing. |
| SV-06 execution/evidence | Matching actual synthetic bytes and row/attempt/criterion trace; tamper 2, absent access/material 3, path traversal/symlink escape 2, unexecuted assertion never Pass; Judgment cannot solely support Blocking. |
| SV-07 history | Immutable baseline, append-only working history, immediate finalized predecessor and reviewed correction; mutation/deletion/reuse/reorder, wrong run/skipped revision/cycle/fork/wrong prior digest reject; unavailable authoritative head 3. |
| SV-08 canonical | Cross-runtime exact bytes/hashes, insertion order invariance/array sensitivity, scalar ordering/numeric keys/escaping/normalization, safe integer limits, self-field exclusion distinct from full-file SHA. Reject duplicate/escape-equivalent keys, BOM/invalid UTF-8/surrogate/-0/fraction/exponent/nonfinite; bound nested size/depth. |
| SV-09 metrics | P=2 F=1 B=1 U=2 N=2 -> A=6 R=8, completeness 3/6=50.0%, pass 2/3=66.7%, unverified 3/6=50.0%, N/A 2/8=25.0%; all Pending, all N/A, empty strata, exact half-up ties and zero denominators. Inventory/criticality/effective mandatory separate; no excluded/retired seeds counted executed. |
| SV-10 render | Exact columns/sort/LF/hash; repeated identical input byte-identical across clock/locale, hostile Markdown/HTML/URL/control content safely encoded/redacted, no input mutation/overwrite. Failed 2/3 finalized inputs produce no successful view. |
| SV-11 portability | Actual source-only technical corpus and publication-specific catalog/artifact without UI/build/Pageworks pins; illustrative-only example freeze reject. |
| SV-12 report | Exact Report bytes/facts/narrative consistency review and actual findings/decisions, E3 assurance and G03 recommendation comparison; wrong finding/closure/status/recommendation reject; missing proof 3. No inferred release/waiver/closure. |

| ID | Required control and expected outcome |
| --- | --- |
| C2-01 | Verified Plan/scope/actor exact binding 0; one Plan byte changed 2. |
| C2-02 | Same text/login/URL without authenticated authority 3. |
| C2-03 | Exactly one facts block 0; duplicate/malformed/contradictory selected scope 2. |
| C2-04 | Append matching real execution with unchanged freeze projection 0; changed context 2. |
| C2-05 | New prerequisite-to-execution attempt valid; Blocked-to-N/A or duplicate host/context under new row ID 2. |
| C2-06 | New approved scopeRevision/baseline with prior history and affected resets 0; missing authorization 3; erased prior attempts 2. |
| C2-07 | Exact immediate registered finalized predecessor 0; rev1 pointer/wrong run/skip/cycle/fork 2; unavailable history 3. |
| C2-08 | U+E000/U+1F600/numeric keys scalar-order equality; reversed array changes digest; wrong declared digest 2. |
| C2-09 | Reject duplicate/escape-equivalent key, -0, 1e0, 1.0, 9007199254740992, lone surrogate, NaN, BOM, invalid UTF-8 and bounded nested malformed values with 2. |
| C2-10 | Exact active base + individually approved flag override 0; unauthorized/retired/suppressed required provenance 2, absent proof 3. |
| C2-11 | Actual portable catalog/artifact/fixture corpus 0 without UI/build; illustrative-only freeze 2. |
| C2-12 | Correct bytes but missing independently verified access 3; byte tamper 2; remote reference without local material 3. |
| C2-13 | Exact SV-09 fractions, rounding and separate strata/inventory; no percentage release threshold. |
| C2-14 | Report Proceed with open Critical finding 2; valid report binding does not authorize release. |
| C2-15 | Identical validated input twice gives identical safe output; no secret/error echo; unsafe public refs 2. |
| C2-16 | Historical blob at actual old pin verifies; frozen inventory silently substituted for new subject 2, actual subject unavailable 3. |

Additional semantic controls: reject correction change pointers to Report/post-result/self fields and overlapping/incomplete before-after traces; indirect digest/reference cycles; fake self-verified receipt or trust config; same-owner retrieval mislabelled independent; authority expired at decision time; finding waiver/closure/Accepted Risk without actual authorized evidence; unapproved Qualified gaps; aborted assertions in shared evidence; pending failure hidden by later selection; retention prerequisites unavailable; correction addition/deletion vs null. Run positive/negative calendar leap-day/offset chronology and approved assessmentTime comparisons. Parser/resource/diagnostic-redaction/atomic-output tests belong to #171, not this structural harness.

## Reproducing contract checks without new repository scripts

From repository root in an already provisioned environment with the observed Python/jsonschema set and Node, extract the single marked corpus below to an external temporary .py file and run it. For example in PowerShell (no install):

```powershell
$notes = Get-Content -Raw -Encoding utf8 docs/audits/framework/validation-notes.md
$corpus = [regex]::Match($notes, '(?s)<!-- contract176-corpus -->\s*```python\s*(.*?)\s*```\s*<!-- /contract176-corpus -->').Groups[1].Value
if (-not $corpus) { throw 'Missing contract corpus' }
$probeFile = Join-Path ([System.IO.Path]::GetTempPath()) 'verify-contract176.py'
[System.IO.File]::WriteAllText($probeFile, $corpus, [System.Text.UTF8Encoding]::new($false))
python $probeFile
```

The harness imports the real standard validator; it never substitutes an evaluator. It retrieves historical inputs from the local Git object database, reads the exact current candidate files, performs no network request/install and writes no run results. Its simple canonical emission functions test prevalidated vectors only; production strict parsing/semantics/resolution/rendering remain separately gated #171 work.

<!-- contract176-corpus -->
```python
"""Ephemeral #176 contract controls; not the #171 semantic validator."""
import copy, hashlib, json, pathlib, re, subprocess, importlib.metadata as metadata
from jsonschema import Draft202012Validator
from referencing import Registry

P=pathlib.Path('docs/audits/framework'); BASE='3ea7d16f75232de855d2ae8b23ecfb95093f7fcd'
def gitfile(name): return subprocess.check_output(['git','show',f'{BASE}:docs/audits/framework/{name}'])
def read(name): return json.loads((P/name).read_bytes())
def clone(x): return copy.deepcopy(x)
def put(x,path,value):
 for k in path[:-1]: x=x[k]
 x[path[-1]]=value
def drop(x,path):
 for k in path[:-1]: x=x[k]
 del x[path[-1]]
def canon(x): return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode('utf-8')
def digest(x): return hashlib.sha256(canon(x)).hexdigest()
def envelope(t,p): return {'profile':'pilot-canonical-v1','projectionType':t,'payload':p}
H='a'*64; G='b'*40
def art(name='synthetic'): return {'kind':'artifact','namespace':'synthetic','revision':'immutable-v1','objectId':name,'sha256':H}
def att(name='decision'): return {'kind':'attestation','namespace':'synthetic','revision':'immutable-v1','objectId':name,'sha256':H}
BUILD={'sourceRef':art('subject'),'manifestRef':art('manifest'),'buildSha':G,'url':'https://example.invalid/synthetic'}
FIX={'id':'synthetic-corpus','variant':'v1','reference':art('corpus')}

schema=read('ledger.schema.json');old=json.loads(gitfile('ledger.schema.json'))
for s in [schema,old]: Draft202012Validator.check_schema(s)
# Empty registry prevents automatic retrieval. Only local fragment references are used.
V=Draft202012Validator(schema,registry=Registry()); O=Draft202012Validator(old,registry=Registry())
assert all(not list(V.iter_errors(read(n))) for n in ['coverage-definitions.json','example-pageworks-ledger.json','example-publication-ledger.json'])
catalog_bytes=gitfile('coverage-definitions.json');catalog=json.loads(catalog_bytes)
assert not list(V.iter_errors(catalog))
assert hashlib.sha256(catalog_bytes).hexdigest()=='78c9c08f6a70ec49f8059535c0d15da30da77e8ebcb408733e2bd9922651c3d5'
assert subprocess.check_output(['git','diff','--','docs/audits/framework/coverage-definitions.json'])==b''
for name in ['example-pageworks-ledger.json','example-publication-ledger.json']:
 x=read(name);assert x['exampleOnly'] and x['state']=='draft'
 assert all(r['disposition']=='Pending' and r['attempts']==[] for r in x['rows'])
 oldx=json.loads(gitfile(name)); assert [r['definition'] for r in x['rows']]==[r['definition'] for r in oldx['rows']]
 assert [i['rationale'] for i in x['inventory']]==[i['rationale'] for i in oldx['inventory']]
print('Metaschemas=2; exact Git catalog/current checkout examples=3; preserved catalog/definitions/rationales=PASS')

def frozen(v2,publication=False):
 x=clone(read('example-publication-ledger.json' if publication else 'example-pageworks-ledger.json') if v2 else json.loads(gitfile('example-publication-ledger.json' if publication else 'example-pageworks-ledger.json')))
 x.update(state='frozen',exampleOnly=False)
 if v2:
  x.update(scopeDigest=H,approvalRef=att(),fixturePins=[clone(FIX)])
  if not publication:x['pins']['build']=clone(BUILD)
 else:
  x.update(planDigest=H,definitionDigest=H,approvalRef='synthetic-approval',fixturePins=[{'id':'synthetic-corpus','reference':'synthetic','sha256':H}])
  if not publication:x['pins'].update(buildSha=G,buildUrl=BUILD['url'])
 return x

def executed(v2,fail=False):
 x=frozen(v2);i=next(i for i,r in enumerate(x['rows']) if r['definition']['contextKind']=='ui');x['rows'].insert(0,x['rows'].pop(i));r=x['rows'][0];r['disposition']='Fail' if fail else 'Pass'
 if v2:
  x['frozenRef']=art('baseline')
  ev={'id':'EV1','reference':art('evidence'),'classification':'public-sanitized','sanitization':'synthetic','retention':'synthetic','trace':{'rowId':r['id'],'attemptId':'A1','criterionRef':art('criterion'),'fixtureIds':[FIX['id']]}}
  result={'expected':'synthetic','actual':'synthetic','measurement':'synthetic','grade':'Measured','reproduction':'synthetic','evidence':[ev],'findingIds':['F1'] if fail else [],'issueRefs':[art('issue')] if fail else []}
  execution={'subjectRef':art('subject'),'executorId':'synthetic','tool':'synthetic','toolVersion':'1','timestamp':'2026-12-09T01:00:00Z','fixturePins':[clone(FIX)],'build':clone(BUILD)}
  r.update(attempts=[{'id':'A1','kind':'execution','recordedAt':'2026-12-09T01:00:00Z','outcome':r['disposition'],'execution':execution,'result':result}],currentAttemptId='A1')
 else:
  ev={'id':'EV1','kind':'log','reference':'synthetic','integrity':'sha256','digest':H,'access':'public-sanitized','retention':'synthetic','sanitization':'synthetic'}
  r['execution']={'subjectRef':'synthetic','tool':'synthetic','toolVersion':'1','timestamp':'2026-12-09T01:00:00Z','executor':'synthetic','fixtureIds':[FIX['id']],'buildSha':G,'url':BUILD['url']}
  r['result']={'expected':'synthetic','actual':'synthetic','measurement':'synthetic','grade':'Measured','reproduction':'synthetic','evidence':[ev]}
  if fail:r['result']['findingId']='F1';r['issueId']='synthetic'
 return x

def blocked(v2):
 x=frozen(v2);r=x['rows'][0];r['disposition']='Blocked'
 b={'prerequisite':'synthetic','retryCondition':'synthetic'}
 if v2:
  x['frozenRef']=art('baseline');b['ownerId']='synthetic';r.update(currentAttemptId='B1',attempts=[{'id':'B1','kind':'prerequisite','recordedAt':'2026-12-09T01:00:00Z','outcome':'Blocked','blocker':b}])
 else:b['owner']='synthetic';r.update(blocker=b,rationale='synthetic')
 return x

def structural_vectors(v2):
 tests=[]
 def add(n,x,expected):tests.append((n,x,expected))
 def mutation(n,x,path,value=None,remove=False,expected=False):
  x=clone(x);(drop(x,path) if remove else put(x,path,value));add(n,x,expected)
 f=frozen(v2);pub=frozen(v2,True);e=executed(v2);fail=executed(v2,True);b=blocked(v2)
 buildpath=['pins','build'] if v2 else ['pins','buildSha']
 def nobuild(x):
  x=clone(x)
  if v2:del x['pins']['build']
  else:x['pins'].pop('buildSha',None);x['pins'].pop('buildUrl',None)
  return x
 for n in ['example-pageworks-ledger.json','example-publication-ledger.json']:add(n,read(n) if v2 else json.loads(gitfile(n)),True)
 add('frozen UI valid',f,True);add('UI missing build',nobuild(f),False)
 x=nobuild(f)
 for r in x['rows']:r['definition']['requiresBuild']=False
 add('UI flags false missing build',x,False)
 mutation('SHA without URL',f,['pins','build','url'] if v2 else ['pins','buildUrl'],remove=True)
 x=clone(pub);r=x['rows'][0];r['definition']['requiresBuild']=True;r['definition']['contextKind']='technical';r['context']={'path':'synthetic','symbol':'synthetic','environment':'synthetic','tool':'synthetic','version':'1'}
 add('technical build dependent missing build',x,False)
 add('portable publication no build',pub,True);mutation('empty fixtures',pub,['fixturePins'],[])
 mutation('exampleOnly freeze',f,['exampleOnly'],True);mutation('retired freeze',f,['rows',0,'definition','lifecycle'],'retired')
 add('Pass',e,True);add('Fail',fail,True)
 evpath=['rows',0,'attempts',0,'result','evidence',0] if v2 else ['rows',0,'result','evidence',0]
 mutation('unverified evidence representation',e,evpath+(['reference','sha256'] if v2 else ['integrity']),'unverified')
 mutation('unavailable evidence representation',fail,evpath+(['classification'] if v2 else ['access']),'unavailable')
 x=clone(e)
 if v2:x['rows'][0]['attempts'][0]['result']['evidence'][0]['reference']={'kind':'git-file','namespace':'synthetic','revision':G,'commit':G,'path':'synthetic.log','sha256':H}
 else:x['rows'][0]['result']['evidence'][0].update(integrity='immutable-commit',digest=G)
 add('immutable Git evidence',x,True)
 mutation('Git evidence missing full commit',x,evpath+(['reference','commit'] if v2 else ['digest']),remove=True)
 for disposition in ['Pending','Blocked','N/A']:
  x=clone(e);x['rows'][0]['disposition']=disposition
  if v2:
   if disposition=='N/A':x['rows'][0]['applicability']['status']='not-applicable'
  else:
   x['rows'][0].pop('result');x['rows'][0].update(rationale='synthetic',review={'reviewer':'synthetic','reference':'synthetic'},blocker={'owner':'synthetic','prerequisite':'synthetic','retryCondition':'synthetic'})
  add(disposition+' with execution',x,False)
 add('valid prerequisite Blocked',b,True)
 mutation('executed UI without build',e,['rows',0,'attempts',0,'execution','build'] if v2 else ['rows',0,'execution','buildSha'],remove=True)
 mutation('execution with blocker',e,['rows',0,'attempts',0,'blocker'] if v2 else ['rows',0,'blocker'],{'ownerId' if v2 else 'owner':'synthetic','prerequisite':'synthetic','retryCondition':'synthetic'})
 mutation('draft finalization forbidden',read('example-publication-ledger.json') if v2 else json.loads(gitfile('example-publication-ledger.json')),['finalization'],{})
 mutation('finalized missing attestation',pub,['state'],'finalized')
 mutation('revision2 missing predecessor',pub,['revision'],2)
 # Four historical accepted residual shapes; v2 intentionally rejects revision-one pointer.
 mutation('residual unrelated nonempty fixture',pub,['fixturePins',0,'id'],'unrelated',expected=True)
 mutation('residual different actual build',e,['rows',0,'attempts',0,'execution','build','buildSha'] if v2 else ['rows',0,'execution','buildSha'],'c'*40,expected=True)
 mutation('residual impossible calendar instant',e,['rows',0,'attempts',0,'execution','timestamp'] if v2 else ['rows',0,'execution','timestamp'],'2026-02-31T01:00:00Z',expected=True)
 pointer={'snapshotRef':art('previous'),'runId':pub['runId'],'revision':1,'ledgerDigest':H,'reason':'synthetic','changes':[{'pointer':'/rows','beforeDigest':H,'afterDigest':H,'reason':'synthetic'}]} if v2 else 'synthetic-previous'
 mutation('residual revision1 predecessor',pub,['correctionOf'],pointer,expected=not v2)
 assert len(tests)==30
 validator=V if v2 else O
 for i,(n,x,expected) in enumerate(tests,1):
  errors=list(validator.iter_errors(x));actual=not errors
  assert actual==expected,(v2,i,n,expected,[z.message[:200] for z in errors[:2]])
 print(('successor' if v2 else 'historical')+' 26+4 controls=30/30')
 return tests

legacy=structural_vectors(False);current=structural_vectors(True)
# Additional closed-shape C2 controls; no semantic implementation is claimed.
tests=[]
def check(n,x,expected,fragment=None):
 v=V if fragment is None else Draft202012Validator({'$schema':schema['$schema'],'$defs':schema['$defs'],'$ref':'#/$defs/'+fragment},registry=Registry())
 actual=v.is_valid(x);assert actual==expected,(n,actual,expected);tests.append(n)
def mutate(n,path,value=None,remove=False,base=None):
 x=clone(base or frozen(True,True));drop(x,path) if remove else put(x,path,value);check(n,x,False)
mutate('unknown run version',['schemaVersion'],'0.9.0')
mutate('unknown catalog format',['catalogFormatVersion'],'0.9.0-pilot')
mutate('missing schemaRef',['schemaRef'],remove=True)
mutate('untyped Plan',['planRef'],'mutable-string')
mutate('unknown reference tag',['planRef','kind'],'url')
mutate('extra ref field',['planRef','url'],'https://example.invalid')
mutate('missing byte digest',['planRef','sha256'],remove=True)
mutate('unknown applicability',['rows',0,'applicability','status'],'unknown')
mutate('no fixture variant',['rows',0,'fixtureVariant'],remove=True)
mutate('attempt N/A outcome',['rows',0,'attempts',0,'outcome'],'N/A',base=executed(True))
mutate('no current attempt',['rows',0,'currentAttemptId'],remove=True,base=executed(True))
mutate('no frozenRef with attempt',['frozenRef'],remove=True,base=executed(True))
mutate('missing correction reason',['rows',0,'attempts',0,'supersedes'],'OLD',base=executed(True))
mutate('unsafe numeric width',['rows',0,'context','viewport','width'],9007199254740992,base=executed(True))
mutate('unknown override field',['rows',0,'overrides'],[{'field':'expectation','original':False,'effective':True,'rationale':'synthetic'}])
mutate('scope2 no scopeChange',['scopeRevision'],2)
mutate('applicable N/A contradiction',['rows',0,'disposition'],'N/A')
mutate('unknown top field',['surprise'],True)
mutate('unknown execution field',['rows',0,'attempts',0,'execution','extra'],True,base=executed(True))
mutate('invalid execution grade',['rows',0,'attempts',0,'result','grade'],'Verified',base=executed(True))
mutate('Fail missing finding',['rows',0,'attempts',0,'result','findingIds'],[],base=executed(True,True))
mutate('Fail missing issue',['rows',0,'attempts',0,'result','issueRefs'],[],base=executed(True,True))
mutate('prerequisite missing owner',['rows',0,'attempts',0,'blocker','ownerId'],remove=True,base=blocked(True))
mutate('unknown context property',['rows',0,'context','uiOnly'],'unexpected')
pub=read('example-publication-ledger.json')
assert 'build' not in pub['pins'] and pub['rows'][0]['definition']['contextKind']=='publication'
plan=(P/'plan-template.md').read_text(encoding='utf-8')
facts=json.loads(re.search(r'<!-- inspection-plan-facts:0.2.0-pilot -->\s*```json\s*(.*?)\s*```\s*<!-- /inspection-plan-facts -->',plan,re.S).group(1))
check('Plan facts',facts,True,'v2PlanFacts');f=clone(facts);f['planRef']=art();check('Plan self ref forbidden',f,False,'v2PlanFacts')
f=clone(facts);f['schemaRef']='string';check('Plan typed ref',f,False,'v2PlanFacts')
report={'factsVersion':'0.2.0-pilot','runId':'SYNTHETIC','scopeRevision':1,'revision':1,'scopeDigest':H,'resultContentDigest':H,'assessmentTime':'2026-12-09T01:00:00Z','assurance':'Insufficient','assuranceRationale':'synthetic','qualifiedGapRowIds':[],'qualifiedGaps':[],'releaseRecommendation':'Blocked','findings':[],'limitations':['synthetic']}
check('Report facts',report,True,'v2ReportFacts');f=clone(report);f['candidateDigest']=H;check('Report cycle field forbidden',f,False,'v2ReportFacts')
f=clone(report);f.pop('resultContentDigest');check('Report result binding required',f,False,'v2ReportFacts')
decision={'factsVersion':'0.2.0-pilot','decision':'freeze','runId':'SYNTHETIC','scopeRevision':1,'revision':1,'actorId':'synthetic','role':'approver','decidedAt':'2026-12-09T01:00:00Z','subjectRef':art(),'planRef':art(),'schemaRef':art(),'definitionRef':art(),'scopeDigest':H,'targetType':'freeze-v1','targetDigest':H,'coveredIds':['SYNTHETIC'],'evidenceRefs':[],'statement':'synthetic'}
check('Decision shape',decision,True,'v2AttestationFacts');f=clone(decision);f.pop('actorId');check('Decision actor required',f,False,'v2AttestationFacts')
print('Additional C2 structural controls='+str(len(tests))+'/'+str(len(tests)))

portable={'kind':'definitions','schemaVersion':'0.2.0-pilot','subjectRef':art('publication'),'groups':[{'id':'publication-example','title':'Synthetic publication'}],'criteriaSources':[{'id':'E01','version':'v2.7.1','status':'Approved','reference':art('criterion')}],'fixtures':[{'id':'example-publication','description':'Synthetic corpus','state':'definition-only','pinRequired':'Actual bytes before freeze'}],'inventory':clone(pub['inventory']),'rows':[clone(pub['rows'][0]['definition'])],'lineage':[],'limitations':['Synthetic shape only, no actual Approved criteria claim.']}
assert V.is_valid(portable)
assert 'planningPins' not in portable and 'build' not in pub['pins']
print('Portable catalog/publication without Pageworks/UI/build fields=PASS')

final=frozen(True,True);final.update(state='finalized',frozenRef=art('baseline'),resultContentDigest=H,reportRef=art('report'),candidateDigest=H,finalization={'assurance':'Insufficient','rationale':'Synthetic shape, never execution approval','qualifiedGapRowIds':[],'qualifiedGaps':[],'reviewerRef':att('review'),'approverRef':att('approval'),'decidedAt':'2026-12-09T01:00:00Z','ledgerDigest':H})
assert V.is_valid(final)
bad=clone(final);bad['finalization'].pop('reviewerRef');assert not V.is_valid(bad)
second=clone(final);second['revision']=2;second['correctionOf']={'snapshotRef':art('prior'),'runId':second['runId'],'revision':1,'ledgerDigest':H,'reason':'synthetic','changes':[{'pointer':'/rows','beforeDigest':H,'afterDigest':H,'reason':'synthetic'}]};assert V.is_valid(second)
changed=frozen(True,True);changed['scopeRevision']=2;changed['scopeChange']={'previousFrozenRef':art('old-baseline'),'previousLedgerRef':art('old-working'),'previousScopeRevision':1,'previousScopeDigest':H,'reason':'synthetic','changes':[{'rowId':changed['rows'][0]['id'],'action':'reset','reason':'synthetic','priorAttemptIds':[]}],'reviewRef':att('scope-review')};assert V.is_valid(changed)
for pointer in ['/reportRef','/correctionOf/changes']:
 bad=clone(second);bad['correctionOf']['changes'][0]['pointer']=pointer;assert not V.is_valid(bad)
print('Finalized/correction/scope-change shape controls=6/6 (not semantic approval)')

# FR-177-02/03: reproduce the exact reviewed-head gaps, then reject them.
reviewed_head='f29dfc9aea34f477ab457b7f100fb57b77874f38'
reviewed_schema=json.loads(subprocess.check_output(['git','show',reviewed_head+':docs/audits/framework/ledger.schema.json']))
RV=Draft202012Validator(reviewed_schema,registry=Registry())
reviewchecks=[]
def reviewcheck(name,x,expected,fragment=None):
 v=V if fragment is None else Draft202012Validator({'$defs':schema['$defs'],'$ref':'#/$defs/'+fragment},registry=Registry())
 assert v.is_valid(x)==expected,name
 reviewchecks.append(name)
probe_a=executed(True);probe_a.update(state='draft',exampleOnly=True)
probe_b=read('example-publication-ledger.json');probe_b.update(scopeDigest=H,approvalRef=att())
probe_c=clone(decision);probe_c['targetType']='result-v1'
assert RV.is_valid(probe_a) and RV.is_valid(probe_b)
RD=Draft202012Validator({'$defs':reviewed_schema['$defs'],'$ref':'#/$defs/v2AttestationFacts'},registry=Registry())
assert RD.is_valid(probe_c)
reviewcheck('FR02-A draft example execution',probe_a,False)
reviewcheck('FR02-B draft freeze claims',probe_b,False)
reviewcheck('FR03-C unused result target',probe_c,False,'v2AttestationFacts')
draft=read('example-publication-ledger.json');draft['exampleOnly']=False
reviewcheck('ordinary draft Pending',draft,True)
na=clone(draft);na['rows'][0]['applicability']['status']='not-applicable';na['rows'][0]['disposition']='N/A'
reviewcheck('ordinary draft proposed N/A',na,True)
na['exampleOnly']=True;reviewcheck('example cannot propose N/A',na,False)
for state in ['Pass','Fail','Blocked']:
 x=blocked(True) if state=='Blocked' else executed(True,fail=state=='Fail');x['state']='draft'
 reviewcheck('ordinary draft cannot execute '+state,x,False)
for field,value in [('scopeDigest',H),('approvalRef',att()),('frozenRef',art('baseline')),('correctionOf',second['correctionOf'])]:
 x=clone(draft);x[field]=value
 if field=='correctionOf':x['revision']=2
 reviewcheck('draft excludes '+field,x,False)
for state in ['frozen','finalized']:
 x=clone(final if state=='finalized' else frozen(True,True));x['exampleOnly']=True
 reviewcheck('example cannot be '+state,x,False)
targets={
 'freeze-v1':['freeze','scope-change','override','exclusion','applicability'],
 'decision-v1':['attempt-selection','attempt-correction','finding-closure','waiver','accepted-risk','protected-authorization'],
 'candidate-v1':['candidate-review','candidate-approval','report-review'],
}
for expected,decisions in targets.items():
 for name in decisions:
  for target in ['freeze-v1','decision-v1','candidate-v1','result-v1']:
   x=clone(decision);x.update(decision=name,targetType=target)
   reviewcheck('decision target '+name+'/'+target,x,target==expected,'v2AttestationFacts')
print('FR-177-02/03 review regressions='+str(len(reviewchecks))+'/'+str(len(reviewchecks))+' (including 14x4 target matrix)')

# Cross-runtime emission only; this is not a strict parser or a production canonicalizer.
vectors=[{'z':[3,2,1],'a':{'b':2,'a':1}},{'\ue000':1,'\U0001f600':2,'10':3,'2':4,'01':5},{'a':[1,2]},{'a':[2,1]},{'a':'\b\f\n\r\t\0\x1f/\\"','é':'e\u0301','😀':'😃'},{'n':9007199254740991,'m':-9007199254740991},{'runId':'SYNTHETIC','revision':1,'finalization':{'assurance':'Qualified'}}]
node=r'''const fs=require('fs'),crypto=require('crypto');const v=JSON.parse(fs.readFileSync(0,'utf8'));function cmp(a,b){a=Array.from(a,c=>c.codePointAt(0));b=Array.from(b,c=>c.codePointAt(0));for(let i=0;i<Math.min(a.length,b.length);i++)if(a[i]!==b[i])return a[i]-b[i];return a.length-b.length}function c(x){if(Array.isArray(x))return '['+x.map(c).join(',')+']';if(x!==null&&typeof x==='object')return '{'+Object.keys(x).sort(cmp).map(k=>JSON.stringify(k)+':'+c(x[k])).join(',')+'}';return JSON.stringify(x)}process.stdout.write(JSON.stringify(v.map(x=>{let s=c(x);return {hex:Buffer.from(s).toString('hex'),sha256:crypto.createHash('sha256').update(s).digest('hex')}})));'''
out=json.loads(subprocess.check_output(['node','-e',node],input=json.dumps(vectors,ensure_ascii=False).encode()))
for x,y in zip(vectors,out):assert canon(x).hex()==y['hex'] and digest(x)==y['sha256']
assert digest(vectors[0])=='1091dc174dc6c07ac67ef2d72bdb0c7e0ed77ee2179b638970c8ed6a2bc2ed1b'
assert digest(vectors[1])=='7c2828a828538a1bdfeaa534723c4b699d1bce3a4bcd2abc52a4d43a84401e03'
assert digest(vectors[2])!=digest(vectors[3])
assert digest({'b':2,'a':1})==digest({'a':1,'b':2})
print('Python/Node canonical exact-byte and hash matches=7/7')
for i,y in enumerate(out,1):print('CANON',i,y['hex'],y['sha256'])

# Explicit graph and projection isolation controls, not evidence/authority validation.
deps={'inputs':[],'plan':['inputs'],'scope':['plan'],'freezeDecision':['scope'],'baseline':['freezeDecision'],'attempts':['baseline'],'result':['attempts'],'report':['result'],'candidate':['report'],'review':['candidate'],'approval':['candidate'],'final':['review','approval'],'external':['final']}
def acyclic(graph):
 active=set();done=set()
 def visit(n):
  if n in active:return False
  if n in done:return True
  active.add(n)
  if not all(visit(x) for x in graph[n]):return False
  active.remove(n);done.add(n);return True
 return all(visit(n) for n in graph)
assert acyclic(deps)
for a,b in [('report','final'),('scope','freezeDecision'),('result','candidate')]:
 g=clone(deps);g[a].append(b);assert not acyclic(g)
scopekeys='runId scopeRevision activity subjectProfile scopeMode catalogFormatVersion schemaRef definitionRef planRef pins roles policy inventory exclusions fixturePins rows'.split()
rowkeys='id definition overrides context applicability fixtureVariant'.split()
def scope(x):
 q={k:clone(x[k]) for k in scopekeys};q['rows']=[{k:clone(r[k]) for k in rowkeys} for r in x['rows']];return envelope('freeze-v1',q)
x=frozen(True);a=digest(scope(x));x['rows'][0]['disposition']='Blocked';x['rows'][0]['attempts']=[{'synthetic':'ignored only in scope'}];assert digest(scope(x))==a
x['approvalRef']=att('different');assert digest(scope(x))==a
x['rows'][0]['context']['state']='changed';assert digest(scope(x))!=a
assert digest(envelope('freeze-v1',{}))!=digest(envelope('result-v1',{}))
f={'finalization':{'assurance':'Insufficient','ledgerDigest':H}};c=clone(f);del c['finalization']['ledgerDigest'];a=digest(c);f['finalization']['ledgerDigest']='b'*64;del f['finalization']['ledgerDigest'];assert digest(f)==a
f['finalization']['assurance']='Qualified';assert digest(f)!=a
print('Acyclic dependency/negative cycle and projection isolation controls=10/10')
print('Contract preparation controls PASS; semantic/trust/parser/renderer acceptance remains #171, not executed here.')

```
<!-- /contract176-corpus -->

## Historical Workstream A validation notes

# Planning validation notes

2026-12-09 WITA. Authoring host ChatGPT (Codex / Work / Web) (Web). Validated generated JSON objects against the authored schema's keyword subset using an ephemeral in-memory evaluator (type/required/properties/additionalProperties/items/enum/const/pattern/minimum/minLength/minItems/uniqueItems/ref/oneOf/allOf/if/then/not); **not** an independent full Draft 2020-12 validator and no executable code committed. Standard-validator check and detailed inventory refinement remain required before closing planning.

- Definitions, example Pageworks ledger and portable publication ledger: structural validation passed.
- All inventory IDs/row IDs unique, in-scope rows linked, row inventory/group/fixture refs present. 217 tracked blobs accounted for, 270 planned definition rows, 197 explicitly require expansion, 73 named case seeds; no executed results.
- 27 prior finding refs and T1–T6 mapped; scope, exclusion approval, detailed rendered element/symbol and per-criterion expansion still need review. Planning pin discrepancy G01 identified. No fresh browser, PDF or npm checks executed here. CI only assesses repository, not this JSON schema unless later explicitly scoped.

| Fixture vector (hypothetical mutation, not a real run) | Expected | Actual |
| --- | --- | --- |
| Pending example | valid | valid |
| Pass without execution/evidence | invalid | invalid |
| Fail without finding link | invalid | invalid |
| Blocked without prerequisite | invalid | invalid |
| N/A without rationale | invalid | invalid |
| High criticality N/A without review | invalid | invalid |
| Blocked with owner/prerequisite/retry | valid | valid |
| N/A with reviewer | valid | valid |
| Wrong context fields | invalid | invalid |
| Finalized without attestation | invalid | invalid |
| Revision without previous revision link | invalid | invalid |

Next validator acceptance: run a standard Draft 2020-12 validator (e.g. already-installed trusted platform tool; no dependency changes), validate exact file bytes, add positive hypothetical Pass/Fail vectors with mandatory execution and evidence and rejection of missing evidence, invalid digests, context mismatch, invalid finalized revision. Keep fabricated examples clearly marked and outside executed ledger. Record command, validator version and output on PR. Test actual semantic checks from view-spec; a structurally valid record is not proof of executed inspection.

## Snapshot refinement

Added mandatory flag (proposed), portable frozen inventory, fixture pins, and approval plus digests at freeze. Revalidated the three exact generated JSON objects in the same ephemeral evaluator. The following additional mutations were tested; positive Pass/Fail cases below are fictional shape-only vectors, not recorded inspection results and not persisted as executed ledgers.

| Vector | Expected | Actual |
| --- | --- | --- |
| Hypothetical Pass shape with execution and evidence | valid | valid |
| Hypothetical Fail shape with finding/issue and evidence | valid | valid |
| Fail lacks finding ID | invalid | invalid |
| Pass has invalid hash | invalid | invalid |
| Frozen without digest or approval | invalid | invalid |
| Missing frozen inventory | invalid | invalid |
| Missing fixture-pin array | invalid | invalid |

## Independent review of previous revision and FR-167-02/04 correction

[Independent review at ade2da6](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7534920675): Python jsonschema 4.26.0 Draft202012Validator.check_schema and exact three JSON files passed; conditional vectors checked. Review also reports exact-preview Chromium 159.0.8154.6 / Node 24.22.2 E2E and synthetic PDF capability, not docs-only CI browser execution; Bun and supported-browser policy remain unresolved. This evidence is for ade2da6 only.

Inventory at that reviewed head: nontruncated 226 blobs, 217 base entries matched exact blob hashes, nine framework files explicitly mapped as proposed out-of-product exclusions with historical observedRef (170 candidate in scope, 56 proposed exclusions). Row/inventory reciprocal links and counts checked in-memory. No new case rows or execution results; FR-167-01 remains open. At kickoff verify actual current source/criteria and immutable inventory references, not historical self-hashes.

Revised schema requires verified/access-capable evidence for executed results, actual build pair for build-dependent execution, repository-backed UI/build-dependent freeze pins, nonempty fixture pins, active definitions, non-example freeze and no execution/results on unexecuted states. Standard validator on current exact bytes still needs independent re-run. The following 26 hypothetical vectors were evaluated with the ephemeral authored-keyword evaluator (including anyOf, contains and maxItems); not a full metaschema/compliance validator. All fabricated evidence/approvals in these in-memory vectors are shape-only and never written as run records. Both committed ledgers remain draft Pending-only.

| Vector | Expected | Actual |
| --- | --- | --- |
| Draft Pageworks example | valid | valid |
| Draft portable publication example | valid | valid |
| Frozen repository UI, valid build and fixtures | valid | valid |
| Frozen repository UI missing build pair | invalid | invalid |
| Frozen UI missing build even if flags false | invalid | invalid |
| Frozen UI with SHA but no URL | invalid | invalid |
| Frozen deployment-only technical row missing build | invalid | invalid |
| Frozen portable publication no UI/build required | valid | valid |
| Frozen portable publication empty fixture pins | invalid | invalid |
| Frozen exampleOnly true | invalid | invalid |
| Frozen retired row | invalid | invalid |
| Valid hypothetical Pass, verified evidence | valid | valid |
| Valid hypothetical Fail, verified evidence | valid | valid |
| Pass unverified evidence | invalid | invalid |
| Fail unavailable evidence | invalid | invalid |
| Immutable commit evidence valid full SHA | valid | valid |
| Immutable commit evidence missing SHA | invalid | invalid |
| Pending with execution only | invalid | invalid |
| Blocked with execution only | invalid | invalid |
| N/A with execution only | invalid | invalid |
| Valid blocked without execution | valid | valid |
| Executed UI missing actual build pair | invalid | invalid |
| Executed with blocker | invalid | invalid |
| Draft with finalization attestation | invalid | invalid |
| Finalized without attestation | invalid | invalid |
| Correction missing previous revision | invalid | invalid |

Re-review FR-167-02 and FR-167-04 using full standard validator and actual inventory reconciliation. Remaining FR-167-01 granular mapping, FR-167-03 governance, FR-167-05 separate semantic implementation, FR-167-06 empirical storage study and FR-167-07 Owner exclusions are not closed by this change.

## Stage 2 independent validation and coverage refinement

ChatGPT (Codex / Work / Web), 2026-12-08–09 UTC. Stage 1 input `4a4864877a570eabe878ed3ce75778124d650c5e`. Source/criterion review included AGENTS, Architecture, Design, Glossary, ADRs 0001/0002/0005/0014/0023/0024, the pinned Standards Design series and Handoff Note, #158, and the [Stage 1 handoff](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7535054462) and [independent review](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7534920675). Scope is R0 pilot planning under ADR 0024.

### Counts and lifecycle

| Measure | Stage 1 exact | Stage 2 working |
| --- | ---: | ---: |
| Current tracked paths / inventory entries | 226 / 226 | 226 / 226 |
| Candidate in scope / proposed exclusions | 170 / 56 | 170 / 56 |
| Base blobs unchanged from the Pageworks planning pin / historical framework observation blobs | 217 / 9 | 217 / 9 |
| Coverage groups / original finding IDs / automation IDs | 25 / 27 / 6 | 25 / 27 / 6 |
| Total definition records | 270 | 1,031 |
| Active candidate cases | 73 | 772 |
| Needs expansion | 197 | 168 |
| Retired parent seeds retained for traceability | 0 | 91 |
| In-scope paths with at least one active candidate | See original seed mapping | 126 of 170 |

Of the 197 original expansion rows, 75 became retired parents with successor cases and 122 still need refinement. All 73 named seeds were considered against their definitions, context, flags, or successor cases. Of these, 27 remain active, 30 were reclassified as needing expansion, and 16 were retired. The 16 new F13 component-level discovery rows also require expansion. The 761 newly introduced IDs use the old stable ID followed by a condition or host suffix. Retired historical rows are preserved, including references to their original inventory. An active candidate denotes a sufficiently identified starting case for review. A comprehensive or frozen denominator still requires a case-by-case review of applicable contexts and unresolved subcases.

### Remaining expansion

The exact machine-readable list is `rows[?lifecycle == "needs-expansion"]` in [coverage-definitions.json](coverage-definitions.json). Each remaining module or parent has a reason in its `state`. The 168 rows include 119 inventory module/asset/test/verification rows, 30 reviewed named cases, three original baseline families and 16 F13 child candidates.

- **UI and configurations.** The [source index](plan-template.md#stage-2-source-index) inventories 43 TSX modules, 300 literal locator candidates, 37 utility/hook/type modules, 280 runtime export declarations or re-exports, and 119 type-only declarations or re-exports. Counts are lexical and include aliases and repeated locator literals across files. Complete dynamic IDs, list item controls, popover portals, alternate host instances, computed accessible names, per-field states and actual activation witnesses. The 44 in-scope paths without an active candidate still have explicit inventory rows. Other paths with an active candidate can still contain unresolved criteria. Dormant Command Palette and DocumentSectionChecks need an import/reachability decision before any execution exclusion. Input type, OS-specific shortcuts, native text-only scaling, assistive technology and additional browser engines remain capability work.
- **Utility, test and rule bindings.** Resolve remaining exported behavior to exact assertions, fixtures and consumers. Tests, type-only exports, re-exports and dead call sites have different execution contexts. The 61 preflight fixture inputs include the independently emitted branches and per-field cover length variants. Each has an engine and live display candidate, with separately scoped host gates, three implemented inline fixes and the Press raster guard. The source tags some behaviors with a broader or different clause than the pinned standards. For example, blank data cells emit E05 §5.5 in source while E05 §5.4.5 governs the export block. The Deck 12-line limit is an implementation guard. Review rule-to-clause mappings and any normative gaps independently before freeze.
- **Baseline.** All 27 original IDs have at least one candidate. F02 has 12 edge, hit-target or keyboard cases tracing back to its four original groups. F10 reuses the same modal case IDs in Workspace and Document rather than counting each twice. F12 still needs exact selectors and host splits within named sizing families, F13 needs the remaining adjacent pairs, and F14 needs individual token/exception and computed-style bindings. Advisory rows with multiple measured sites still require per-site decisions before denominator freeze. Carry forward original finding states until independently confirmed and reconcile against the baseline closure log and live issues.
- **Output and state.** Deck print currently uses the whole deck in `PresentationExportPanel` and `PresentationPrintRoot`; Document has full, section and page-range scope. Applicability of a Deck custom range is a proposed scope decision. Native print cancel/retry, independent mode-specific clipping and output typography/contrast gaps remain. Fixture IDs in the living catalog denote input families. Reviewers must turn variants into exact synthetic bytes and pin those bytes before execution.

### Equivalence, flags and Owner decisions

- Viewport pairs 359/360 and 479/480 cover Launchpad layout and sticky Import/search transitions. The 1023/1024 pair covers each editor’s distinct drawer host geometry. Record 320×640 for F02 together with its adjacent breakpoint checks. Use shared evidence for host instances only when props, styles, view state, clipping ancestors and focus behavior match. Separate Document and Deck chrome, Focus in Dark and host-specific modal restoration because these can differ. Use 390×844 touch targets, 1440×900 keyboard/desktop controls and native text scaling where the criterion requires them. Baseline 768×1024 remains in the plan.
- All seven layouts have branch-specific content, dense preview, print and typography cases. Reuse the same pinned seven-layout PDF, then judge page-indexed outputs independently. All six statuses have controlled name/tone cases and independent Document Press eligibility checks. Reuse a clean v1.0.0 fixture with one altered status. All five theme resolutions have explicit bindings. System→Light and System→Dark share actual resolved Light/Dark token assertions where the branches produce identical attributes, but preference changes and persistence have distinct cases. Use one engine fixture per distinct rule with paired conforming controls and add only the host/context combinations that alter the criterion.
- Among 772 active candidates, 636 are marked `requiresBuild` and 366 are proposed mandatory. The four combinations of requiresBuild/mandatory are true/true 257, true/false 379, false/true 109, false/false 27. Source and deterministic unit checks use the pinned checkout and named tools. Rendered UI, generated outputs, actual edge headers, offline/manifest and dist observations use the actual build pair. Selectively propose mandatory engine/gate, provenance, print geometry and higher-risk live diagnostics while retaining broader comprehensive candidates. Owner approves final scope, browser/OS and text-scaling policy, fixture corpus, named independent roles, mandatory rows and assurance thresholds. Inspect `requiresBuild` against each finished criterion before freeze.
- The 56 proposed path exclusions include 38 R2, nine R1 and nine R0 paths. The 38 R2 candidates are the two mirrored sets of five skills, three GitHub intake/PR templates and 25 ADR/index records. Preserve referenced decisions and policies as read-only criteria. The other groups include current framework planning records, product planning materials, logo documentation and rollback guidance. Owner must explicitly accept or reinclude all 56 and review protected/Finalized-area and R2 applicability per criterion. Verify shared component reachability before proposing scope exclusions. Deck custom range, optional platform/fixture samples and narrowed cross-browser matrices also require a recorded scope decision. The Owner still needs to resolve G01 v2.0.0 versus v2.1.0 and approve any later empirical evidence study, retention/access policy and backend choice.

### Draft 2020-12 actual output

The standard validator used `Draft202012Validator.check_schema` and `Draft202012Validator.iter_errors` on exact bytes read by `git show`. The 26 vectors were reconstructed as in-memory mutations of the committed Pageworks and publication examples. Each negative mutates a structurally valid control where applicable. The storage URLs, build and fixture digests, roles, approval refs and results in the vectors are fictional. Both saved snapshots are draft and Pending-only.

```text
ledger.schema.json 464a661b67dd8c192d2e86b0314e655dd9cf69e9032575a283b5d4cf30280ab6
jsonschema 4.26.0 Draft 2020-12 metaschema PASS
coverage-definitions.json a20fa50f085dd282a94b1275ff1b51eec2326e8ffc10a6d44ab52fdb5cf368b2
example-pageworks-ledger.json d83b6636440850dec990a50c6eb39171ec5dae4adf46f68ec2cc024bcb32e00c
example-publication-ledger.json 157b3817f4096a0d1a8b05b9081aa630db166b1969a3cebe26ef796990430d4d
definitions 0 errors
EXAMPLE-ONLY-PAGEWORKS 0 errors
EXAMPLE-ONLY-PUBLICATION 0 errors
Draft Pageworks example | expected valid | actual valid
Draft portable publication example | expected valid | actual valid
Frozen repository UI, valid build and fixtures | expected valid | actual valid
Frozen repository UI missing build pair | expected invalid | actual invalid
Frozen UI missing build even if flags false | expected invalid | actual invalid
Frozen UI with SHA but no URL | expected invalid | actual invalid
Frozen deployment-only technical row missing build | expected invalid | actual invalid
Frozen portable publication no UI/build required | expected valid | actual valid
Frozen portable publication empty fixture pins | expected invalid | actual invalid
Frozen exampleOnly true | expected invalid | actual invalid
Frozen retired row | expected invalid | actual invalid
Valid hypothetical Pass, verified evidence | expected valid | actual valid
Valid hypothetical Fail, verified evidence | expected valid | actual valid
Pass unverified evidence | expected invalid | actual invalid
Fail unavailable evidence | expected invalid | actual invalid
Immutable commit evidence valid full SHA | expected valid | actual valid
Immutable commit evidence missing SHA | expected invalid | actual invalid
Pending with execution only | expected invalid | actual invalid
Blocked with execution only | expected invalid | actual invalid
N/A with execution only | expected invalid | actual invalid
Valid blocked without execution | expected valid | actual valid
Executed UI missing actual build pair | expected invalid | actual invalid
Executed with blocker | expected invalid | actual invalid
Draft with finalization attestation | expected invalid | actual invalid
Finalized without attestation | expected invalid | actual invalid
Correction missing previous revision | expected invalid | actual invalid
26/26 matched
```

The revised local catalog and revised Pageworks draft snapshot passed the same validation and matched 26/26 again. They had zero errors. The revised Pageworks example embeds exact current definitions. The publication snapshot and schema have the same bytes as Stage 1. Validation also confirmed unique mapping IDs, reciprocal row/inventory references in definitions and both examples, valid group and fixture IDs in definitions, and complete path-set/historical-blob reconciliation for the 226-path input tree. Path reconciliation used `git ls-tree -rz` at the reviewed head and both historical pins. Each of 217 base inventory blobs matched the audited head; each of nine framework observations matched its recorded `ade2da6` tree blob.

Additional controls confirmed that the same N/A vector accepts a rationale and reviewer after execution is removed. The structural validator accepts an unrelated nonempty fixture pin and an existing but different actual build SHA. Semantic validation must match exact fixture IDs/bytes and planned/actual source/build pair, verify digest retrieval and immutable permalink identity, check access by the actual reviewer and compare corrected revisions. The validator also accepted an impossible timestamp matching the regex and a revision-one record with `correctionOf`. Require an actual calendar instant and apply one-way correction lineage before pilot freeze. Fixture-free source-only freeze rejects the test shape intentionally under the current plan, which pins the real static input corpus. Portable publication with a pinned source artifact and no UI/build fields passes.

| Review finding | Stage 2 recommendation |
| --- | --- |
| FR-167-01 | Keep open. The catalog now includes 761 new candidate or discovery rows and an indexed source inventory. The unresolved rows, unvisited conditional controls, remaining sub-defect bindings and scope decisions still block comprehensive planning acceptance. |
| FR-167-02 | Accept the Stage 1 correction for path completeness and historical provenance. Verify the actual execution subject again at freeze and keep Owner exclusion approval open under FR-167-07. The candidate branch still treats the nine historical framework items as proposed exclusions. |
| FR-167-04 | Accept Stage 1's documented structural corrections. Keep freeze readiness open for the semantic checks and residual timestamp/correction-lineage probes, and have a separate reviewer confirm the Stage 2 applicability flags. No schema edits were made in Stage 2. |

### Capability, effort and verification

- Local Node v24.22.2 built the pinned checkout. `npm run check` exited successfully with 207 tests, production build and static checks. The normal sandbox first blocked the test runner's Unix IPC socket; the approved isolated invocation passed. The static diagnostic retained one failing theme-contrast pair within the checked ratchet, with 272 off-grid and 18 extended nomenclature matches. Use the T2/T3/T6 records and baselines for any later judgments.
- Chromium 159.0.8154.6, Linux, new temporary browser profile, local build at `http://127.0.0.1:18673/`. The manifest returned the full Stage 1 SHA and branch, built at 2026-12-08 23:56:14 UTC. Discovery observed Workspace Folios and Figures, the Create folio menu, and fresh synthetic Document and Deck routes. At 1023×768 each editor exposed five `btn-compact-*` controls. At 1024×768 those controls were absent and desktop controls were present. Launchpad discovery traversed expanded/scrolled states at 359/360 and 479/480 and observed the layout change at 360 and compact 44 px scrolled Import at 480. Bounding width or DOM presence alone did not establish tabbability, hit-testing or clipping conformance. No PDF generation, native screen-reader/text-scaling evaluation, E2E execution or deployed-browser smoke in this stage. Stage 1 CI and the previous review's dry run remain separate evidence.
- Approximate elapsed Stage 2 planning effort through the catalog and notes: 25 minutes UTC. The estimate includes live review, validation, source mapping, temporary local/browser setup and edits. Active time by activity was not instrumented. Bun frozen-install parity, non-Chromium engines and actual pilot fixture/evidence collection remain capability prerequisites. No task under #168 was executed.
- Changed files under `docs/audits/framework/` only. `coverage-definitions.json` binds successor cases and retains legacy IDs. `example-pageworks-ledger.json` points to current, still Pending cases. `plan-template.md` adds the source index. `README.md` summarizes active planning scope. `validation-notes.md` records the independent evidence and recommendations.

Commands used from the isolated checkout (validation and CDP harnesses were temporary and were not added to the repository).

```sh
git ls-tree -rz 4a4864877a570eabe878ed3ce75778124d650c5e
git ls-tree -rz 4551085e5c94ce68482ff4dab4ab11a4b2d6e97d
git ls-tree -rz ade2da6cc4023339b1a9478b062e9361d533692f
python /tmp/pw167-validate.py
python /tmp/pw167-validate.py --working
npm run check
npm run build
python -m http.server 18673 --bind 127.0.0.1 --directory dist
node /tmp/pw167-discover.cjs
git diff --check
git diff --name-status
```

To independently repeat the exact-byte metaschema and three input checks from any clone with Python jsonschema 4.26.0, run the following. To reproduce the shape vectors, copy one example per case, apply the indicated mutation in the output above and call `validator.is_valid`; use one valid nonempty fixture pin, 40 hex digits for immutable Git and build SHA, 64 for SHA-256, and an `example.invalid` URL in fabricated positive controls.

```python
from importlib.metadata import version
import hashlib, json, subprocess
from jsonschema import Draft202012Validator

head = "4a4864877a570eabe878ed3ce75778124d650c5e"
def committed(name):
    data = subprocess.check_output(["git", "show", f"{head}:docs/audits/framework/{name}"])
    print(name, hashlib.sha256(data).hexdigest())
    return json.loads(data)

schema = committed("ledger.schema.json")
Draft202012Validator.check_schema(schema)
print("jsonschema", version("jsonschema"), "Draft 2020-12 metaschema PASS")
validator = Draft202012Validator(schema)
for name in ("coverage-definitions.json", "example-pageworks-ledger.json", "example-publication-ledger.json"):
    errors = list(validator.iter_errors(committed(name)))
    print(name, len(errors), "errors")
    assert not errors
```

## Stage 3 granular refinement and lineage

PR #167 started at `51514a9f15d86ca51679f457cee72b75f9b466b9`. Main initially matched the source pin `4551085e5c94ce68482ff4dab4ab11a4b2d6e97d`, then advanced to `cf7f5430b4fbfd4378a4014ab940947248838121` through PR #170. The four changed paths are `.github/pull_request_template.md`, `AGENTS.md`, `docs/adr/README.md` and the new `docs/adr/0025-adopt-g01-v21-canonical-platform-naming.md` (blob `67b11af2d5fb6640fef0851aed7fc2df9535c03a`). Main now has 218 tracked paths, and the PR branch still has 226. The merge base remains `4551085`. Product source and verification scripts have no main-side drift in this interval. Stage 3 keeps the existing branch and criterion pins. Reconcile governance and the selected subject at freeze. [ADR 0025 and PR #170](https://github.com/Irvantri-Standards/standards-pageworks/pull/170)

| Catalog measure | Stage 2 | Stage 3 |
| --- | ---: | ---: |
| Tracked paths reconciled on branch | 226 | 226 |
| Candidate in scope / proposed excluded | 170 / 56 | 170 / 56 |
| All definition records | 1,031 | 3,416 |
| Active candidates | 772 | 3,047 |
| Needs expansion | 168 | 0 |
| Retired records | 91 | 369 |
| Candidate in-scope paths with at least one active case | 126 | 170 |
| Groups, findings and automation checks | 25 / 27 / 6 | 25 / 27 / 6 |

All 168 starting unresolved records point to active candidate replacements. The 278 newly retired records include those 168 and 110 overlapping control/family records with more specific successors. All 1,031 starting IDs are preserved. Retirement preserves the original inventory and criterion references, and the [Stage 3 map](plan-template.md#stage-3-replacement-and-applicability-map) records each resolution. The two dormant components retain source-only reachability cases and proposed runtime omissions. Planning acceptance depends on independent review of the mappings, grouped sub-defects, fixture variants and Owner applicability decisions.

### Source and rendered discovery

- Parsed the pinned TypeScript and TSX to identify export declarations, public import aliases, JSX positions, named node:test callbacks and exact assertions. The plan has 990 assertion bindings, including individually traceable assertions inside multi-assertion tests. One test run can supply evidence for multiple assertions when each source line is reached. Source-only invariants, consuming controls and reviewed re-exports share contract evidence where applicable.
- Used Chromium 159.0.8154.6 and Node v24.22.2, isolated browser profiles, and synthetic imports and sample folios. The Vite discovery server attached source coordinates to markup in memory. It recorded 196 unique host/state/width discovery entries and 231 distinct host/source control locations. A separate run on the ordinary Stage 2 production build recorded 56 host/state/width entries. The temporary tags were used to locate source declarations and are absent from the normal build.
- Discovery included empty and populated Folios, expanded and sticky Launchpad, Create folio, Figure List/Grid and Inspect, both editor sidebars, search, Document Cover and structured sections, Figure insertion, Preview modes/Zoom, Preflight and Export scope. Some attempts reached an intermediate state. A 1024 px sample navigation timed out in the Stage 3 sweep. The exact 1023/1024 bindings use pinned source plus Stage 2 discovery in both hosts. Stage 3 independently observed the 390 and 1440 px chrome. Native text-only scaling, assistive technology, additional engines and some conditional branches still need capability or applicability review.
- F12 added 351 selector/host/context proposals for desktop tiers, Compact targets and WCAG. F13 added 147 pair or applicability proposals and mapped each historical citation to current source. F14 added 209 declaration and host bindings across grid spacing, popovers, radii and elevation. The catalog keeps Dark focus, System preference changes, layout density, boundary states, scoped exports and independently judged accessibility criteria as distinct cases. The browser session gathered reachability information. No inspection dispositions were recorded and #168 was not initiated.

### Applicability and flags

Of 3,047 active cases, 1,671 are UI, 57 publication and 1,319 technical. Proposed build/mandatory counts are 377 both, 1,398 build only, 159 mandatory without a build, and 1,113 neither. UI, generated publication and deployed/derived cases require the actual build pair. Source, compile-time, pure assertion, and mutually exclusive-branch applicability cases use immutable source or fixture identity. Review F12 role classifications, F13 conditional pairs and F14 exceptions before freeze. The Owner still decides scope, supported contexts, fixture variants, exclusions and thresholds. The [semantic interface](view-spec.md#stage-3-interface-for-workstream-c) covers duplicate context and denominator controls for cases sharing evidence.

### Verification and scope

- Python jsonschema 4.26.0, Draft 2020-12. The schema and both example ledgers retain their Stage 2 bytes. Both examples are draft and Pending-only. Metaschema and three exact JSON inputs passed with zero errors, and all 26 existing vectors matched. Four added shape vectors rejected unresolved freeze, missing build classifier, missing approval and malformed digest. Four shape-valid controls demonstrated duplicate run ID, broken inventory backlink, wrong-run correction pointer and unknown pinned fixture ID remain semantic checks. Timestamp and planned/actual fixture/build probes from Stage 2 still apply.
- Local `npm run check` passed with 207/207 tests, build and static verification under Node v24.22.2. Docs-only CI E2E execution status is recorded on the PR handoff.
- Changed only `README.md`, `coverage-definitions.json`, `plan-template.md`, `validation-notes.md` and `view-spec.md` under `docs/audits/framework/`. Temporary harnesses are outside the repository. Reconciliation checked unique IDs, all initial IDs and criterion refs, 168 active replacement chains, both example back-link maps, 226 paths and historical blobs, 25 groups, 27 findings, six automation IDs and active cases for all 170 in-scope paths.

Commands used from the branch checkout. The reproducible structural check above also applies to the Stage 3 commit. Temporary harnesses read the exact Git blobs or local build.

```sh
git ls-remote origin refs/heads/main refs/heads/docs/158-inspection-framework
git diff --name-status 4551085..origin/main
git merge-base HEAD origin/main
git ls-tree -rz HEAD
python /tmp/pw167-stage3-tools/verify.py
python /tmp/pw167-stage3-tools/verify.py <Stage-3-commit>
npm run check
npm run build
node /tmp/pw167-stage3-tools/dev.mjs
PW_DISCOVERY_LOG=/tmp/pw167-stage3-browser4.ndjson node /tmp/pw167-stage3-tools/discover-more.cjs
python -m http.server 18673 --bind 127.0.0.1 --directory dist
PW_DISCOVERY_ORIGIN=http://127.0.0.1:18673 node /tmp/pw167-stage3-tools/discover-more.cjs
git diff --check
git diff --name-status 51514a9..HEAD
```

## Stage 3 supplement — governance reconciliation and C2 coordination

2026-12-09 WITA. Platform: ChatGPT (Codex / Work / Web) (Web). Reviewed exact Stage 3 candidate `ec51eaf0a5514eff324f8077dca812e29196cad3`, current main `cf7f5430b4fbfd4378a4014ab940947248838121`, common ancestor `4551085e5c94ce68482ff4dab4ab11a4b2d6e97d`. Read main AGENTS.md, accepted ADRs 0024/0025, pinned G01/G03, C1 and D3 coordination comments. FR-167-03 governance discrepancy resolved on main by #170; no new governance decision under #158. The G01 catalog criterion already pins Approved v2.1.0 at Design 3d81f13. AGENTS subject-local catalog reference at 4551085 remains a historical branch reference until actual source/catalog refresh. Current prospective governance checks use the exact main references below and G01 §§5.1.5/5.2.5, G01-C2. G02/H01/H02 v2.0.0, G03 v1.0.0 remain unchanged.

GitHub recursive trees for both exact commits returned non-truncated. Compared all path/blob pairs: 226 branch paths, 218 main paths; only nine framework additions and four governance differences. No application source or verification script drift.

| Path | Historical branch blob | Effective main blob |
| --- | --- | --- |
| .github/pull_request_template.md | ecfcacbc4df0382b7230c540955dc7906009d952 | ee74c797c7a63a0abe53690601629367d1451601 |
| AGENTS.md | f6449214713cc8e5c7e6b4a1a9cea9241c019fd8 | 091c33d2427a73203993873ab228ef417ba33422 |
| docs/adr/README.md | 081a7b45e366ee47fc88d95d10aba7bdcc65d2d2 | b8e82f045f9c61944f101175452957f07d4475c1 |
| docs/adr/0025-adopt-g01-v21-canonical-platform-naming.md | absent | 67b11af2d5fb6640fef0851aed7fc2df9535c03a |

| Planning inventory | Total | Candidate in scope | Proposed exclusions |
| --- | ---: | ---: | ---: |
| Original base (historical) | 217 | 170 | 47 |
| Stage 3 branch (actual) | 226 | 170 | 56 |
| Current main (projected scope) | 218 | 170 | 48 |
| Main plus nine framework paths (prospective) | 227 | 170 | 57 |

The prospective extra exclusion is the new ADR 0025 (R2 governance input, retain criterion reference; no product execution proposed). No approval is inferred. Current catalog retains exact branch/historical inventory and all Stage 3 stable IDs (3416 total, 3047 active, 369 retired, 0 needs-expansion). Do not rewrite historical pins or represent projected counts as observed current branch scope. To import main's governance changes without authoring new R2 content, obtain recorded Owner confirmation on issue/PR under H02 §5.4.2 before the R2-touching branch sync; use non-rewriting merge/update with exact inherited main blobs, then verify the 227-path tree, refresh live catalog inventory and current applicable local criterion references, preserve historical observations, rerun independent structural and semantic checks. This supplement deliberately changes only framework prose; no Git branch merge, no governance edit, no schema/definition/example byte changes. Final execution source/build/fixture freeze remains separate.

[C2 response on #171](https://github.com/Irvantri-Standards/standards-pageworks/issues/171#issuecomment-7536244954) answers C-Q01–07 (all Agree with changes), proposes explicit field/projection deltas, 16 synthetic semantic test vectors with expected outcomes and Owner decision list. It is coordination evidence, not executed test results or agreement by C. No independent schema rerun, local npm check or browser work performed in this supplement; prior Stage 3 checks remain exact-commit evidence. New docs-only PR checks, if triggered, do not prove semantic or inspection execution. #168 remains blocked. Do not merge #167.

## Post-synchronization planning status (historical, before machine reconciliation; 2026-12-09 WITA)

The authorized synchronization is complete at `302743288cf23dc61f298e17bc9d507950a2dccb` (main `3ceb4ba3391fc8a498c305738962a6823b21d855`), with 228 paths: 219 exact main blobs plus nine framework files at the synchronized head. ADR 0025 and [ADR 0026](../../adr/0026-pilot-inspection-scope-assurance-and-evidence-policy.md) are effective. The machine catalog and examples still have the earlier pins; the catalog records 226 paths, 170 in-scope candidates, 56 proposed exclusions (38 R2). Proposed reconciliation is 228 / 170 / 58 (40 R2), not an approved scope. Do not use either as an execution freeze.

The R0 catalog candidate was constructed in memory: 1,460 active subject-local criteria re-pinned to exact main, 51 missing active source entries added to the registry, both ADRs retained as reference-only criterion inputs, three changed governance blob observations and two new inventory observations, all 3,416 stable definition IDs and 369 retired rows preserved. A direct Git blob write returned an HTTP/2 body error for the 5,265,337-character candidate; no catalog or example bytes were changed. Local Git access also failed DNS resolution. This is a prepared transformation, not a committed or structurally validated catalog. Reconcile machine files and regenerate the illustrative Pending snapshots together before independent review. Full Draft 2020-12 validation and semantic checks on the resulting exact commit remain outstanding. No inspection, merge, exclusion approval or additional R2 synchronization is authorized.

Checks in this session were in-memory parsing and invariant assertions (not a standard schema validator): 228 unique path observations expected, 170 candidate in scope, 40 proposed R2 exclusions, 1,460 local pin updates, 51 registry additions, unchanged 369 retired rows and 3,416 definitions. The previous successful CI/E2E workflows apply to the synchronization head, not this documentation update, and no browser execution is inferred. No local npm run check. Follow the exact reconciliation inputs in [PR #167](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7536622838).

## Independent review and current planning baseline (2026-12-09 WITA)

The machine reconciliation was committed at `c9bcdd5203efc601bb473b0cc5a840a5cc13053a`. The [independent Gemini (Task) review](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7537211649) confirmed 228 paths (219 main and nine framework), 170 candidate in scope, 58 proposed exclusions (40 R2, nine R1, nine R0), 83 registry sources, 3,416 stable definitions (3,047 active, 369 unchanged retired, zero needing expansion), all 27 baseline findings and T1–T6, reciprocal mapping, and both Pending-only examples. Main and active local criteria pin `3ceb4ba3391fc8a498c305738962a6823b21d855`; the original Pageworks pin `4551085e5c94ce68482ff4dab4ab11a4b2d6e97d` and historical framework observations remain distinct. The author follow-up synchronizes the machine planning pin (FR-167-08) while retaining the original pin in catalog limitations. None of these numbers is an approved freeze scope. The review recommendation was Changes Required (FR-167-08–11), not planning acceptance. The policy/prose corrections and proposed individual exclusion schedule are documented here and in the Plan; the catalog now mirrors all 58 individual reference-only proposals (FR-167-11). Independent re-review remains outstanding. C2 contract agreement, individual Owner scope/flags/roles, execution capability and evidence feasibility remain separate gates. No #168 execution or merge authorization.

### Recorded reviewer evidence (not rerun by this author)

At `c9bcdd5203efc601bb473b0cc5a840a5cc13053a` the reviewer reported Python 3.11.2 / jsonschema 4.26.0: metaschema passed, zero errors for three input objects, 26/26 existing vectors and 4/4 additional negative vectors matched, six semantic gaps confirmed structurally valid (duplicate run IDs, backlinks, revision-one correctionOf, invalid calendar instant, mismatched build, unknown fixture). Node v22.23.5 check-static passed; local full npm check unavailable due dependency-install timeout/Bun missing. Exact-head verify, E2E (docs-only skip) and Workers Builds succeeded. SHA-256: catalog `61ea03eb63197ca109056f53c5f1b7c997a2c43857b5a834a831592a9d519827`; Pageworks example `cc044eb1f4c3a0242bb7174f8bb9dac23f088d6980fc5edf205af92f254a4b9f`; publication example `157b3817f4096a0d1a8b05b9081aa630db166b1969a3cebe26ef796990430d4d`; schema `464a661b67dd8c192d2e86b0314e655dd9cf69e9032575a283b5d4cf30280ab6`. Other exact digests and commands: [review](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7537211649). No claim of validation of later commits or actual inspection. Author corrections require fresh independent acceptance.


## Author follow-up for FR-167-08 and FR-167-11

Platform: ChatGPT (Codex / Work / Web) (Codex). Starting head `fd83ba68b82eee732374691ecca1fac2710a2357`; synchronized Pageworks planning pin `3ceb4ba3391fc8a498c305738962a6823b21d855`. The original `4551085e5c94ce68482ff4dab4ab11a4b2d6e97d` is explicitly retained in catalog limitations. Historical per-path observations, including the nine framework observations at `ade2da6cc4023339b1a9478b062e9361d533692f`, are preserved.

The Plan and machine inventory agree on all 58 path/risk/rationale triples. Review distinguished product behavior from applicable read-only checks. The README actually embeds the local documentation lockup, so reviewing the product branding cannot cover that use. Issue intake config enables blank issues and defines no contact links; an example issue cannot establish that config. The task and PR templates need direct review of prompts and defaults. The pinned rollback runbook names the Worker, assigns action to the Owner, and uses the manifest SHA plus the prior version ID; checking workflow failure routing alone cannot establish procedure readiness. EditorConfig needs a source formatting review. A literal `window.open` search in `src` found no call, while the export helper sets `rel = 'noopener'`; retain a direct reachability and opener-safeguard review where applicable. Nine rationales were strengthened in both records to state these checks explicitly. Retain all 58 as candidate reference-only proposals with these alternatives. Reinclude any affected path or case if its applicable checks cannot be covered at approved freeze.

### Executed validation

Windows, Python 3.13.17 / jsonschema 4.26.0, Node v26.14.0. A temporary local harness read staged Git bytes via `git show :docs/audits/framework/<file>` and the same bytes after commit via `git show HEAD:docs/audits/framework/<file>`. Commands and primitives:

```powershell
python -u "$env:TEMP/verify_pr167.py" HEAD
git ls-tree -rz fd83ba68b82eee732374691ecca1fac2710a2357
git ls-tree -rz 3ceb4ba3391fc8a498c305738962a6823b21d855
git ls-tree -rz ade2da6cc4023339b1a9478b062e9361d533692f
git diff --check HEAD^ HEAD
npm run check
node scripts/e2e/verify-pageworks.mjs
```

Harness SHA-256 `71e75791d8a6e978fb3684f694bc1b225aea1aa095a9d517288e22ddf13a7a83`. The temporary harness is outside Git. It used strict `json.loads` with a duplicate-key hook, `Draft202012Validator.check_schema` and `iter_errors` on the complete inputs. Each earlier shape vector was reconstructed in memory from the exact examples, using synthetic pins, roles and evidence. Results: four strict JSON parses and the metaschema passed, zero errors for each candidate input, 26/26 Stage 1/2 vectors matched and 4/4 Stage 3 shape negatives rejected.

| Input | Git bytes | SHA-256 |
| --- | ---: | --- |
| `coverage-definitions.json` | 5,271,302 | `78c9c08f6a70ec49f8059535c0d15da30da77e8ebcb408733e2bd9922651c3d5` |
| `ledger.schema.json` | 38,979 | `464a661b67dd8c192d2e86b0314e655dd9cf69e9032575a283b5d4cf30280ab6` |
| `example-pageworks-ledger.json` | 11,043 | `cc044eb1f4c3a0242bb7174f8bb9dac23f088d6980fc5edf205af92f254a4b9f` |
| `example-publication-ledger.json` | 2,432 | `157b3817f4096a0d1a8b05b9081aa630db166b1969a3cebe26ef796990430d4d` |

- Catalog controls passed for all 228 paths, 219 synchronized main blobs and nine historically observed framework blobs. Verified all 58 proposal triples against the Plan, R2 classification against CODEOWNERS and exact `INV:` alternative case IDs against active rows.
- All 3,416 definition rows are byte-identical to the start, including all 369 retired records. ID lineage through the 270-, 1,031- and 3,416-row revisions, inventory reciprocity, 25 coverage groups, 83 source entries (60 synchronized local refs), active criterion refs, all 27 finding IDs and T1–T6 passed. Both illustrative ledgers are byte-identical and Pending-only. All four Pageworks embedded definitions and eight inventory refs reconcile; the publication example remains portable.
- Eight schema-valid semantic negatives were rejected by targeted local checks. These covered duplicate row ID, broken backlink, revision-one predecessor, impossible timestamp, different build SHA, unknown executed fixture, duplicate fixture pin and unapproved build URL. Six additional synthetic negatives exercised duplicate context under a fresh row ID, unknown embedded definition, wrong predecessor run and digest, and mismatched fixture and evidence bytes. Matched the documented denominator vector (6 applicable, 3/6 complete, 2/3 executed pass rate, 3/6 unverified, 1/7 N/A) and zero-denominator handling.
- `npm run check` passed TypeScript, all 207 unit tests, build and static/dist checks. Local `node scripts/e2e/verify-pageworks.mjs` exited 1 at startup because `playwright` was unavailable. No browser or PDF inspection evidence was generated.

These targeted author controls do not exercise the full future semantic validator or renderer. Actual emitter/target behavior, chronological run attestations, independent access and authorization, applicability and approved exclusions, deterministic rendered output and real evidence retrieval remain freeze/review inputs. No inspection results, exclusion approvals, Workstream C agreement or #168 execution are recorded here. Request independent re-review on the corrected head; PR #167 stays draft with Refs #158.
