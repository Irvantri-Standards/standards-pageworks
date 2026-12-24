import { PreservedData, readPreservedData } from '../utils/storage';
import { downloadTextFile, sanitizeFilenamePart } from '../utils/exportFiles';
import { ArrowDownTrayIcon, TrashIcon } from './Icons';

interface PreservedDataNoticeProps {
  items: PreservedData[];
  onDelete: (item: PreservedData) => void;
}

const BUTTON_CLASS =
  'min-h-space-11 px-space-3 inline-flex items-center gap-space-2 rounded-sm text-label-lg underline hover:opacity-80 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

function formatSize(chars: number): string {
  return chars >= 1024 * 1024
    ? `${(chars / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(chars / 1024))} KB`;
}

/** Lets a person download unreadable saved work that was kept, then delete it to free space. */
export function PreservedDataNotice({ items, onDelete }: PreservedDataNoticeProps) {
  if (items.length === 0) return null;

  const handleDownload = (item: PreservedData, index: number) => {
    const name = sanitizeFilenamePart(item.label, 'data');
    const date = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      readPreservedData(item.key),
      `pageworks-damaged-${name}-${index + 1}-${date}.txt`,
      'text/plain;charset=utf-8'
    );
  };

  return (
    <section
      id="preserved-data-notice"
      aria-labelledby="preserved-data-title"
      className="shrink-0 px-space-4 py-space-3 bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg border-b border-border-default dark:border-dark-surface-muted text-body-md"
    >
      <h2 id="preserved-data-title" className="text-label-lg">
        Damaged work was kept
      </h2>
      <p>
        Pageworks could not read some saved work. Download a copy, then delete it here to free
        browser storage.
      </p>
      <ul>
        {items.map((item, index) => {
          const name = `${item.label} ${items.length > 1 ? `${index + 1} ` : ''}(${formatSize(item.chars)})`;
          return (
            <li key={item.key} className="flex flex-wrap items-center gap-x-space-3">
              <span>{name}</span>
              <button
                type="button"
                onClick={() => handleDownload(item, index)}
                aria-label={`Download damaged data: ${name}`}
                className={BUTTON_CLASS}
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
                Download
              </button>
              <button
                type="button"
                onClick={() => onDelete(item)}
                aria-label={`Delete damaged data: ${name}`}
                className={BUTTON_CLASS}
              >
                <TrashIcon className="w-4 h-4" />
                Delete
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
