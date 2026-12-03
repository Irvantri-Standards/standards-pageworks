import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COVER_FIELDS,
  coverDisplay,
  EMPTY_MARK,
  getCoverLengthIssues,
  getWaiverDisclosure,
  getWaiverIssues,
} from './coverFields';
import type { DocumentCover } from '../types/pageworks';

const cover = (over: Partial<DocumentCover> = {}): DocumentCover => ({
  'cov-title': 'Supplier Onboarding Procedure',
  'cov-subtitle': '',
  'cov-id': 'PRC-014',
  'cov-version': 'v1.0.0',
  'cov-status': 'Approved',
  'cov-category': 'Procedure',
  'cov-date': '2026-11-30',
  'cov-next-review': '2027-11-30',
  'cov-owner': 'Owner Name',
  'cov-approver': 'Approver Name',
  'cov-classification': 'Internal',
  'cov-waiver': false,
  ...over,
});

test('every cover text field declares a label, a placeholder and a character limit (E01 §5.5.4)', () => {
  for (const [key, spec] of Object.entries(COVER_FIELDS)) {
    assert.ok(spec.label.length > 0, `${key} label`);
    assert.ok(spec.placeholder.length > 0, `${key} placeholder`);
    assert.ok(Number.isInteger(spec.maxLength) && spec.maxLength > 0, `${key} maxLength`);
  }
  assert.equal(COVER_FIELDS['cov-date'].label, 'Issue date');
});

test('blank values display as the explicit empty marker, never a sample value', () => {
  const c = cover({ 'cov-id': '  ', 'cov-version': '' });
  assert.equal(coverDisplay(c, 'cov-id'), EMPTY_MARK);
  assert.equal(coverDisplay(c, 'cov-version'), EMPTY_MARK);
  assert.equal(coverDisplay(c, 'cov-title'), 'Supplier Onboarding Procedure');
});

test('over-long values (for example from an import) name the field and its limit', () => {
  assert.deepEqual(getCoverLengthIssues(cover()), []);
  const issues = getCoverLengthIssues(cover({ 'cov-title': 'x'.repeat(121) }));
  assert.equal(issues.length, 1);
  assert.equal(issues[0].fieldId, 'cov-title');
  assert.equal(issues[0].standard, 'E01 §5.5.4');
  assert.match(issues[0].msg, /^Document title is 121 characters; it fits 120\./);
});

test('an active waiver needs an A04 record ID and a valid, unexpired date (E02 §5.3.5)', () => {
  assert.deepEqual(getWaiverIssues(cover()), []);
  const missing = getWaiverIssues(cover({ 'cov-waiver': true }));
  assert.deepEqual(
    missing.map((i) => i.fieldId),
    ['cov-waiver-id', 'cov-waiver-expiry']
  );
  assert.deepEqual(
    getWaiverIssues(cover({ 'cov-waiver': true, 'cov-waiver-id': 'REC-A04-012', 'cov-waiver-expiry': '2027-03-31' })),
    []
  );
  assert.equal(
    getWaiverIssues(cover({ 'cov-waiver': true, 'cov-waiver-id': 'REC-A04-000', 'cov-waiver-expiry': '2027-03-31' }))[0]
      .fieldId,
    'cov-waiver-id'
  );
  const expired = getWaiverIssues(
    cover({ 'cov-waiver': true, 'cov-waiver-id': 'REC-A04-012', 'cov-waiver-expiry': '2026-01-31' })
  );
  assert.equal(expired.length, 1);
  assert.match(expired[0].msg, /^Waiver expired on 2026-01-31/);
});

test('the cover discloses the waiver ID and expiry, or nothing when no waiver applies', () => {
  assert.equal(getWaiverDisclosure(cover()), null);
  assert.equal(
    getWaiverDisclosure(cover({ 'cov-waiver': true, 'cov-waiver-id': 'REC-A04-012', 'cov-waiver-expiry': '2027-03-31' })),
    'Waiver REC-A04-012 · expires 2027-03-31'
  );
  assert.equal(getWaiverDisclosure(cover({ 'cov-waiver': true })), 'Waiver — · expires —');
});
