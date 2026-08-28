# comment-free-diff-fixtures

Synthetic test fixtures for the **Comment-free diff** Chrome extension.

Every file here is produced by `gen.js`. Nothing is real or proprietary. The
repository exists only to test the extension on a large, realistic-looking
GitHub diff.

The fixtures cover the five supported languages (JavaScript, TypeScript,
Python, Ruby, Java) and three file classes:

- **Product code** with line and block comments.
- **Unit tests** in each language's convention (`*.test.*`, `*_spec.rb`,
  `test_*.py`, `src/test/java/**/*Test.java`).
- **e2e / integration** files (`*.e2e.test.ts`, Cypress `*.cy.ts`, Cucumber
  `*.feature`, Playwright specs, RSpec `spec/integration`, JUnit `*IT.java`).
  The extension must never hide these.

Regenerate:

```
node gen.js base   # small baseline
node gen.js huge   # large change set
```
