import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * Vercel compiles each file in api/ on its own and runs it as a Node ES module ("type": "module"),
 * keeping import paths as written. Node needs the file extension, so `./_bootstrap` crashes the
 * function on load (every request → 500 "A server error has occurred") while Vite, Vitest and
 * tsc accept it. Relative imports must therefore say `./_bootstrap.js`.
 */
const API_DIR = new URL('./', import.meta.url);

const apiFiles = readdirSync(API_DIR).filter((name) => name.endsWith('.ts'));

/** Relative module paths Node loads at runtime (`import type` / `export type` are erased). */
function runtimeRelativeImports(fileName: string): string[] {
  const source = ts.createSourceFile(
    fileName,
    readFileSync(new URL(fileName, API_DIR), 'utf8'),
    ts.ScriptTarget.Latest,
  );
  const paths: string[] = [];
  for (const statement of source.statements) {
    const isRuntime =
      (ts.isImportDeclaration(statement) && !statement.importClause?.isTypeOnly) ||
      (ts.isExportDeclaration(statement) && !statement.isTypeOnly);
    if (!isRuntime) continue;
    const specifier = statement.moduleSpecifier;
    if (specifier && ts.isStringLiteral(specifier) && specifier.text.startsWith('.')) {
      paths.push(specifier.text);
    }
  }
  return paths;
}

describe('api/ imports', () => {
  it('checks the deployed function', () => {
    expect(apiFiles).toContain('fpl.ts');
    expect(runtimeRelativeImports('fpl.ts')).toEqual(['./_bootstrap.js']);
  });

  it.each(apiFiles)('%s gives every relative import a .js extension', (fileName) => {
    expect(runtimeRelativeImports(fileName).filter((path) => !path.endsWith('.js'))).toEqual([]);
  });
});
