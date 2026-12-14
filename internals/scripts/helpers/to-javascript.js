const path = require('path');
const ts = require('typescript');
const prettier = require('prettier');

/**
 * Turns a TypeScript source file into the JavaScript you would have written.
 *
 * Only the types are taken out: comments, names and structure stay. The props
 * of components become PropTypes. The result is formatted with Prettier.
 *
 * Used by `npm run setup`, `npm run convert:js` and `npm run generate`.
 */

/** `.ts` and `.tsx` become `.js` */
const toJavaScriptPath = file => file.replace(/\.tsx?(?=\.snap$|$)/, '.js');

const PROP_TYPES = {
  ReactNode: 'node',
  ReactElement: 'element',
  ComponentType: 'elementType',
  ElementType: 'elementType',
  Record: 'object',
  MessageDescriptor: 'object',
  Array: 'array',
  ReadonlyArray: 'array',
};
// Props that a component can read without declaring them itself
const HTML_PROPS = { children: 'node', className: 'string', id: 'string' };

/** The PropTypes expression for a type, without `isRequired` */
function propType(type, declarations) {
  const { SyntaxKind: Kind } = ts;
  switch (type?.kind) {
    case Kind.StringKeyword:
      return 'PropTypes.string';
    case Kind.NumberKeyword:
      return 'PropTypes.number';
    case Kind.BooleanKeyword:
      return 'PropTypes.bool';
    case Kind.FunctionType:
      return 'PropTypes.func';
    case Kind.ArrayType:
    case Kind.TupleType:
      return 'PropTypes.array';
    case Kind.TypeLiteral:
    case Kind.TypeQuery:
      return 'PropTypes.object';
    case Kind.TypeOperator:
    case Kind.ParenthesizedType:
      return propType(type.type, declarations);
    case Kind.LiteralType:
      return `PropTypes.oneOf([${type.literal.getText()}])`;
    case Kind.UnionType: {
      const options = type.types.filter(
        option =>
          option.kind !== Kind.UndefinedKeyword &&
          option.literal?.kind !== Kind.NullKeyword,
      );
      if (options.every(option => option.kind === Kind.LiteralType))
        return `PropTypes.oneOf([${options.map(o => o.getText()).join(', ')}])`;
      const all = [...new Set(options.map(o => propType(o, declarations)))];
      if (all.includes('PropTypes.any')) return 'PropTypes.any';
      return all.length === 1
        ? all[0]
        : `PropTypes.oneOfType([${all.join(', ')}])`;
    }
    case Kind.TypeReference: {
      const name = type.typeName.getText().replace(/^React\./, '');
      if (PROP_TYPES[name]) return `PropTypes.${PROP_TYPES[name]}`;
      if (/Handler$/.test(name)) return 'PropTypes.func';
      const declaration = declarations.get(name);
      if (!declaration) return 'PropTypes.any';
      return ts.isInterfaceDeclaration(declaration)
        ? 'PropTypes.object'
        : propType(declaration.type, declarations);
    }
    default:
      return 'PropTypes.any';
  }
}

/** The props that a type declares in this file: name -> { type, required } */
function declaredProps(type, declarations) {
  const props = new Map();
  const add = members => {
    for (const member of members) {
      if (!ts.isPropertySignature(member) && !ts.isMethodSignature(member))
        continue;
      props.set(member.name.getText(), {
        type: ts.isMethodSignature(member)
          ? 'PropTypes.func'
          : propType(member.type, declarations),
        required: !member.questionToken,
      });
    }
  };

  if (!type) return props;
  if (ts.isTypeLiteralNode(type) || ts.isInterfaceDeclaration(type))
    add(type.members);
  else if (ts.isTypeAliasDeclaration(type))
    return declaredProps(type.type, declarations);
  else if (ts.isTypeReferenceNode(type))
    return declaredProps(
      declarations.get(type.typeName.getText()),
      declarations,
    );
  else if (ts.isIntersectionTypeNode(type) || ts.isUnionTypeNode(type)) {
    const parts = type.types.map(part => declaredProps(part, declarations));
    for (const part of parts)
      for (const [name, prop] of part) {
        // In a union, a prop is only required if every option requires it
        const required = ts.isUnionTypeNode(type)
          ? parts.every(other => other.get(name)?.required)
          : prop.required;
        if (!props.has(name) || props.get(name).type === 'PropTypes.any')
          props.set(name, { ...prop, required });
      }
  }
  return props;
}

