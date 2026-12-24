# Draft tool: assembles the Pilot 1 freeze material (resolver, loose Git objects, trust file, frozen Ledger) from the committed draft. Usage: python build.py <out dir> [<attestation facts file>]. Reads this checkout and the Standards Design checkout named by STANDARDS_DESIGN_ROOT (default: a sibling standards-design folder). Not an accepted harness; produces nothing authoritative without the Owner's attestation.
import json,sys,os,hashlib,subprocess,shutil,copy
REPO=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),*['..']*5)); sys.path.insert(0,REPO+'/scripts/inspection')
from inspection_core import freeze_payload,projection,digest,without
from local_trust import references,identity
OUT=sys.argv[1]; ATT=sys.argv[2] if len(sys.argv)>2 else None   # ATT = attestation facts file or None
F=REPO+'/docs/audits/framework/pilot1-freeze-draft/'
sha=lambda b:hashlib.sha256(b).hexdigest()
led=json.load(open(F+'ledger-draft.json'))
scope=projection('freeze-v1',freeze_payload(led))
repos={'github.com/Irvantri-Standards/standards-pageworks':REPO,'github.com/Irvantri-Standards/standards-design':os.environ.get('STANDARDS_DESIGN_ROOT') or os.path.join(os.path.dirname(REPO),'standards-design')}
# artifact index by sha
idx={}
for base,_,fs in os.walk(REPO+'/docs'):
    for f in fs:
        p=os.path.join(base,f)
        try: idx.setdefault(sha(open(p,'rb').read()),p)
        except Exception: pass
extra=sys.argv[3:] ; 
for p in extra: idx.setdefault(sha(open(p,'rb').read()),p)
shutil.rmtree(OUT,ignore_errors=True); os.makedirs(OUT+'/m')
# attestation
approval=None; facts=None
if ATT:
    b=open(ATT,'rb').read(); facts=json.loads(b); shutil.copy(ATT,OUT+'/m/attestation.json')
    approval={'kind':'attestation','namespace':'standards-pageworks/pilot1','revision':'freeze-r1','objectId':'freeze-attestation.json','sha256':sha(b),'label':'Owner freeze attestation'}
    idx[sha(b)]=OUT+'/m/attestation.json'
frozen=copy.deepcopy(led); frozen['state']='frozen'; frozen['scopeDigest']=scope
if approval: frozen['approvalRef']=approval
cats={}
def add(ref,checks,binding=scope,principal=None):
    k=identity(ref); e=cats.setdefault(k,{'ref':ref,'rcp':{}}); r=e['rcp'].setdefault((binding,principal),set()); r|=set(checks)
add(led['schemaRef'],{'provenance'}); add(led['definitionRef'],{'provenance'})
add(led['planRef'],{'narrative','approved-plan','inventory-reconciliation'})
add(led['pins']['subjectRef'],{'provenance','actual-subject'})
for r in led['pins']['criteriaRefs']: add(r,{'provenance','criterion-status'})
for r in led['policy']['policyRefs']: add(r,{'approved-policy'})
for f in led['fixturePins']: add(f['reference'],{'provenance','actual-fixture'})
for i in led['inventory']: add(i['reference'],{'provenance','subject-inventory'})
b=led['pins']['build']; add(b['manifestRef'],{'provenance','build-parity'})
for role,e in led['roles'].items():
    add(e['authorityRef'],{'authority',role},principal=e['principalId'])
    for c in e['capabilityRefs']: add(c,{'capability'},principal=e['principalId'])
if approval:
    add(approval,{'authority','independence','freeze'},binding=digest(facts),principal=facts['actorId'])
# make sure every reference in the freeze payload is covered
for r in references(freeze_payload(led)):
    assert identity(r) in cats,('uncovered',r)
def blob(ref):
    k=ref['kind']
    if k=='git-file': return subprocess.check_output(['git','-C',repos[ref['namespace']],'show',ref['commit']+':'+ref['path']])
    if k=='git-commit': return subprocess.check_output(['git','-C',repos[ref['namespace']],'cat-file','commit',ref['commit']])
    p=idx.get(ref['sha256']); assert p,('no artifact',ref['objectId']); return open(p,'rb').read()
entries=[];receipts=[];n=0
for k,e in cats.items():
    ref=e['ref']; data=blob(ref)
    if 'sha256' in ref: assert sha(data)==ref['sha256'],('digest',ref.get('path') or ref['objectId'])
    n+=1; rel=f'm/{n}.bin'; open(f'{OUT}/{rel}','wb').write(data)
    proofs=[]
    for (binding,principal),checks in e['rcp'].items():
        rid=f'r{len(receipts)+1}'
        receipts.append({'id':rid,'verifier':'owner-bootstrap-process','principal':principal or 'claude-pageworks-200-inspector','time':(facts['decidedAt'] if facts else '2026-12-12T00:00:00+00:00'),'identityDigest':k,'byteDigest':sha(data),'checks':sorted(checks|{'immutable'}),'binding':binding}); proofs.append(rid)
    entries.append({'identity':ref,'relativePath':rel,'proofRefs':proofs})
# loose git objects per namespace
gobj={}
need={}
for r in references(freeze_payload(led)):
    if r['kind'].startswith('git-'): need.setdefault(r['namespace'],set()).add(r['commit'])
for ns,commits in need.items():
    d='g/'+ns.split('/')[-1]; os.makedirs(f'{OUT}/{d}')
    objs=subprocess.check_output(['git','-C',repos[ns],'rev-list','--objects']+sorted(commits))
    pack=subprocess.run(['git','-C',repos[ns],'pack-objects','--stdout'],input=objs,capture_output=True,check=True).stdout
    tmp=OUT+'/_tmp'; subprocess.run(['git','init','-q','--bare',tmp],check=True)
    subprocess.run(['git','-C',tmp,'unpack-objects','-q'],input=pack,check=True)
    shutil.copytree(tmp+'/objects',f'{OUT}/{d}',dirs_exist_ok=True,ignore=shutil.ignore_patterns('pack','info')); shutil.rmtree(tmp)
    gobj[ns]=d
json.dump({'entries':entries,'gitObjects':gobj},open(OUT+'/resolver.json','w'),indent=2)
trust={'process':'owner-bootstrap-process','verifiers':[{'id':'owner-bootstrap-process','method':'Repository Owner written assertion (Claude working session, 2026-12-12) under ADR 0030','from':'2026-12-11T00:00:00+00:00','until':'2027-12-31T00:00:00+00:00'}],'receipts':receipts,'history':[{'runId':led['runId'],'scopeRevision':led['scopeRevision'],'workingHead':None,'finalizedHead':None}]}
tb=(json.dumps(trust,indent=2,ensure_ascii=False)+'\n').encode(); open(OUT+'/trust.json','wb').write(tb)
open(OUT+'/ledger-frozen.json','w',encoding='utf-8',newline='').write(json.dumps(frozen,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({'scopeDigest':scope,'trustSha256':sha(tb),'refs':len(cats),'receipts':len(receipts)}))
