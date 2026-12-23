import ts from "typescript";
import type { Location, SourceFile } from "../types";
import type { Facts } from "./types";

const HTTP_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
const ROUTER_NAME = /app|router|server|fastify|routes?$/i;

/** Parses one file and records environment reads and router calls. Nothing is executed or type-checked. */
export function readSource(file: SourceFile, facts: Facts): void {
  const source = parse(file);
  const locate = (node: ts.Node): Location => {
    const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
    return { path: file.path, startLine: line, endLine: line };
  };
  const readsVariable = (name: string, node: ts.Node) => {
    if (!facts.environmentReads.has(name)) facts.environmentReads.set(name, locate(node));
  };

  // Names that hold the whole environment, as in `const env = process.env`.
  const aliases = new Set<string>();
  const visit = (node: ts.Node): void => {
    if ((ts.isVariableDeclaration(node) || ts.isParameter(node)) && node.initializer && isEnvironment(node.initializer)) {
      if (ts.isIdentifier(node.name)) aliases.add(node.name.text);
    }
    if (readsComputedName(node, aliases)) facts.computedEnvironmentRead ??= locate(node);
    if (ts.isPropertyAccessExpression(node) && isEnvironment(node.expression)) readsVariable(node.name.text, node);
    else if (ts.isElementAccessExpression(node) && isEnvironment(node.expression)) {
      if (ts.isStringLiteralLike(node.argumentExpression)) readsVariable(node.argumentExpression.text, node);
    } else if (ts.isVariableDeclaration(node) && node.initializer && isEnvironment(node.initializer)) {
      if (ts.isObjectBindingPattern(node.name)) {
        for (const { propertyName, name } of node.name.elements) readsVariable((propertyName ?? name).getText(source), node);
      }
    } else if (ts.isCallExpression(node)) readRouterCall(node, facts, locate);
    ts.forEachChild(node, visit);
  };
  visit(source);
}

export function parse({ path, content }: SourceFile): ts.SourceFile {
  const kind = /\.[jt]sx$|\.jsx?$/.test(path) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true, kind);
}

/** `process.env` or `import.meta.env`. */
function isEnvironment(node: ts.Expression): boolean {
  if (!ts.isPropertyAccessExpression(node) || node.name.text !== "env") return false;
  return (ts.isIdentifier(node.expression) && node.expression.text === "process") || ts.isMetaProperty(node.expression);
}

/** `process.env[name]`, the same through an alias, or `Object.entries(process.env)`. */
function readsComputedName(node: ts.Node, aliases: Set<string>): boolean {
  const isWhole = (value: ts.Expression) => isEnvironment(value) || (ts.isIdentifier(value) && aliases.has(value.text));
  if (ts.isElementAccessExpression(node)) return isWhole(node.expression) && !ts.isStringLiteralLike(node.argumentExpression);
  return (
    ts.isCallExpression(node) &&
    ts.isPropertyAccessExpression(node.expression) &&
    ts.isIdentifier(node.expression.expression) &&
    node.expression.expression.text === "Object" &&
    node.arguments.some(isWhole)
  );
}

function readRouterCall(call: ts.CallExpression, facts: Facts, locate: (node: ts.Node) => Location): void {
  if (!ts.isPropertyAccessExpression(call.expression)) return;
  const [first, second] = call.arguments;
  if (!first) return;
  const name = call.expression.name.text;
  const method = name === "all" ? "ANY" : name.toUpperCase();
  const isRoute = second !== undefined && (method === "ANY" || HTTP_METHODS.has(method));
  const path = ts.isStringLiteralLike(first) ? first.text : undefined;
  const receiver = leftmostName(call.expression.expression);
  const isRouter = ROUTER_NAME.test(receiver) || isCreatedAsRouter(receiver, call.getSourceFile()) || call.arguments.slice(1).some(isFunction);

  if (isRoute && isRouter && path?.startsWith("/")) {
    facts.routes.push({ method, route: path, location: locate(call), isFullPath: false });
  } else if (ROUTER_NAME.test(receiver) && ((isRoute && path === undefined) || addsUnknownRoutes(name, first, second))) {
    facts.unresolvedRoutes ??= locate(call);
  }
}

const isFunction = (node: ts.Expression) => ts.isArrowFunction(node) || ts.isFunctionExpression(node);

/** `const items = new Hono()`: a router whose name does not say so. */
function isCreatedAsRouter(name: string, source: ts.SourceFile): boolean {
  if (!/^\w+$/.test(name)) return false;
  return new RegExp(`\\b${name}\\s?=\\s?(new\\s)?[\\w.]{0,40}(Router|express|Hono|fastify)\\b`, "i").test(source.text);
}

/** Calls that mount or define routes whose full path syntax alone cannot tell. Plain middleware is not one. */
function addsUnknownRoutes(name: string, first: ts.Expression, second: ts.Expression | undefined): boolean {
  if (["route", "basePath", "mount", "group"].includes(name)) return true;
  if (name === "register") return second !== undefined;
  const isPrefix = ts.isStringLiteralLike(first) || ts.isIdentifier(first) || ts.isPropertyAccessExpression(first) || ts.isTemplateExpression(first);
  return name === "use" && second !== undefined && isPrefix;
}

/** The variable a call chain starts from: `app` in `app.get(...).post(...)`. */
function leftmostName(node: ts.Expression): string {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isPropertyAccessExpression(node)) return node.expression.kind === ts.SyntaxKind.ThisKeyword ? node.name.text : leftmostName(node.expression);
  if (ts.isCallExpression(node)) return leftmostName(node.expression);
  return "";
}

/** HTTP methods a Next.js route file exports, with their lines. Undefined when `export *` hides them. */
export function exportedMethods(file: SourceFile): Map<string, Location> | undefined {
  const source = parse(file);
  const methods = new Map<string, Location>();
  const add = (name: ts.Node) => {
    const text = ts.isIdentifier(name) ? name.text : "";
    const line = source.getLineAndCharacterOfPosition(name.getStart(source)).line + 1;
    if (HTTP_METHODS.has(text)) methods.set(text, { path: file.path, startLine: line, endLine: line });
  };
  for (const statement of source.statements) {
    if (ts.isExportDeclaration(statement)) {
      if (!statement.exportClause) return undefined;
      if (ts.isNamedExports(statement.exportClause)) statement.exportClause.elements.forEach((element) => add(element.name));
    } else if (ts.canHaveModifiers(statement) && ts.getModifiers(statement)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
      if (ts.isFunctionDeclaration(statement) && statement.name) add(statement.name);
      if (ts.isVariableStatement(statement)) {
        for (const { name } of statement.declarationList.declarations) {
          if (ts.isObjectBindingPattern(name)) name.elements.forEach((element) => add(element.name));
          else add(name);
        }
      }
    }
  }
  return methods;
}
