// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// Runs an author's script with the given names in scope. An error becomes a problem that names
// the script's line, instead of a broken render.
export function runAuthorScript(code, scope, problems, details = {}) {
  try {
    // In a block of its own, the script's declarations may reuse a helper's name (const line = …).
    new Function(...Object.keys(scope), `{${code}\n}`)(...Object.values(scope));
  } catch (error) {
    // Function() puts two lines of its own before the script's first.
    const line = String(error.stack || '').match(/<anonymous>:(\d+):\d+/);
    const where = line ? { line: Number(line[1]) - 2 } : {};
    problems.push({ rule: 'script-error', ...details, message: error.message, ...where });
  }
}
