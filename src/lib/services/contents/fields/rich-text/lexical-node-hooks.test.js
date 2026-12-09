// @vitest-environment happy-dom
/* eslint-disable jsdoc/require-jsdoc */

import { createEditor } from 'lexical';
import { describe, expect, it, vi } from 'vitest';

import { createLexicalNodeRegistrar } from '$lib/services/contents/fields/rich-text/lexical-node-hooks';

describe('createLexicalNodeRegistrar', () => {
  it('calls the `register` hooks with the editor given to the callback', () => {
    const editor = createEditor({ namespace: 'test', nodes: [], onError: () => {} });
    const register = vi.fn();

    createLexicalNodeRegistrar([{ id: 'x', register }])(editor);

    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith(editor);
  });

  it('ignores the components without a `register` hook and supports a missing cleanup', () => {
    const editor = createEditor({ namespace: 'test', nodes: [], onError: () => {} });
    const register = vi.fn(); // returns undefined: no cleanup
    const cleanup = createLexicalNodeRegistrar([{ id: 'a' }, { id: 'b', register }])(editor);

    expect(register).toHaveBeenCalledWith(editor);
    expect(() => cleanup()).not.toThrow();
  });

  it('returns a cleanup calling the cleanup functions the hooks returned', () => {
    const editor = createEditor({ namespace: 'test', nodes: [], onError: () => {} });
    const cleanupA = vi.fn();
    const cleanupB = vi.fn();

    const onEditorInit = createLexicalNodeRegistrar([
      { id: 'a', register: () => cleanupA },
      { id: 'b', register: () => cleanupB },
    ]);

    const cleanup = onEditorInit(editor);

    expect(cleanupA).not.toHaveBeenCalled();
    cleanup();
    expect(cleanupA).toHaveBeenCalledTimes(1);
    expect(cleanupB).toHaveBeenCalledTimes(1);
  });

  it('does nothing when no component has a `register` hook', () => {
    const editor = createEditor({ namespace: 'test', nodes: [], onError: () => {} });
    const cleanup = createLexicalNodeRegistrar([{ id: 'x' }])(editor);

    expect(() => cleanup()).not.toThrow();
  });
});
