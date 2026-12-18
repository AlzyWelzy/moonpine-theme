// Syntax roles. Each role has one color, used for both TextMate scopes and semantic tokens.
export function roles(p) {
  const c = p.colors;
  return {
    comment: p.comment, text: p.text, punctuation: p.subtle, keyword: c.iris, operator: c.mint,
    string: c.leaf, escape: c.mint, constant: c.coral, func: c.sky, type: c.amber,
    property: c.mint, parameter: c.coral, tag: c.rose, attribute: c.amber, special: c.orchid, invalid: c.rose,
  };
}

export function tokenColors(p) {
  const r = roles(p);
  const rule = (name, scope, foreground, fontStyle) => ({ name, scope, settings: { ...(foreground && { foreground }), ...(fontStyle !== undefined && { fontStyle }) } });
  return [
    rule('Comment', ['comment', 'punctuation.definition.comment', 'string.quoted.docstring', 'string.quoted.docstring punctuation.definition.string'], r.comment, 'italic'),
    rule('Variable', ['variable', 'variable.other', 'meta.definition.variable', 'support.variable'], r.text),
    rule('Punctuation', ['punctuation', 'meta.brace', 'meta.delimiter'], r.punctuation),
    rule('Keyword', ['keyword', 'keyword.control', 'storage', 'storage.type', 'storage.modifier', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.logical.python', 'variable.language.super'], r.keyword),
    rule('Operator', ['keyword.operator', 'punctuation.accessor.optional', 'storage.type.function.arrow'], r.operator),
    rule('String', ['string', 'punctuation.definition.string', 'markup.inline.raw'], r.string),
    rule('Escape and regex', ['constant.character.escape', 'string.regexp', 'constant.other.placeholder', 'constant.character.format.placeholder'], r.escape),
    rule('Template expression', ['punctuation.definition.template-expression', 'punctuation.section.embedded', 'meta.fstring punctuation.definition'], r.special),
    rule('Constant', ['constant', 'constant.numeric', 'constant.language', 'support.constant', 'variable.other.constant', 'variable.other.enummember', 'keyword.other.unit'], r.constant),
    rule('Function', ['entity.name.function', 'meta.function-call entity.name.function', 'support.function', 'meta.function-call.generic', 'variable.function'], r.func),
    rule('Decorator', ['meta.decorator', 'entity.name.function.decorator', 'punctuation.definition.decorator', 'storage.type.annotation', 'punctuation.definition.annotation'], r.special),
    rule('Type', ['entity.name.type', 'entity.name.class', 'entity.other.inherited-class', 'support.type', 'support.class', 'storage.type.java', 'storage.type.cs', 'entity.name.namespace', 'entity.name.scope-resolution'], r.type),
    rule('Parameter', ['variable.parameter', 'meta.parameter'], r.parameter),
    rule('Property', ['variable.other.property', 'variable.other.object.property', 'support.type.property-name', 'meta.object-literal.key', 'entity.name.tag.yaml', 'support.type.vendored.property-name'], r.property),
    rule('This and self', ['variable.language', 'variable.language.this', 'variable.language.special.self'], r.tag, 'italic'),
    rule('Tag', ['entity.name.tag', 'punctuation.definition.tag'], r.tag),
    rule('Component', ['support.class.component', 'entity.name.tag support.class.component'], r.type),
    rule('Attribute', ['entity.other.attribute-name', 'entity.other.attribute-name.class.css', 'entity.other.attribute-name.id'], r.attribute),
    rule('JSON keys by depth', ['support.type.property-name.json'], r.func),
    rule('Nested JSON keys', ['meta.structure.dictionary.value.json meta.structure.dictionary.json support.type.property-name.json'], r.property),
    rule('Heading', ['markup.heading', 'entity.name.section', 'punctuation.definition.heading'], r.func, 'bold'),
    rule('Bold', ['markup.bold', 'punctuation.definition.bold'], r.type, 'bold'),
    rule('Italic', ['markup.italic', 'punctuation.definition.italic'], r.special, 'italic'),
    rule('Strikethrough', ['markup.strikethrough'], r.comment, 'strikethrough'),
    rule('Link', ['markup.underline.link', 'string.other.link'], r.operator),
    rule('List and quote', ['punctuation.definition.list.begin.markdown', 'markup.quote', 'punctuation.definition.quote.begin.markdown'], r.keyword),
    rule('Inserted', ['markup.inserted'], p.colors.leaf),
    rule('Deleted', ['markup.deleted'], p.colors.rose),
    rule('Changed', ['markup.changed'], p.colors.sky),
    rule('Invalid', ['invalid', 'invalid.illegal'], r.invalid, 'underline'),
  ];
}

export function semanticTokenColors(p) {
  const r = roles(p);
  return {
    keyword: r.keyword, operator: r.operator, string: r.string, number: r.constant, regexp: r.escape,
    function: r.func, method: r.func, macro: r.special, decorator: r.special,
    class: r.type, interface: r.type, struct: r.type, enum: r.type, type: r.type, typeParameter: r.type, namespace: r.type,
    parameter: r.parameter, property: r.property, enumMember: r.constant, variable: r.text,
    'variable.readonly.defaultLibrary': r.constant, 'variable.constant': r.constant, selfParameter: r.tag, selfKeyword: r.tag,
    '*.deprecated': { strikethrough: true },
  };
}

/** Scopes that use italics for style. Italic Markdown text is left alone. */
export const ITALIC_SCOPES = ['comment', 'punctuation.definition.comment', 'string.quoted.docstring', 'string.quoted.docstring punctuation.definition.string', 'variable.language', 'variable.language.this', 'variable.language.special.self'];
