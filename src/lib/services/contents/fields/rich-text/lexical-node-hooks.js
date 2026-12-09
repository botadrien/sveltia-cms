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
 * Create an `onEditorInit` callback for the `TextEditor` component of `@sveltia/ui`, which calls
 * the `register` hook of the nodes registered with the `node` and `transformer` options of
 * `CMS.registerEditorComponent()` with the Lexical editor instance, e.g. to attach an overlay UI or
 * register keyboard commands.
 * @param {ResolvedEditorComponentDefinition[]} components Resolved editor components.
 * @returns {(editor: LexicalEditor) => () => void} `onEditorInit` callback: it calls the `register`
 * hooks with the editor, and returns a cleanup function calling the cleanup functions the hooks
 * returned, which the editor calls when it is disposed.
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
