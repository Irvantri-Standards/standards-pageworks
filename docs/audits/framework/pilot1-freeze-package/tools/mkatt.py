import json,os,sys
REPO=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),*['..']*5)); sys.path.insert(0,REPO+'/scripts/inspection')
from inspection_core import freeze_payload,projection
L=REPO+'/docs/audits/framework/pilot1-freeze-draft/ledger-draft.json'
l=json.load(open(L)); scope=projection('freeze-v1',freeze_payload(l))
covered=[l['runId']]+[e['inventoryId'] for e in l['exclusions']]+[r['definition']['id'] for r in l['rows'] if r['overrides']]+[r['id'] for r in l['rows'] if r['disposition']=='N/A']
f={'factsVersion':'0.2.0-pilot','decision':'freeze','runId':l['runId'],'scopeRevision':l['scopeRevision'],'revision':l['revision'],'actorId':l['roles']['approver']['principalId'],'role':'approver','decidedAt':sys.argv[2],'subjectRef':l['pins']['subjectRef'],'planRef':l['planRef'],'schemaRef':l['schemaRef'],'definitionRef':l['definitionRef'],'scopeDigest':scope,'targetType':'freeze-v1','targetDigest':scope,'coveredIds':covered,'evidenceRefs':[],'statement':sys.argv[3]}
open(sys.argv[1],'w',encoding='utf-8',newline='').write(json.dumps(f,indent=2,ensure_ascii=False)+'\n'); print(len(covered))
