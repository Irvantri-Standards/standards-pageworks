// Draft probe: engine side of the cover field, length-boundary and waiver rows. Not an accepted harness.
// Run from the approved subject checkout: node --import tsx <this file> <subjectRoot> <repoRoot>
import fs from 'node:fs';
import path from 'node:path';
const [subject, repo] = process.argv.slice(2);
const J = (p) => JSON.parse(fs.readFileSync(path.join(repo, 'docs/audits/framework', p)));
const pre = J('pilot1-storage-import-inputs/cover-preflight-inputs.json'), bnd = J('pilot1-storage-import-inputs/cover-boundary-inputs.json'), bundle = J('pilot1-reconciliation/workspace-roundtrip.pageworks.json');
const { runDocumentPreflight } = await import(path.join(subject, 'src/utils/preflight.ts'));
const d0 = bundle.items.find((x) => x.id === pre.documentId).draft;
function lines(over) {
  const d = JSON.parse(JSON.stringify(d0)); Object.assign(d.cover, over);
  const r = runDocumentPreflight({ cover: d.cover, sections: d.sections, distributionRows: d.distributionRows, revisionRows: d.revisionRows, distIncludePdf: true, revIncludePdf: true });
  return [...r.allIssues.map((i) => `${i.standard ?? ''}|${i.msg}`), ...r.sectionsWithChecks.flatMap((s) => (s.checkItems ?? []).map((i) => `${i.standard ?? ''}|${i.msg}`))];
}
const base = { ...pre.controlOverrides, ...bnd.controlOverrides };
const out = { control: lines(base), fields: {}, length: {}, waiver: {} };
const preCtl = lines(pre.controlOverrides);
out.fieldControl = preCtl;
for (const [n, c] of Object.entries(pre.cases)) out.fields[n] = c.values.map((v) => { const l = lines({ ...pre.controlOverrides, [c.field]: v }); return { value: v, hit: l.some((x) => x.includes(c.message)), tag: l.some((x) => x.includes(c.message) && x.startsWith(c.rule)), ctl: preCtl.some((x) => x.includes(c.message)) }; });
for (const [n, c] of Object.entries(bnd.lengthBoundaries)) {
  const atMax = c.control || c.repeat.repeat(c.max), over = c.trigger || c.repeat.repeat(c.max + 1);
  const f = (l) => l.filter((x) => /characters; it fits/.test(x));
  out.length[n] = { max: c.max, atMaxLen: atMax.length, overLen: over.length, atMaxLines: f(lines({ ...base, [c.field]: atMax })), overLines: f(lines({ ...base, [c.field]: over })) };
}
for (const [n, c] of Object.entries(bnd.waiverChecks)) out.waiver[n] = c.values.map((v) => { const l = lines({ ...base, [c.field]: v }); return { value: v, hit: l.some((x) => x.includes(c.message)), tag: l.some((x) => x.includes(c.message) && x.startsWith('E02 §5.3.5')), ctl: out.control.some((x) => x.includes(c.message)) }; });
console.log(JSON.stringify(out, null, 1));
