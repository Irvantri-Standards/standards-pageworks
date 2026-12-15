import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getEdgeSelectIndex,
  getInitialSelectIndex,
  getNextSelectIndex,
  resolveSelectKeyAction,
  scrollActiveOptionIntoView,
  SelectListboxOption,
  shouldCloseOnContainerBlur,
} from './selectListbox';

const FORMAT_OPTIONS: SelectListboxOption[] = [
  { value: 'all' },
  { value: 'document' },
  { value: 'presentation' },
];

const MIXED_DISABLED_OPTIONS: SelectListboxOption[] = [
  { value: 'first-disabled', disabled: true },
  { value: 'alpha' },
  { value: 'mid-disabled', disabled: true },
  { value: 'beta' },
  { value: 'last-disabled', disabled: true },
];

const ALL_DISABLED_OPTIONS: SelectListboxOption[] = [
  { value: 'a', disabled: true },
  { value: 'b', disabled: true },
];

test('Tab and Shift+Tab close an open listbox without preventDefault or focus restoration', () => {
  const tabAction = resolveSelectKeyAction({
    key: 'Tab',
    open: true,
    options: FORMAT_OPTIONS,
    value: 'all',
    activeIdx: 0,
  });
  assert.deepEqual(tabAction, {
    type: 'close-tab',
    preventDefault: false,
    restoreFocus: false,
  });

  // Closed listbox ignores Tab completely.
  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'Tab',
      open: false,
      options: FORMAT_OPTIONS,
      value: 'all',
      activeIdx: 0,
    }),
    { type: 'noop' }
  );
});

test('Escape closes an open listbox with preventDefault, stopPropagation, and focus restoration', () => {
  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'Escape',
      open: true,
      options: FORMAT_OPTIONS,
      value: 'document',
      activeIdx: 1,
    }),
    {
      type: 'close-escape',
      preventDefault: true,
      stopPropagation: true,
      restoreFocus: true,
    }
  );

  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'Escape',
      open: false,
      options: FORMAT_OPTIONS,
      value: 'document',
      activeIdx: 1,
    }),
    { type: 'noop' }
  );
});

test('ArrowDown and ArrowUp open closed listboxes on the selected enabled option and wrap when open', () => {
  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'ArrowDown',
      open: false,
      options: FORMAT_OPTIONS,
      value: 'document',
      activeIdx: 0,
    }),
    { type: 'open', activeIdx: 1, preventDefault: true }
  );

  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'ArrowUp',
      open: false,
      options: FORMAT_OPTIONS,
      value: 'presentation',
      activeIdx: 0,
    }),
    { type: 'open', activeIdx: 2, preventDefault: true }
  );

  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'ArrowDown',
      open: true,
      options: FORMAT_OPTIONS,
      value: 'all',
      activeIdx: 2,
    }),
    { type: 'move', activeIdx: 0, preventDefault: true }
  );

  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'ArrowUp',
      open: true,
      options: FORMAT_OPTIONS,
      value: 'all',
      activeIdx: 0,
    }),
    { type: 'move', activeIdx: 2, preventDefault: true }
  );
});

