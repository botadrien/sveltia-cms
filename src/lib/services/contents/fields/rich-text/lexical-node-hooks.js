import { getNearestEditorFromDOMNode } from 'lexical';

/**
 * @import { LexicalEditor } from 'lexical';
 * @import { ResolvedEditorComponentDefinition } from '$lib/types/private';
 */

/**
 * Call the `register` hook of the nodes registered with `CMS.registerLexicalNode()` with the
 * Lexical editor instance, once its root element is rendered, e.g. to attach an overlay UI or
 * register keyboard commands. The `TextEditor` component of `@sveltia/ui` doesn't expose its
 * editor instance, so the instance is looked up from the root element in the DOM, and a
 * `MutationObserver` waits for that element to be rendered, as the editor is created after this
 * first runs. The editor is recreated when the field configuration changes, so the hook is called
 * again with the new instance.
 * @param {HTMLElement | undefined} wrapper Element wrapping the text editor.
 * @param {ResolvedEditorComponentDefinition[]} components Resolved editor components.
 * @returns {() => void} Cleanup function: disconnects the observer and calls the cleanup functions
 * the `register` hooks returned.
 */
export const registerLexicalNodeHooks = (wrapper, components) => {
  const defs = components.filter(
    (component) => typeof (/** @type {any} */ (component).register) === 'function',
  );

  if (!wrapper || defs.length === 0) {
    return () => {};
  }

  /** @type {LexicalEditor | undefined} */
  let editor;
  /** @type {(() => void)[]} */
  const cleanups = [];

  /**
   * Call the `register` hooks once the Lexical root element is rendered and its editor hasn't been
   * given yet.
   */
  const attach = () => {
    const root = wrapper.querySelector('[data-lexical-editor]');
    const found = root ? getNearestEditorFromDOMNode(root) : undefined;

    if (!found || found === editor) {
      return;
    }

    editor = found;

    defs.forEach((def) => {
      const cleanup = /** @type {any} */ (def).register?.(editor);

      if (typeof cleanup === 'function') {
        cleanups.push(cleanup);
      }
    });
  };

  attach();

  // The editor is created after this first run, within the TextEditor component
  const observer = new MutationObserver(attach);

  observer.observe(wrapper, { childList: true, subtree: true });

  return () => {
    observer.disconnect();
    cleanups.forEach((cleanup) => cleanup());
  };
};
