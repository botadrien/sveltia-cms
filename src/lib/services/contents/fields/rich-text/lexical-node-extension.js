import { defineExtension } from 'lexical';

import { isLexicalNodeDefinition } from '$lib/services/contents/fields/rich-text/components/lexical-node';

/**
 * @import { AnyLexicalExtension, LexicalEditor } from 'lexical';
 * @import { LexicalNodeDefinition } from '$lib/types/public';
 * @import { ResolvedEditorComponentDefinition } from '$lib/types/private';
 */

/**
 * Build the Lexical extension of a Lexical node definition, so the `register` hook runs in the
 * extension’s `register` phase: while the editor is built, before its initial state is set, so
 * registered transforms and commands also apply to imported content. The node class is declared
 * here as well, although the editor already gets it through the `components` prop, which dedupes
 * it, so the extension stays self-contained, like one a host would pass on its own.
 * @param {ResolvedEditorComponentDefinition & LexicalNodeDefinition} definition Lexical node
 * definition, with a `register` hook.
 * @returns {AnyLexicalExtension} Lexical extension.
 */
const createLexicalNodeExtension = (definition) =>
  /** @type {AnyLexicalExtension} */ (
    defineExtension({
      // The resolved component ID, e.g. `x-callout`, is unique within one editor
      name: definition.id,
      nodes: [definition.node],
      /**
       * Call the definition’s `register` hook, passing its cleanup through as the extension’s.
       * @param {LexicalEditor} editor Lexical editor instance.
       * @returns {() => void} Cleanup.
       */
      register: (editor) => /** @type {() => void} */ (definition.register?.(editor) ?? (() => {})),
    })
  );

/**
 * Get the Lexical extensions of the given editor components: one per Lexical node definition with
 * a `register` hook, to pass to the `extensions` prop of the `TextEditor` component of
 * `@sveltia/ui`. Kept in a service module so it can be unit-tested.
 * @param {ResolvedEditorComponentDefinition[]} components Resolved editor components.
 * @returns {AnyLexicalExtension[]} Lexical extensions.
 */
export const getLexicalNodeExtensions = (components) =>
  components
    .filter(
      (component) => isLexicalNodeDefinition(component) && typeof component.register === 'function',
    )
    .map(createLexicalNodeExtension);
