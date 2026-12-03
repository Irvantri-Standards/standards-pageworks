// E02 §5.2.2 controlled status to B02 semantic tone, shared by the UI status
// badge (main bundle) and the document page frame. Kept dependency-free so the
// Workspace Home bundle does not pull in document-layout modules.

export type StatusTone = 'informative' | 'warning' | 'success' | 'danger';

/** E02 §5.2.2 controlled status to B02 semantic role. */
export const STATUS_TONES: Readonly<Record<string, StatusTone>> = {
  Planned: 'informative',
  Draft: 'warning',
  'In Review': 'informative',
  Approved: 'success',
  'Sync Required': 'warning',
  Deprecated: 'danger',
};

export function getStatusTone(status: string): StatusTone {
  return STATUS_TONES[String(status || '').trim()] ?? 'warning';
}