/** `Component.propTypes = { ... }`, or nothing for a component without props */
function propTypesOf(name, component, declarations) {
  const [parameter] = component.parameters;
  if (!parameter?.type) return '';
  const props = declaredProps(parameter.type, declarations);

  // Props from elsewhere, like `className` from the attributes of an element
  const used = new Set();
  if (ts.isObjectBindingPattern(parameter.name)) {
    for (const element of parameter.name.elements)
      if (!element.dotDotDotToken)
        used.add((element.propertyName || element.name).getText());
  } else {
    const visit = node => {
      if (
        ts.isPropertyAccessExpression(node) &&
        node.expression.getText() === parameter.name.getText()
      )
        used.add(node.name.getText());
      ts.forEachChild(node, visit);
    };
    visit(component.body);
  }
  for (const prop of used)
    if (!props.has(prop))
      props.set(prop, { type: `PropTypes.${HTML_PROPS[prop] || 'any'}` });

  if (!props.size) return '';
  const lines = [...props].map(
    ([prop, { type, required }]) =>
      `  ${prop}: ${type}${required ? '.isRequired' : ''},\n`,
  );
  return `\n\n${name}.propTypes = {\n${lines.join('')}};`;
}

/**
 * Take the types out of a source text
 * @param {string} source
 * @param {string} file - Used for its extension and to recognise tests
 * @returns {string} The unformatted JavaScript, '' if there were only types
 */
