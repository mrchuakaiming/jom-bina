# Project instructions

This repository uses Spec-Driven Development (SDD) with OpenSpec. Any AI agent working here should follow these project skills before making changes.

## SDD skills

Project skills live in `.agents/skills/`. Read the relevant `SKILL.md` before starting work.

| Skill | Use when | Path |
|---|---|---|
| `architecture` | Designing, reviewing, or changing application architecture, project structure, layers, module responsibilities, data flow, or dependency boundaries | `.agents/skills/architecture/SKILL.md` |
| `coding-standards` | Writing, reviewing, or changing TypeScript, SvelteKit, Supabase, or Vitest code | `.agents/skills/coding-standards/SKILL.md` |
| `git-commit-guidelines` | Preparing, reviewing, or pushing a git commit | `.agents/skills/git-commit-guidelines/SKILL.md` |

## Commit rules

- Always follow `.agents/skills/git-commit-guidelines/SKILL.md` when creating, reviewing, or pushing a git commit in this repository.
- Commit and push frequently in small, working changes; stage and commit one file at a time.
- Use the format `<type>: <specific change in <file_or_area>>`, followed by short bullets explaining what changed, why it matters, and the effect in plain language a non-IT reader can understand.
- Never commit secrets, generated files, failing checks, or unrelated edits.
