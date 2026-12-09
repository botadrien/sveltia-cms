/* eslint-disable jsdoc/require-jsdoc */

import { ElementNode } from 'lexical';
import { beforeEach, describe, expect, test } from 'vitest';

import { customComponentRegistry } from '$lib/services/api/registries';

const { registerLexicalNode } = await import('$lib/services/api/methods/register-lexical-node');

class TestNode extends ElementNode {
  static getType() {
    return 'test-node';
  }

  static clone(node) {
    return new TestNode(node.__key);
  }
}

describe('CMS.registerLexicalNode()', () => {
  const validDefinition = {
    id: 'test-node',
    label: 'Test Node',
    node: TestNode,
    transformer: { type: 'multiline-element', dependencies: [TestNode] },
  };

  beforeEach(() => {
    customComponentRegistry.clear();
  });

  test('registers a valid node definition', () => {
    expect(() => registerLexicalNode(validDefinition)).not.toThrow();
    expect(customComponentRegistry.get('test-node')).toBe(validDefinition);
  });

  test('replaces a definition registered with the same id', () => {
    registerLexicalNode(validDefinition);
    registerLexicalNode({ ...validDefinition, label: 'Renamed' });
    expect(customComponentRegistry.get('test-node').label).toBe('Renamed');
  });

  test('accepts all the optional options', () => {
    expect(() =>
      registerLexicalNode({
        ...validDefinition,
        id: 'full-node',
        icon: 'warning',
        trigger: 'button',
        createNode: () => new TestNode(),
        createMarkdown: () => ':::test\n:::',
        pattern: /^:::test/,
        toPreview: () => 'preview',
        register: () => () => {},
      }),
    ).not.toThrow();
  });

  test('throws TypeError if definition is not an object', () => {
    // @ts-ignore
    expect(() => registerLexicalNode(null)).toThrow(TypeError);
    // @ts-ignore
    expect(() => registerLexicalNode('invalid')).toThrow(TypeError);
    expect(() => registerLexicalNode(null)).toThrow(
      'The `definition` option for `CMS.registerLexicalNode()` must be an object',
    );
  });

  test('throws TypeError if id is not a non-empty string', () => {
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, id: '' })).toThrow(
      'The `definition.id` must be a non-empty string',
    );
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, id: 42 })).toThrow(TypeError);
  });

  test('throws TypeError if label or icon is not a non-empty string', () => {
    expect(() => registerLexicalNode({ ...validDefinition, label: '' })).toThrow(
      'The `definition.label` must be a non-empty string',
    );
    expect(() => registerLexicalNode({ ...validDefinition, icon: 42 })).toThrow(
      'The `definition.icon` must be a non-empty string',
    );
  });

  test('throws TypeError if trigger is invalid', () => {
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, trigger: 'link' })).toThrow(
      "The `definition.trigger` must be 'menuitem' or 'button'",
    );
  });

  test('throws TypeError if node is not a Lexical node class', () => {
    function NotANode() {}

    expect(() => registerLexicalNode({ ...validDefinition, node: NotANode })).toThrow(
      'The `definition.node` must be a Lexical node class',
    );
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, node: 'node' })).toThrow(TypeError);
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, node: undefined })).toThrow(TypeError);
  });

  test('throws TypeError if createNode is not a function', () => {
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, createNode: 'create' })).toThrow(
      'The `definition.createNode` must be a function',
    );
  });

  test('throws TypeError if transformer is not a Lexical Markdown transformer', () => {
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, transformer: {} })).toThrow(
      'The `definition.transformer` must be a Lexical Markdown transformer',
    );
    expect(() =>
      // @ts-ignore
      registerLexicalNode({ ...validDefinition, transformer: { type: 'unknown' } }),
    ).toThrow(TypeError);
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, transformer: undefined })).toThrow(
      TypeError,
    );
  });

  test('throws TypeError if createMarkdown, toPreview or register is not a function', () => {
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, createMarkdown: 'md' })).toThrow(
      'The `definition.createMarkdown` must be a function',
    );
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, toPreview: 'preview' })).toThrow(
      'The `definition.toPreview` must be a function',
    );
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, register: 'register' })).toThrow(
      'The `definition.register` must be a function',
    );
  });

  test('throws TypeError if pattern is not a RegExp', () => {
    // @ts-ignore
    expect(() => registerLexicalNode({ ...validDefinition, pattern: ':::' })).toThrow(
      'The `definition.pattern` must be a RegExp',
    );
  });
});
