// Generates synthetic multi-language fixtures for the comment-free-diff
// extension. All content is generated. Nothing here is real or proprietary.
// Usage: node gen.js base | node gen.js huge
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const mode = process.argv[2] || "base";
const HDR = "GENERATED SYNTHETIC FIXTURE — not real code, safe to publish.";

function write(rel, content) {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

const CMT = { js: "//", ts: "//", java: "//", py: "#", rb: "#" };

// A product source file with periodic line and block comments.
function product(lang, name, members) {
  const c = CMT[lang];
  const L = [`${c} ${HDR}`, `${c} module: ${name} (${lang})`, ""];
  const body = [];
  for (let i = 1; i <= members; i++) {
    if (i % 6 === 0) body.push(`${c} step ${i}: describe the next operation`);
    if (i % 11 === 0 && (lang === "js" || lang === "ts" || lang === "java")) {
      body.push("/*", ` * multi-line note for ${name} ${i}`, " * keep this block", " */");
    }
    body.push(member(lang, name, i));
  }
  return wrap(lang, name, L, body);
}

function member(lang, name, i) {
  switch (lang) {
    case "js":
    case "ts":
      return `export function ${name}_${i}(x) { return x + ${i}; } // adds ${i}`;
    case "py":
      return `def ${name}_${i}(x):\n    return x + ${i}  # adds ${i}`;
    case "rb":
      return `def ${name}_${i}(x)\n  x + ${i} # adds ${i}\nend`;
    case "java":
      return `    public int ${name}_${i}(int x) { return x + ${i}; } // adds ${i}`;
  }
}

function wrap(lang, name, header, body) {
  if (lang === "java") {
    const cls = name.charAt(0).toUpperCase() + name.slice(1);
    return [
      "package com.x;",
      ...header,
      `public class ${cls} {`,
      ...body,
      "}",
      "",
    ].join("\n");
  }
  if (lang === "rb") {
    const mod = name.charAt(0).toUpperCase() + name.slice(1);
    return [...header, `module ${mod}`, ...body, "end", ""].join("\n");
  }
  return [...header, ...body, ""].join("\n");
}

// A unit-test file (matches the extension's unit-test rules).
function unitTest(lang, name, cases) {
  const c = CMT[lang];
  const L = [`${c} ${HDR}`, `${c} unit tests for ${name}`, ""];
  for (let i = 1; i <= cases; i++) {
    if (lang === "js" || lang === "ts") L.push(`test("${name} case ${i}", () => { expect(${name}_${i}(0)).toBe(${i}); });`);
    else if (lang === "py") L.push(`def test_${name}_${i}():\n    assert ${name}_${i}(0) == ${i}`);
    else if (lang === "rb") L.push(`it "${name} case ${i}" do\n  expect(${name}_${i}(0)).to eq(${i})\nend`);
    else L.push(`    @Test public void ${name}_${i}() { assertEquals(${i}, ${name}_${i}(0)); }`);
  }
  if (lang === "java") return ["package com.x;", ...L.slice(0, 2), "public class Placeholder {", ...L.slice(2), "}", ""].join("\n");
  return L.join("\n") + "\n";
}

// An e2e/integration file — the extension must NEVER hide these.
function e2e(kind, name, steps) {
  const L = [`// ${HDR}`, `// e2e/${kind}: ${name}`, ""];
  if (kind === "feature") {
    return ["# " + HDR, "Feature: " + name, "  Scenario: run " + name,
      ...Array.from({ length: steps }, (_, i) => `    Then step ${i + 1} passes`), ""].join("\n");
  }
  for (let i = 1; i <= steps; i++) L.push(`it("${name} e2e ${i}", async () => { await page.goto("/x/${i}"); });`);
  return L.join("\n") + "\n";
}

// ---- File plan -----------------------------------------------------------

const SMALL = mode === "base";
const P = SMALL ? 14 : 70;         // members per shared product file
const N = SMALL ? 0 : 12;          // count of huge-only file groups

// Shared product files (present in both modes → modified in the huge PR).
write("src/js/core.js", product("js", "core", P));
write("src/ts/core.ts", product("ts", "core", P));
write("src/py/core.py", product("py", "core", P));
write("src/rb/core.rb", product("rb", "core", P));
write("src/java/src/main/java/com/x/Core.java", product("java", "core", P));

// Huge-only files: product + unit tests + e2e across the five languages.
for (let n = 1; n <= N; n++) {
  write(`src/js/mod${n}.js`, product("js", `mod${n}`, 40));
  write(`src/ts/mod${n}.ts`, product("ts", `mod${n}`, 40));
  write(`src/py/pkg/mod${n}.py`, product("py", `mod${n}`, 40));
  write(`src/rb/lib/mod${n}.rb`, product("rb", `mod${n}`, 40));
  write(`src/java/src/main/java/com/x/Mod${n}.java`, product("java", `mod${n}`, 40));

  write(`src/js/__tests__/mod${n}.test.js`, unitTest("js", `mod${n}`, 20));
  write(`src/ts/__tests__/mod${n}.test.ts`, unitTest("ts", `mod${n}`, 20));
  write(`src/py/tests/test_mod${n}.py`, unitTest("py", `mod${n}`, 20));
  write(`src/rb/spec/mod${n}_spec.rb`, unitTest("rb", `mod${n}`, 20));
  write(`src/java/src/test/java/com/x/Mod${n}Test.java`, unitTest("java", `mod${n}`, 20));

  write(`e2e/flow${n}.e2e.test.ts`, e2e("e2e", `flow${n}`, 15));
  write(`cypress/spec${n}.cy.ts`, e2e("cypress", `spec${n}`, 15));
  write(`features/feature${n}.feature`, e2e("feature", `feature${n}`, 15));
  write(`tests/playwright/pw${n}.spec.ts`, e2e("playwright", `pw${n}`, 15));
  write(`src/rb/spec/integration/int${n}_spec.rb`, e2e("integration", `int${n}`, 15));
  write(`src/java/src/test/java/com/x/Flow${n}IT.java`, e2e("failsafeIT", `flow${n}`, 15));
}

console.log(`generated fixtures in ${mode} mode`);
