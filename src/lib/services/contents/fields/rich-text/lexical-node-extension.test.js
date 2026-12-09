// @vitest-environment happy-dom
/* eslint-disable jsdoc/require-jsdoc */

import { createEditor } from 'lexical';
import { describe, expect, it, vi } from 'vitest';

import { getLexicalNodeExtensions } from '$lib/services/contents/fields/rich-text/lexical-node-extension';

class FakeNode {}

describe('getLexicalNodeExtensions', () => {
  it('returns one extension per Lexical node definition with a `register` hook', () => {
    const register = vi.fn();

    const extensions = getLexicalNodeExtensions([
      { id: 'x-callout', node: FakeNode, transformer: { type: 'element' }, register },
      { id: 'x-plain', node: FakeNode, transformer: { type: 'element' } }, // no hook
      { id: 'image', fields: [] }, // not a Lexical node definition
    ]);

    expect(extensions).toHaveLength(1);
    expect(extensions[0].name).toBe('x-callout');
    expect(extensions[0].nodes).toEqual([FakeNode]);
  });

  it('returns no extension when no component has a `register` hook', () => {
    expect(getLexicalNodeExtensions([{ id: 'x' }, { id: 'y' }])).toEqual([]);
    expect(getLexicalNodeExtensions([])).toEqual([]);
  });

  it('delegates the extension register phase to the `register` hook, with its cleanup', () => {
    const editor = createEditor({ namespace: 'test', nodes: [], onError: () => {} });
    const cleanup = vi.fn();
    const register = vi.fn(() => cleanup);

    const [extension] = getLexicalNodeExtensions([
      { id: 'callout', node: FakeNode, transformer: { type: 'element' }, register },
    ]);

    // `defineExtension` is an identity helper, so the phase is the one given above
    const extensionCleanup = /** @type {() => void} */ (
      /** @type {any} */ (extension).register(editor, {}, {})
    );

    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith(editor);
    // The cleanup the hook returned is passed through as the extension’s cleanup
    expect(extensionCleanup).toBe(cleanup);
    extensionCleanup();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('supports a `register` hook without a cleanup', () => {
    const editor = createEditor({ namespace: 'test', nodes: [], onError: () => {} });
    const register = vi.fn();

    const [extension] = getLexicalNodeExtensions([
      { id: 'callout', node: FakeNode, transformer: { type: 'element' }, register },
    ]);

    const cleanup = /** @type {() => void} */ (
      /** @type {any} */ (extension).register(editor, {}, {})
    );

    expect(register).toHaveBeenCalledWith(editor);
    expect(() => cleanup()).not.toThrow();
  });

  it('builds distinct extensions with unique names for several definitions', () => {
    const extensions = getLexicalNodeExtensions([
      { id: 'a', node: FakeNode, transformer: { type: 'element' }, register: () => {} },
      { id: 'b', node: FakeNode, transformer: { type: 'element' }, register: () => {} },
    ]);

    expect(extensions.map(({ name }) => name)).toEqual(['a', 'b']);
    expect(extensions[0]).not.toBe(extensions[1]);
  });
});
