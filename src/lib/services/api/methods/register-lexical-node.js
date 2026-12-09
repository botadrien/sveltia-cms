import { isObject } from '@sveltia/utils/object';

import { customComponentRegistry } from '$lib/services/api/registries';
import { assertDefinition, assertOption, assertValid } from '$lib/services/api/validate';
import { isNonEmptyString } from '$lib/services/utils/string';

/**
 * @import { LexicalNodeDefinition } from '../../../types/public';
 */
// Don’t use `$lib` in `from` above, or type declarations will not be exported

/**
 * Valid types of a Lexical Markdown transformer.
 * @type {import('@lexical/markdown').Transformer['type'][]}
 */
const TRANSFORMER_TYPES = ['element', 'multiline-element', 'text-match'];

/**
 * Register a custom Lexical node for the rich text editor, e.g. a DSFR component rendered as is
 * (WYSIWYG) by its `createDOM()`. Unlike `CMS.registerEditorComponent()`, which builds a
 * form-based component from `fields`, this API takes a Lexical node class and its Markdown
 * transformer as they are. The node is registered in every Markdown/RichText field where the
 * component is enabled with the `editor_components` option, appears in the editor’s Insert menu,
 * and its transformer is applied on Markdown import, export, paste and keyboard shortcuts, before
 * the editor’s own transformers. A component registered with the same `id` replaces the previous
 * one.
 * @param {LexicalNodeDefinition} definition Node definition.
 * @throws {TypeError} If `definition` is not an object, `id` is not a non-empty string, `node` is
 * not a Lexical node class, `transformer` is not a Lexical Markdown transformer, or another option
 * is invalid.
 * @see https://lexical.dev/docs/concepts/nodes
 * @see https://lexical.dev/docs/packages/lexical-markdown#transformers
 * @see https://sveltiacms.app/docs/api/editor-components
 */
const registerLexicalNode = (definition) => {
  assertOption(isObject(definition), 'registerLexicalNode', 'definition', 'an object');
  assertDefinition(isNonEmptyString(definition.id), 'id', 'a non-empty string');

  assertDefinition(
    definition.label === undefined || isNonEmptyString(definition.label),
    'label',
    'a non-empty string',
  );

  assertDefinition(
    definition.icon === undefined || isNonEmptyString(definition.icon),
    'icon',
    'a non-empty string',
  );

  assertDefinition(
    definition.trigger === undefined || ['menuitem', 'button'].includes(definition.trigger),
    'trigger',
    "'menuitem' or 'button'",
  );

  // `LexicalNode` is a type-only export, so check the class shape instead: every Lexical node class
  // has a static `getType()` and `clone()`
  assertDefinition(
    typeof definition.node === 'function' &&
      typeof definition.node.getType === 'function' &&
      typeof definition.node.clone === 'function',
    'node',
    'a Lexical node class',
  );

  assertDefinition(
    definition.createNode === undefined || typeof definition.createNode === 'function',
    'createNode',
    'a function',
  );

  assertValid(
    isObject(definition.transformer) && TRANSFORMER_TYPES.includes(definition.transformer.type),
    'The `definition.transformer` must be a Lexical Markdown transformer, with its `type` set to ' +
      '`element`, `multiline-element` or `text-match`',
  );

  assertDefinition(
    definition.createMarkdown === undefined || typeof definition.createMarkdown === 'function',
    'createMarkdown',
    'a function',
  );

  assertDefinition(
    definition.pattern === undefined || definition.pattern instanceof RegExp,
    'pattern',
    'a RegExp',
  );

  assertDefinition(
    definition.toPreview === undefined || typeof definition.toPreview === 'function',
    'toPreview',
    'a function',
  );

  assertDefinition(
    definition.register === undefined || typeof definition.register === 'function',
    'register',
    'a function',
  );

  customComponentRegistry.set(definition.id, definition);
};

// Export the function this way instead of `export const` to prevent the annotations from being
// stripped in the generated `register-lexical-node.d.ts` file
export { registerLexicalNode };
