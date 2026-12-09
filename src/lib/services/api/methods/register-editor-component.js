import { isObject } from '@sveltia/utils/object';

import { preloadImmutable } from '$lib/services/api/immutable';
import { customComponentRegistry } from '$lib/services/api/registries';
import { assertDefinition, assertOption, assertValid } from '$lib/services/api/validate';
import { normalizeEditorComponentTemplates } from '$lib/services/config/templates';
import { isInlinePatternComponent } from '$lib/services/contents/fields/rich-text/components/inline-pattern';
import { validateLexicalNodeDefinition } from '$lib/services/contents/fields/rich-text/components/lexical-node';
import {
  getSelectorTagNames,
  isValidSelector,
} from '$lib/services/contents/fields/rich-text/components/utils';
import { isNonEmptyString } from '$lib/services/utils/string';

/**
 * @import {
 * CustomEditorComponentDefinition,
 * EditorComponentDefinition,
 * InlineEditorComponentDefinition,
 * } from '../../../types/public';
 */
// Don’t use `$lib` in `from` above, or type declarations will not be exported

/**
 * Assert that the given option of a definition is a function, if given.
 * @param {any} value Option value.
 * @param {string} name Option name.
 */
const assertOptionalFunction = (value, name) => {
  assertDefinition(value === undefined || typeof value === 'function', name, 'a function');
};

/**
 * Validate the options of a pattern-based inline component, which has the `type` option set to
 * `inline`. Like Decap CMS, `fromBlock` and `toBlock` are accepted in place of `fromInline` and
 * `toInline`.
 * @param {InlineEditorComponentDefinition} definition Component definition.
 */
const validateInlineDefinition = (definition) => {
  const { fromInline, toInline, trigger, toPreview, onInsert, onEdit } = definition;
  const { fromBlock, toBlock } = /** @type {Record<string, any>} */ (definition);

  assertDefinition(typeof (toInline ?? toBlock) === 'function', 'toInline', 'a function');
  assertOptionalFunction(fromInline ?? fromBlock, 'fromInline');
  assertOptionalFunction(toPreview, 'toPreview');
  assertOptionalFunction(onInsert, 'onInsert');
  assertOptionalFunction(onEdit, 'onEdit');

  assertDefinition(
    trigger === undefined || isNonEmptyString(trigger),
    'trigger',
    'a non-empty string',
  );
};

/**
 * Validate the options of a field-based component.
 * @param {EditorComponentDefinition} definition Component definition.
 */
const validateBlockDefinition = (definition) => {
  assertDefinition(typeof definition.toBlock === 'function', 'toBlock', 'a function');
  assertOptionalFunction(definition.toPreview, 'toPreview');
  assertDefinition(Array.isArray(definition.fields), 'fields', 'an array');

  const { htmlSelector, fromBlockHTML, toBlockHTML } = definition;
  const htmlOptions = [htmlSelector, fromBlockHTML, toBlockHTML];

  if (htmlOptions.some((option) => option !== undefined)) {
    assertValid(
      !htmlOptions.includes(undefined),
      'The `definition.htmlSelector`, `definition.fromBlockHTML` and `definition.toBlockHTML` ' +
        'must be given together',
    );

    assertDefinition(
      isNonEmptyString(htmlSelector) && isValidSelector(htmlSelector),
      'htmlSelector',
      'a valid CSS selector',
    );

    assertValid(
      !!getSelectorTagNames(/** @type {string} */ (htmlSelector)),
      'Each selector in the `definition.htmlSelector` must name the element type it matches',
    );

    assertDefinition(typeof fromBlockHTML === 'function', 'fromBlockHTML', 'a function');
    assertDefinition(typeof toBlockHTML === 'function', 'toBlockHTML', 'a function');
  }
};

/**
 * Register a custom rich text editor component, which can be used in RichText and Markdown fields.
 * Registering a component with the same `id` again replaces the previous one. Three shapes are
 * supported, told apart by their options:
 * - a field-based component, with `fields` and `toBlock`, rendered as a form in the editor;
 * - a pattern-based inline component with the `type` option set to `inline`, compatible with Decap
 * CMS, which has no fields;
 * - a Lexical node with the `node` and `transformer` options, used as they are: the node renders
 * itself in the editor (WYSIWYG) through its `createDOM()`, e.g. a custom component whose
 * `createDOM()` returns its actual markup. Its transformer takes part in the Markdown import,
 * export, paste and keyboard shortcuts, and its `register` hook is called with the Lexical editor
 * instance of each rich text field the component is enabled in. The node class must come from the
 * same Lexical copy as the editor's (see Lexical error #365), which the npm build guarantees by
 * leaving the Lexical packages to the consumer's bundler; the CDN bundle ships its own Lexical
 * copy, so a Lexical node requires the npm package.
 *
 * A component with `enabledByDefault` set to `true` is enabled in every RichText/Markdown field,
 * even when the `editor_components` option lists other components.
 * @param {CustomEditorComponentDefinition} definition Component definition.
 * @throws {TypeError} If `definition` is not an object, `id` is not a non-empty string, `label` is
 * given but not a non-empty string, `enabledByDefault` is given but not a boolean, or the other
 * options are invalid. A field-based or inline component must have `pattern` as a regular
 * expression. A field-based component must have `toBlock` as a function and `fields` as an array,
 * and the HTML options must be valid: `htmlSelector`, `fromBlockHTML` and `toBlockHTML` must be
 * given together, and `htmlSelector` must be a valid CSS selector naming the element types it
 * matches. An inline component must have `toInline` as a function, `fromInline`, `onInsert` and
 * `onEdit` must be functions if given, and `trigger` must be a non-empty string if given. A Lexical
 * node must have `node` as a Lexical node class and `transformer` as a Lexical Markdown
 * transformer.
 * @see https://decapcms.org/docs/custom-widgets/#registereditorcomponent
 * @see https://sveltiacms.app/docs/api/editor-components
 * @see https://lexical.dev/docs/concepts/nodes
 */
const registerEditorComponent = (definition) => {
  assertOption(isObject(definition), 'registerEditorComponent', 'definition', 'an object');
  assertDefinition(isNonEmptyString(definition.id), 'id', 'a non-empty string');

  assertDefinition(
    definition.label === undefined || isNonEmptyString(definition.label),
    'label',
    'a non-empty string',
  );

  assertDefinition(
    definition.enabledByDefault === undefined || typeof definition.enabledByDefault === 'boolean',
    'enabledByDefault',
    'a boolean',
  );

  if ('node' in definition || 'transformer' in definition) {
    // A Lexical node: `node` and `transformer` are used as they are, and `pattern` is optional
    validateLexicalNodeDefinition(definition);
  } else {
    assertDefinition(definition.pattern instanceof RegExp, 'pattern', 'a RegExp');

    if (isInlinePatternComponent(definition)) {
      validateInlineDefinition(definition);
    } else {
      validateBlockDefinition(definition);
      // Like the configuration, the templates are written in their canonical form,
      // e.g. `{{ slug }}` as `{{slug}}`
      normalizeEditorComponentTemplates(definition);
    }
  }

  customComponentRegistry.set(definition.id, definition);

  // `toPreview()` receives the component’s fields as an Immutable List, like Netlify/Decap CMS, so
  // start loading the library now if the function takes them, rather than for every component
  if ((definition.toPreview?.length ?? 0) >= 3) {
    preloadImmutable();
  }
};

// Export the function this way instead of `export const` to prevent the annotations from being
// stripped in the generated `register-editor-component.d.ts` file
export { registerEditorComponent };
