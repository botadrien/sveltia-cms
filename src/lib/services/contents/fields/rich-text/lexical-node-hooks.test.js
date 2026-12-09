// @vitest-environment happy-dom
/* eslint-disable jsdoc/require-jsdoc */

import { createEditor } from 'lexical';
import { describe, expect, it, vi } from 'vitest';

import { registerLexicalNodeHooks } from '$lib/services/contents/fields/rich-text/lexical-node-hooks';

/**
 * Create an editor whose root element is rendered inside `wrapper`.
 * @param {HTMLElement} wrapper Wrapper element.
 * @returns {{ editor: import('lexical').LexicalEditor, root: HTMLElement }} Editor and its root
 * element.
 */
const createEditorIn = (wrapper) => {
  const root = document.createElement('div');

  root.setAttribute('data-lexical-editor', '');
  wrapper.append(root);

  const editor = createEditor({ namespace: 'test', nodes: [], onError: () => {} });

  editor.setRootElement(root);

  return { editor, root };
};

/**
 * Wait for the MutationObserver callbacks to run.
 * @returns {Promise<void>} Promise resolved once the observer callbacks have run.
 */
const flushObserver = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

describe('registerLexicalNodeHooks', () => {
  it('calls the `register` hooks with the editor once the root element is rendered', async () => {
    const wrapper = document.createElement('div');
    const register = vi.fn();

    // No root element yet: the observer waits for it
    registerLexicalNodeHooks(wrapper, [{ id: 'x', register }]);
    expect(register).not.toHaveBeenCalled();

    const { editor } = createEditorIn(wrapper);

    await flushObserver();

    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith(editor);
  });

  it('calls the `register` hooks immediately when the root element is already rendered', () => {
    const wrapper = document.createElement('div');
    const { editor } = createEditorIn(wrapper);
    const register = vi.fn();

    registerLexicalNodeHooks(wrapper, [{ id: 'x', register }]);

    expect(register).toHaveBeenCalledWith(editor);
  });

  it('ignores the components without a `register` hook and supports a missing cleanup', () => {
    const wrapper = document.createElement('div');
    const { editor } = createEditorIn(wrapper);
    const register = vi.fn(); // returns undefined: no cleanup

    registerLexicalNodeHooks(wrapper, [{ id: 'a' }, { id: 'b', register }]);

    expect(register).toHaveBeenCalledWith(editor);
  });

  it('does nothing when there is no wrapper or no hook to call', () => {
    const register = vi.fn();

    expect(registerLexicalNodeHooks(undefined, [{ id: 'x', register }])).toBeInstanceOf(Function);
    expect(registerLexicalNodeHooks(document.createElement('div'), [])).toBeInstanceOf(Function);
    expect(registerLexicalNodeHooks(document.createElement('div'), [{ id: 'x' }])).toBeInstanceOf(
      Function,
    );
    expect(register).not.toHaveBeenCalled();
  });

  it('disconnects the observer and calls the hook cleanups on cleanup', async () => {
    const wrapper = document.createElement('div');
    const cleanup = vi.fn();
    const register = vi.fn(() => cleanup);
    const stop = registerLexicalNodeHooks(wrapper, [{ id: 'x', register }]);

    createEditorIn(wrapper);
    await flushObserver();
    expect(register).toHaveBeenCalledTimes(1);

    stop();
    expect(cleanup).toHaveBeenCalledTimes(1);

    // The observer is disconnected: rendering another root does not call the hook again
    createEditorIn(wrapper);
    await flushObserver();
    expect(register).toHaveBeenCalledTimes(1);
  });
});
