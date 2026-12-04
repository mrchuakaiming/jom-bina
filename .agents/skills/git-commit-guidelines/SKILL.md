---
name: git-commit-guidelines
description: Use whenever preparing a git commit message, committing code, or pushing commits in this repository. Applies the project's small, one-file-at-a-time, plain-language commit standard.
---

# Git Commit Guidelines

Follow these rules every time you create or review a git commit in this repository. The aim is a history that a non-IT reader can understand immediately: what changed, where, why, and what effect it has.

## Commit message format

```text
<type>: <specific change in <file_or_area>>

- <what changed, how, and why it matters>
- <what changed, how, and the effect for readers or users>

<optional one-sentence outcome in plain language>
```

The angle brackets are placeholders; do not write them. The first line MUST start with one lowercase `type`, a colon, and a short specific summary. Name the file or area when it removes ambiguity. Bullets explain the real change in everyday language.

### Allowed types

| Type | Use when | Example |
| --- | --- | --- |
| `feat` | A new capability or user-visible behavior is added | `feat: add month filter to calendar page` |
| `fix` | Wrong behavior is corrected | `fix: show correct stamp count on passport page` |
| `docs` | Only documentation or comments change | `docs: add demo account steps to README` |
| `chore` | Tooling, dependencies, or configuration change | `chore: add Vitest configuration` |
| `refactor` | Code is reorganised without changing behavior | `refactor: split community card into its own component` |
| `test` | Only tests are added or changed | `test: cover search filter in directory page` |
| `style` | Formatting only, no behavior change | `style: align marketplace card spacing` |
| `build` | Build or deployment setup changes | `build: configure Vercel adapter` |
| `ci` | Automation or pipeline changes | `ci: run Vitest on pull requests` |
| `perf` | Something becomes faster or lighter | `perf: cache community list on directory page` |
| `revert` | An earlier change is undone | `revert: remove broken stamp awarding change` |

If a change contains two kinds of work, pick the type that matches the user-visible outcome, then explain the rest in the bullets.

## Write for a non-IT reader

- Say what a reader or user can notice, not just the internal code name.
- Explain technical names the first time they appear, or replace them with everyday words.
- State why the change matters: easier to use, clearer to read, prevents a mistake, matches real behavior, etc.
- Be specific: `fix: correct join button state on activity page` is good; `bug fix` is not.
- Keep it short. One clear first line and two or three bullets are usually enough.

## When to commit and push

- Commit frequently, after each small change that still works.
- Commit **one file at a time**. If several files changed, make separate commits in a sensible order.
- Push after each commit so the work is saved and the history stays easy to follow.
- Do not commit incomplete work, failing checks, secrets, generated files, or unrelated edits.
- Run the relevant checks before committing. If a check fails, fix it before the commit.
- If you are asked to commit: stage only the intended file, write the message in the format above, commit, push, and then move to the next file only if asked.

## Example: converting a helper to TypeScript

### Code change

```ts
/**
 * Returns the product of two numbers.
 */
export function multiplyTwoNumbers(i: number, j: number): number {
  return i * j;
}
```

### Bad commit message

```text
update file
changed ui layout
final fix
bug fix
```

### Good commit message

```text
refactor: convert multiplication helper to TypeScript in calculator.ts

- Renamed `multipyTwoNumbers()` to `multiplyTwoNumbers()` in `calculator.ts` so callers can find the helper without guessing the spelling.
- Corrected the comment to describe the product of `i` and `j`; the old text said `i + j`, which could mislead readers about the result.
- Added explicit `number` input and return types so passing the wrong kind of value is caught before the app runs.

The calculator helper is now easier to call, easier to understand, and safer to use.
```

If the same change also needs `app.ts` updated to call the helper, use a second commit: `feat: use multiplication helper in app.ts`. Do not combine the two files into one commit.

## Replace vague messages

| Bad message | Better message |
| --- | --- |
| `update file` | `docs: add demo account steps to README` |
| `added comments` | `docs: clarify multiplication comment in calculator.ts` |
| `last rework` | `fix: correct join button state on activity page` |
| `redesign the UI` | `refactor: simplify navigation layout in app shell` |
| `bug fix` | `fix: prevent duplicate stamps on passport page` |

## Quick self-check

- [ ] One file only?
- [ ] Small change that still works?
- [ ] First line has `type: specific change in file or area`?
- [ ] Bullets say what changed, why, and the effect in plain language?
- [ ] No vague words like "update", "rework", or "stuff"?
- [ ] Checks pass and no secrets or generated files are included?
- [ ] Committed and pushed?
