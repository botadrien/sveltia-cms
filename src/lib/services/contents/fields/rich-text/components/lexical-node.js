import { isObject } from '@sveltia/utils/object';

import { assertDefinition, assertValid } from '$lib/services/api/validate';
import { isNonEmptyString } from '$lib/services/utils/string';

/**
 * @import { LexicalNodeDefinition } from '$lib/types/public';
 */

/**
 * Valid types of a Lexical Markdown transformer.
 * @type {import('@lexical/markdown').Transformer['type'][]}
 */
const TRANSFORMER_TYPES = ['element', 'multiline-element', 'text-match'];

/**
 * Optional properties of a {@link LexicalNodeDefinition}: each entry is the property name, the
 * check its value must pass when set, and the expected type in the error message.
 * @type {Array<[keyof LexicalNodeDefinition, (value: any) => boolean, string]>}
 */
const OPTIONAL_CHECKS = [
  ['icon', isNonEmptyString, 'a non-empty string'],
  ['trigger', (value) => ['menuitem', 'button'].includes(value), "'menuitem' or 'button'"],
  ['enabledByDefault', (value) => typeof value === 'boolean', 'a boolean'],
  ['createNode', (value) => typeof value === 'function', 'a function'],
  ['createMarkdown', (value) => typeof value === 'function', 'a function'],
  ['pattern', (value) => value instanceof RegExp, 'a RegExp'],
  ['toPreview', (value) => typeof value === 'function', 'a function'],
  ['register', (value) => typeof value === 'function', 'a function'],
];

/**
 * Check whether the given component definition is a Lexical node definition, meaning one
 * registered with the `node` and `transformer` options of `CMS.registerEditorComponent()`.
 * @template {object} T
 * @param {T | undefined} definition Component definition.
 * @returns {definition is T & LexicalNodeDefinition} Result.
 */
export const isLexicalNodeDefinition = (definition) =>
  !!definition && 'node' in definition && 'transformer' in definition;

/**
 * Validate the options of a Lexical node definition, which has the `node` and `transformer`
 * options set. Unlike the other component shapes, `pattern` is optional here: it’s only needed to
 * build a preview.
 * @param {LexicalNodeDefinition} definition Node definition.
 * @throws {TypeError} If `node` is not a Lexical node class, `transformer` is not a Lexical
 * Markdown transformer, or another option is invalid.
 */
export const validateLexicalNodeDefinition = (definition) => {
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
};
