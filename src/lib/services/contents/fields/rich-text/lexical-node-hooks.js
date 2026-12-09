/**
 * @import { LexicalEditor } from 'lexical';
 * @import { ResolvedEditorComponentDefinition } from '$lib/types/private';
 */

/**
 * Check whether the given value is a cleanup function returned by a `register` hook.
 * @param {unknown} value Value.
 * @returns {value is () => void} Result.
 */
const isCleanup = (value) => typeof value === 'function';

/**
 * Create an `onEditorInit` callback for the `TextEditor` component of `@sveltia/ui`: it calls the
 * `register` hook of every Lexical node definition with the editor instance, and returns a cleanup
 * calling the cleanups the hooks returned, which the editor calls when it is disposed.
 * @param {ResolvedEditorComponentDefinition[]} components Resolved editor components.
 * @returns {(editor: LexicalEditor) => () => void} `onEditorInit` callback.
 */
export const createLexicalNodeRegistrar = (components) => {
  const defs = components.filter((component) => typeof component.register === 'function');

  return (editor) => {
    const cleanups = defs.map((def) => def.register?.(editor)).filter(isCleanup);

    return () => {
      cleanups.forEach((cleanup) => cleanup());
    };
  };
};
