import ts from "typescript";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve, relative } from "node:path";
import assert from "node:assert/strict";
const opts = ts.convertCompilerOptionsFromJson(
  JSON.parse(readFileSync("tsconfig.json", "utf8")).compilerOptions,
  process.cwd(),
).options;
const paths = ["src", "scripts", "tests"].flatMap((folder) =>
  readdirSync(folder, { recursive: true })
    .filter((f) => /\.(?:[cm]?[jt]sx?)$/.test(f))
    .map((f) => resolve(folder, f)),
);
const rel = (file) => relative(process.cwd(), file).replaceAll("\\", "/");
for (const f of paths) {
  const file = resolve(f),
    name = rel(file);
  const layer =
    name === "src/modules/domain.ts" ? "domain" : name.split("/")[3];
  function check(spec) {
    const target = ts.resolveModuleName(spec, file, opts, ts.sys).resolvedModule
      ?.resolvedFileName;
    const dest = target ? rel(target) : spec.replaceAll("\\", "/");
    if (name.startsWith("src/modules/"))
      assert(
        !dest.includes("/composition/"),
        "Composition imported in " + name,
      );
    const contract =
      dest.startsWith("src/modules/") &&
      (/\/domain\//.test(dest) || dest.endsWith("/domain.ts"));
    if (dest.includes("/adapters/"))
      assert.equal(
        name,
        "src/composition/bindings.ts",
        "Adapter imported outside composition: " + name,
      );
    if (
      name.startsWith("src/modules/") &&
      ["domain", "application", "ports"].includes(layer)
    ) {
      assert(
        contract || (layer !== "domain" && dest.includes("/ports/")),
        name + " violates dependency rule: " + dest,
      );
    }
  }
  const source = ts.createSourceFile(
    name,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
  );
  function visit(node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier
    )
      check(node.moduleSpecifier.text);
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        node.expression.getText(source) === "require")
    )
      check(node.arguments[0].text);
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
      check(node.argument.literal.text);
    ts.forEachChild(node, visit);
  }
  visit(source);
}
console.log("Dependency rules passed for " + paths.length + " source files");
