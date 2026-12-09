/**
 * @import { LexicalEditor } from 'lexical';
 * @import { ResolvedEditorComponentDefinition } from '$lib/types/private';
 */

/**
 * Create an `onEditorInit` callback for the `TextEditor` component of `@sveltia/ui`, which calls
 * the `register` hook of the nodes registered with `CMS.registerLexicalNode()` with the Lexical
 * editor instance, e.g. to attach an overlay UI or register keyboard commands.
 * @param {ResolvedEditorComponentDefinition[]} components Resolved editor components.
 * @returns {(editor: LexicalEditor) => () => void} `onEditorInit` callback: it calls the `register`
 * hooks with the editor, and returns a cleanup function calling the cleanup functions the hooks
 * returned, which the editor calls when it is disposed.
 */
export const createLexicalNodeRegistrar = (components) => {
  const defs = components.filter(
    (component) => typeof (/** @type {any} */ (component).register) === 'function',
  );

  return (editor) => {
    const cleanups = defs
      .map((def) => /** @type {any} */ (def).register?.(editor))
      .filter((cleanup) => typeof cleanup === 'function');

    return () => {
      cleanups.forEach((cleanup) => /** @type {() => void} */ (cleanup)());
    };
  };
};
