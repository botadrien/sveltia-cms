import { isObject } from '@sveltia/utils/object';

import { customComponentRegistry } from '$lib/services/api/registries';
import { assertDefinition, assertOption, assertValid } from '$lib/services/api/validate';
import { isNonEmptyString } from '$lib/services/utils/string';

/**
 * @import { LexicalNodeDefinition } from '../../../types/public';
 */
// Don't use `$lib` in `from` above, or type declarations will not be exported

/**
 * Valid types of a Lexical Markdown transformer.
 * @type {import('@lexical/markdown').Transformer['type'][]}
 */
const TRANSFORMER_TYPES = ['element', 'multiline-element', 'text-match'];

/**
 * Optional properties of a {@link LexicalNodeDefinition}: each entry is the property name, the
 * check its value must pass when set, and the expected type in the error message.
 */
const OPTIONAL_CHECKS = [
  ['label', isNonEmptyString, 'a non-empty string'],
  ['icon', isNonEmptyString, 'a non-empty string'],
  ['trigger', (value) => ['menuitem', 'button'].includes(value), "'menuitem' or 'button'"],
  ['createNode', (value) => typeof value === 'function', 'a function'],
  ['createMarkdown', (value) => typeof value === 'function', 'a function'],
  ['pattern', (value) => value instanceof RegExp, 'a RegExp'],
  ['toPreview', (value) => typeof value === 'function', 'a function'],
  ['register', (value) => typeof value === 'function', 'a function'],
];

/**
 * Register a custom Lexical node for the rich text editor, e.g. a component rendered as is
 * (WYSIWYG) by its `createDOM()`. Unlike `CMS.registerEditorComponent()`, which builds a
 * form-based component from `fields`, this API takes a Lexical node class and its Markdown
 * transformer as they are. The node is registered in every Markdown/RichText field where the
 * component is enabled with the `editor_components` option, appears in the editor's Insert menu,
 * and its transformer is applied on Markdown import, export, paste and keyboard shortcuts, before
 * the editor's own transformers. A component registered with the same `id` replaces the previous
 * one.
 *
 * The node class must come from the same Lexical copy as the editor's (see Lexical error #365),
 * which the npm build guarantees by leaving the Lexical packages to the consumer's bundler. The
 * CDN bundle ships its own Lexical copy, so this API requires the npm package.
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

  // `LexicalNode` is a type-only export, so check the class shape instead: every Lexical node class
  // has a static `getType()` and `clone()`
  assertDefinition(
    typeof definition.node === 'function' &&
      typeof definition.node.getType === 'function' &&
      typeof definition.node.clone === 'function',
    'node',
    'a Lexical node class',
  );

  assertValid(
    isObject(definition.transformer) && TRANSFORMER_TYPES.includes(definition.transformer.type),
    'The `definition.transformer` must be a Lexical Markdown transformer, with its `type` set to ' +
      '`element`, `multiline-element` or `text-match`',
  );

  OPTIONAL_CHECKS.forEach(([name, check, expected]) => {
    assertDefinition(definition[name] === undefined || check(definition[name]), name, expected);
  });

  customComponentRegistry.set(definition.id, definition);
};

// Export the function this way instead of `export const` to prevent the annotations from being
// stripped in the generated `register-lexical-node.d.ts` file
export { registerLexicalNode };
