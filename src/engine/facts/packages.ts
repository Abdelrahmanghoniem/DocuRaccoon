import ts from "typescript";
import { directoryOf } from "../files";
import type { Location, SourceFile } from "../types";
import type { DeclaredVersion, PackageFacts } from "./types";

/** Parsed with TypeScript's JSON parser because it keeps positions. Returns undefined for invalid JSON. */
export function readPackage({ path, content }: SourceFile): PackageFacts | undefined {
  try {
    JSON.parse(content);
  } catch {
    return undefined;
  }
  const source = ts.parseJsonText(path, content);
  const root = source.statements[0]?.expression;
  if (!root || !ts.isObjectLiteralExpression(root)) return undefined;

  const entries = (object: ts.Expression | undefined) =>
    object && ts.isObjectLiteralExpression(object)
      ? object.properties.filter(ts.isPropertyAssignment).map((property) => {
          const line = source.getLineAndCharacterOfPosition(property.getStart(source)).line + 1;
          const location: Location = { path, startLine: line, endLine: line };
          return { name: (property.name as ts.StringLiteral).text, value: property.initializer, location };
        })
      : [];
  const section = (name: string) => entries(entries(root).find((entry) => entry.name === name)?.value);
  const text = (value: ts.Expression) => (ts.isStringLiteral(value) ? value.text : "");

  const engine = section("engines").find((entry) => entry.name === "node");
  const dependencies = new Map<string, DeclaredVersion[]>();
  for (const { name, value, location } of ["dependencies", "devDependencies", "peerDependencies"].flatMap(section)) {
    dependencies.set(name, [...(dependencies.get(name) ?? []), { range: text(value), location }]);
  }
  return {
    path,
    directory: directoryOf(path),
    scripts: new Map(section("scripts").map((entry) => [entry.name, entry.location])),
    dependencies,
    node: engine && { range: text(engine.value), location: engine.location },
  };
}