function stripTypes(source, file) {
  const { SyntaxKind: Kind } = ts;
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const edits = [];
  const remove = (start, end) => edits.push({ start, end, text: '' });
  const insert = (position, text) =>
    edits.push({ start: position, end: position, text });

  const isType = node =>
    ts.isInterfaceDeclaration(node) ||
    ts.isTypeAliasDeclaration(node) ||
    (ts.isFunctionDeclaration(node) && !node.body) ||
    (ts.isImportDeclaration(node) &&
      (node.importClause?.isTypeOnly ||
        (node.importClause &&
          !node.importClause.name &&
          node.importClause.namedBindings?.elements?.length > 0 &&
          node.importClause.namedBindings.elements.every(
            element => element.isTypeOnly,
          )))) ||
    (ts.isExportDeclaration(node) &&
      (node.isTypeOnly ||
        (node.exportClause?.elements?.length > 0 &&
          node.exportClause.elements.every(element => element.isTypeOnly)))) ||
    Boolean(node.modifiers?.some(m => m.kind === Kind.DeclareKeyword));

  if (tree.statements.length && tree.statements.every(isType)) return '';

  /** Remove a whole statement with the comments that belong to it */
  const removeStatement = node => {
    let start = node.getStart();
    const comments =
      ts.getLeadingCommentRanges(source, node.getFullStart()) || [];
    for (const comment of comments.reverse()) {
      const gap = source.slice(comment.end, start);
      // A blank line in between, or the header of the file
      if (/\n\s*\n/.test(gap) || comment.pos === 0) break;
      start = comment.pos;
    }
    const newline = /^[ \t]*\n/.exec(source.slice(node.end));
    remove(start, node.end + (newline ? newline[0].length : 0));
  };
  const removeBrackets = list =>
    remove(
      source.lastIndexOf('<', list.pos),
      source.indexOf('>', list.end) + 1,
    );
  const removeElements = elements =>
    elements.forEach((element, i) => {
      if (!element.isTypeOnly) return;
      const next = elements[i + 1];
      if (next) remove(element.getStart(), next.getStart());
      else {
        const comma = /^\s*,/.exec(source.slice(element.end));
        remove(element.getStart(), element.end + (comma?.[0].length || 0));
      }
    });

  const visit = node => {
    if (ts.isStatement(node) && isType(node)) {
      removeStatement(node);
      return;
    }
    if (ts.isImportDeclaration(node))
      removeElements(node.importClause?.namedBindings?.elements || []);
    if (ts.isExportDeclaration(node))
      removeElements(node.exportClause?.elements || []);
    // `function (this: Type, other)`
    if (ts.isParameter(node) && node.name.getText() === 'this') {
      const { parameters } = node.parent;
      remove(
        node.getStart(),
        parameters[1] ? parameters[1].getStart() : parameters.end,
      );
      return;
    }
    // A field without a value only exists for its type
    if (ts.isPropertyDeclaration(node) && !node.initializer) {
      removeStatement(node);
      return;
    }

    if (node.typeParameters) removeBrackets(node.typeParameters);
    if (node.typeArguments) removeBrackets(node.typeArguments);
    if (
      node.type &&
      (ts.isParameter(node) ||
        ts.isVariableDeclaration(node) ||
        ts.isPropertyDeclaration(node) ||
        ts.isFunctionLike(node))
    )
      remove(source.lastIndexOf(':', node.type.getStart()), node.type.end);
    for (const token of [node.questionToken, node.exclamationToken])
      if (
        token &&
        (ts.isParameter(node) ||
          ts.isVariableDeclaration(node) ||
          ts.isPropertyDeclaration(node))
      )
        remove(token.getStart(), token.end);
    for (const modifier of node.modifiers || [])
      if (
        [
          Kind.PublicKeyword,
          Kind.PrivateKeyword,
          Kind.ProtectedKeyword,
          Kind.ReadonlyKeyword,
          Kind.AbstractKeyword,
          Kind.OverrideKeyword,
        ].includes(modifier.kind)
      ) {
        if (ts.isParameter(node))
          throw new Error(
            `${file}: assign "${node.name.getText()}" in the constructor instead of using a parameter property`,
          );
        remove(modifier.getStart(), modifier.end + 1);
      }
    if (ts.isHeritageClause(node) && node.token === Kind.ImplementsKeyword) {
      remove(node.getStart(), node.end);
      return;
    }
    if (ts.isEnumDeclaration(node))
      throw new Error(`${file}: enums have no direct JavaScript equivalent`);

    if (
      ts.isAsExpression(node) ||
      ts.isSatisfiesExpression(node) ||
      ts.isNonNullExpression(node)
    ) {
      visit(node.expression);
      remove(node.expression.end, node.end);
      return;
    }
    // Nothing inside a removed type has to be looked at
    ts.forEachChild(node, child => {
      if (!ts.isTypeNode(child) || ts.isExpressionWithTypeArguments(child))
        visit(child);
    });
  };
  visit(tree);

  // PropTypes
  if (file.endsWith('.tsx') && !/\.test\.tsx$/.test(file)) {
    const declarations = new Map(
      tree.statements
        .filter(
          node =>
            ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node),
        )
        .map(node => [node.name.getText(), node]),
    );
    let found = false;
    for (const statement of tree.statements) {
      let name;
      let component;
      if (ts.isFunctionDeclaration(statement)) {
        name = statement.name?.getText();
        component = statement;
      } else if (ts.isVariableStatement(statement)) {
        const [declaration] = statement.declarationList.declarations;
        name = declaration.name.getText();
        component = declaration.initializer;
        if (!component || !ts.isFunctionLike(component)) continue;
      }
      if (!component?.body || !/^[A-Z]/.test(name || '')) continue;
      const text = propTypesOf(name, component, declarations);
      if (text) {
        insert(statement.end, text);
        found = true;
      }
    }
    if (found) {
      const imports = tree.statements.filter(ts.isImportDeclaration);
      const react = imports.find(i => i.moduleSpecifier.text === 'react');
      const statement = "import PropTypes from 'prop-types';\n";
      const after = react || imports[0];
      if (!after) insert(tree.statements[0].getStart(), statement);
      else if (isType(after)) insert(after.getStart(), statement);
      else insert(after.end + 1, statement);
    }
  }

  // From the end, so that earlier positions stay valid. An insertion goes after
  // the removal that starts at the same position.
  return edits
    .sort((a, b) => b.start - a.start || b.end - a.end)
    .reduce(
      (text, edit) =>
        text.slice(0, edit.start) + edit.text + text.slice(edit.end),
      source,
    )
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, comment =>
      comment
        .replace(/@typescript-eslint\/no-unused-vars/g, 'no-unused-vars')
        .replace(/([\w/-]+)\.tsx?\b/g, '$1.js'),
    );
}

/**
 * @param {string} source - TypeScript
 * @param {string} file - Path of the TypeScript file
 * @returns {Promise<string>} Formatted JavaScript, '' if there were only types
 */
async function toJavaScript(source, file) {
  const code = stripTypes(source, file);
  if (!code) return '';
  const target = path.resolve(toJavaScriptPath(file));
  const options = await prettier.resolveConfig(target);
  return prettier
    .format(code, { ...options, filepath: target })
    .catch(error => {
      throw new Error(`${file} cannot be converted: ${error.message}`);
    });
}

module.exports = { toJavaScript, toJavaScriptPath };