test('Disabled options are skipped across initial focus, ArrowDown, ArrowUp, Home, End, and Enter/Space', () => {
  assert.equal(getEdgeSelectIndex(MIXED_DISABLED_OPTIONS, 'first'), 1);
  assert.equal(getEdgeSelectIndex(MIXED_DISABLED_OPTIONS, 'last'), 3);
  assert.equal(getInitialSelectIndex(MIXED_DISABLED_OPTIONS, 'first-disabled'), 1);
  assert.equal(getInitialSelectIndex(MIXED_DISABLED_OPTIONS, 'beta'), 3);
  assert.equal(getNextSelectIndex(MIXED_DISABLED_OPTIONS, 1, 1), 3);
  assert.equal(getNextSelectIndex(MIXED_DISABLED_OPTIONS, 3, 1), 1);
  assert.equal(getNextSelectIndex(MIXED_DISABLED_OPTIONS, 1, -1), 3);
  assert.equal(getNextSelectIndex(MIXED_DISABLED_OPTIONS, 3, -1), 1);

  // Home and End land on first and last enabled options.
  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'Home',
      open: true,
      options: MIXED_DISABLED_OPTIONS,
      value: 'beta',
      activeIdx: 3,
    }),
    { type: 'move', activeIdx: 1, preventDefault: true }
  );
  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'End',
      open: true,
      options: MIXED_DISABLED_OPTIONS,
      value: 'alpha',
      activeIdx: 1,
    }),
    { type: 'move', activeIdx: 3, preventDefault: true }
  );

  // Enter and Space select an enabled active option, but never select a disabled option.
  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'Enter',
      open: true,
      options: MIXED_DISABLED_OPTIONS,
      value: 'alpha',
      activeIdx: 3,
    }),
    { type: 'select', index: 3, preventDefault: true }
  );
  assert.deepEqual(
    resolveSelectKeyAction({
      key: ' ',
      open: true,
      options: MIXED_DISABLED_OPTIONS,
      value: 'alpha',
      activeIdx: 2,
    }),
    { type: 'noop', preventDefault: true }
  );

  // Empty and all-disabled option lists never throw or produce NaN.
  assert.equal(getInitialSelectIndex([], 'all'), -1);
  assert.equal(getInitialSelectIndex(ALL_DISABLED_OPTIONS, 'a'), -1);
  assert.equal(getNextSelectIndex(ALL_DISABLED_OPTIONS, 0, 1), -1);
  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'ArrowDown',
      open: true,
      options: ALL_DISABLED_OPTIONS,
      value: 'a',
      activeIdx: -1,
    }),
    { type: 'noop', preventDefault: true }
  );

  // Disabled trigger ignores all keys.
  assert.deepEqual(
    resolveSelectKeyAction({
      key: 'ArrowDown',
      open: false,
      disabled: true,
      options: FORMAT_OPTIONS,
      value: 'all',
      activeIdx: 0,
    }),
    { type: 'noop' }
  );
});

test('shouldCloseOnContainerBlur dismisses only when open, focus leaves container, and no option pointer-down is active', () => {
  const insideNode = {} as Node;
  const outsideNode = {} as Node;
  const container = {
    contains: (node: Node | null) => node === insideNode,
  };

  // Closes when focus moves to an outside element.
  assert.equal(
    shouldCloseOnContainerBlur({
      open: true,
      container,
      relatedTarget: outsideNode,
    }),
    true
  );

  // Closes when focus moves to null (e.g. clicking non-focusable background or programmatic blur).
  assert.equal(
    shouldCloseOnContainerBlur({
      open: true,
      container,
      relatedTarget: null,
    }),
    true
  );

  // Stays open when focus remains inside the container.
  assert.equal(
    shouldCloseOnContainerBlur({
      open: true,
      container,
      relatedTarget: insideNode,
    }),
    false
  );

  // Stays open during a pointer-down on an option so onClick can complete.
  assert.equal(
    shouldCloseOnContainerBlur({
      open: true,
      container,
      relatedTarget: null,
      isPointerDownOnOption: true,
    }),
    false
  );

  // No-op when already closed.
  assert.equal(
    shouldCloseOnContainerBlur({
      open: false,
      container,
      relatedTarget: outsideNode,
    }),
    false
  );
});

test('scrollActiveOptionIntoView calls scrollIntoView({ block: "nearest" }) on the active option', () => {
  const calls: Array<{ idx: number; opts?: ScrollIntoViewOptions }> = [];
  const listbox = {
    querySelectorAll: (selector: string) => {
      assert.equal(selector, '[role="option"]');
      return [0, 1, 2].map((idx) => ({
        scrollIntoView: (opts?: ScrollIntoViewOptions) => {
          calls.push({ idx, opts });
        },
      }));
    },
  };

  assert.equal(scrollActiveOptionIntoView(listbox, 2), true);
  assert.deepEqual(calls, [{ idx: 2, opts: { block: 'nearest' } }]);

  // Handles out-of-bounds, negative indices, and null listboxes safely.
  assert.equal(scrollActiveOptionIntoView(listbox, -1), false);
  assert.equal(scrollActiveOptionIntoView(listbox, 5), false);
  assert.equal(scrollActiveOptionIntoView(null, 0), false);
});
