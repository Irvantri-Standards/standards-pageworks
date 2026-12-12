// Draft capability probe for the Pilot 1 X01 pure-rule rows (cover-fit-title, cover-fit-panel, page-overflow). Not an accepted harness.
// Usage: SUBJECT_ROOT=<approved subject checkout> node --import tsx <this file> (run from the subject checkout)
const { addCoverOverflowIssues, addPageOverflowIssues } = await import(process.env.SUBJECT_ROOT + '/src/utils/preflight.ts');
const base = () => ({ sectionsWithChecks: [{ id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' }, { id: 'ch1', group: 'chapters', label: 'One', type: 'prose', body: '' }] as any[], allIssues: [] as any[] });
const sum = (r: any) => ({ perSection: r.sectionsWithChecks.map((s: any) => [s.id, (s.items || s.issues || s.checks || []).length]), all: r.allIssues.map((i: any) => ({ ...i })) });
const out: any = {};
out.titleViolating = sum(addCoverOverflowIssues(base(), { titlesOverflow: true, panelOverlap: false }));
out.titleControl = sum(addCoverOverflowIssues(base(), { titlesOverflow: false, panelOverlap: false }));
out.panelViolating = sum(addCoverOverflowIssues(base(), { titlesOverflow: false, panelOverlap: true }));
out.panelControl = sum(addCoverOverflowIssues(base(), { titlesOverflow: false, panelOverlap: false }));
out.nullFit = sum(addCoverOverflowIssues(base(), null));
const page = (overflow: boolean, n: number) => ({ sec: { id: 'ch1' }, pageNum: n, overflow, slice: { kind: 'prose', startLine: 3 } }) as any;
out.pageViolating = sum(addPageOverflowIssues(base(), [page(false, 1), page(true, 2)]));
out.pageControl = sum(addPageOverflowIssues(base(), [page(false, 1), page(false, 2)]));
console.log(JSON.stringify(out, null, 1));
