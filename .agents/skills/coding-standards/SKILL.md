---
name: coding-standards
description: Use whenever writing, reviewing, or changing TypeScript, SvelteKit, Supabase, or Vitest code in this repository. Applies the project's mandatory coding, testing, security, and documentation standards.
---
# Coding Standards

These rules are mandatory for all application code, server code, database access code, and tests in this repository. They apply to the TypeScript, SvelteKit, Supabase, and Vitest stack.

The terms **MUST**, **MUST NOT**, **SHOULD**, and **MAY** are normative: MUST and MUST NOT are requirements; SHOULD is a rule that may be departed from only for a documented technical reason; MAY indicates an allowed option.

## 1. Spec-driven implementation

- Every feature or behavior change MUST be traceable to an approved OpenSpec requirement and task.
- Implement only behavior described by the approved specifications. Do not add unrequested behavior, fields, roles, permissions, or workflows.
- Every acceptance scenario MUST be covered by an automated test when the behavior can be tested automatically.
- When a requirement is missing, ambiguous, or contradictory, update or clarify the relevant OpenSpec artifact before implementing the affected behavior. Do not resolve requirement conflicts by silently choosing an interpretation in code.
- When implementation constraints require a change to the agreed design, update the relevant OpenSpec design or task artifact before proceeding.
- A change MUST NOT be considered complete until its implementation, tests, and affected acceptance scenarios agree.

## 2. General code rules

- Write code that has one clear responsibility. Keep functions, components, and modules focused on a single task.
- Use descriptive names. Do not use unexplained names such as `x`, `tmp`, `data1`, `val`, or `handleData` outside short, conventional scopes such as loop indexes.
- Use `const` by default. Use `let` only when reassignment is required. Do not use `var`.
- Keep business rules in one authoritative module. Do not copy the same validation, permission check, calculation, or transformation into multiple routes or components.
- Separate presentation, business logic, and data access according to `/agents/skills/architecture/SKILL.md`.
- Do not put unrelated features in the same module.
- Do not add a dependency when the existing TypeScript, SvelteKit, or project utilities can solve the problem without unnecessary complexity.
- Keep changes focused. Do not reformat, rename, or rewrite unrelated code as part of a feature or bug fix.
- Do not leave dead code, commented-out implementation, debugging statements, or unused imports in a change.

## 3. TypeScript rules

### Type safety

- Use TypeScript for application and server-side code. Plain JavaScript MUST NOT be introduced unless a tool or configuration file requires it.
- TypeScript strict mode MUST remain enabled.
- Add explicit parameter and return types to exported functions, reusable functions, and functions implementing business rules.
- Allow type inference for local variables when the assigned value makes the type unambiguous.
- Use specific object types, literal unions, and discriminated unions. Do not use broad types such as `object` or `Record<string, any>` as substitutes for real data models.
- Do not use `any`. Use `unknown` for untrusted or not-yet-validated values, then narrow or validate the value before using it.
- Do not use non-null assertions (`!`) to bypass a possible null or undefined value. Handle the missing-value case explicitly.
- Do not use type assertions (`as SomeType`) to silence a type error. Use an assertion only when the value has already been validated at a runtime boundary and TypeScript cannot infer that validation; keep the assertion local to that boundary.
- Do not use `// @ts-ignore`. Use `// @ts-expect-error` only when a known external typing issue makes it necessary, and explain the exact reason on the preceding line.
- Use `import type` for imports used only as types.
- Do not leave asynchronous operations unhandled. Await promises or explicitly handle the rejection.
- Use `async`/`await` for asynchronous control flow. Do not create nested promise chains when `async`/`await` expresses the flow more clearly.

### Types and data models

- Reuse shared types for shared domain concepts. Do not define duplicate versions of the same data shape in multiple modules.
- Keep Supabase-generated database types synchronized with the database schema. Do not guess table names, column names, nullability, or query result shapes.
- Derive application types from generated database types where appropriate. Define separate view or form types only when their shape is genuinely different from the database record.
- Represent the project roles using the exact values `visitor` and `steward`. Do not introduce alternate role names for the same permissions.
- Represent states with explicit unions rather than unrelated boolean flags when the states are mutually exclusive.

### Example

```ts
/**
 * Filters communities by a case-insensitive name match.
 * An empty search term returns every community.
 */
export function filterCommunities(
  communities: Community[],
  searchTerm: string,
): Community[] {
  const normalizedTerm = searchTerm.trim().toLowerCase();

  if (normalizedTerm.length === 0) {
    return communities;
  }

  return communities.filter((community) =>
    community.name.toLowerCase().includes(normalizedTerm),
  );
}
```

## 4. Naming conventions

Use the following conventions consistently.

| Item | Required convention | Example |
|---|---|---|
| Variables and functions | `camelCase` | `communityList`, `filterCommunities` |
| Boolean variables and functions | Prefix with `is`, `has`, `can`, or `should` where applicable | `isSteward`, `hasJoined`, `canEditCommunity` |
| Types, interfaces, and classes | `PascalCase` | `Community`, `UserProfile` |
| Svelte component files | `PascalCase.svelte` | `CommunityCard.svelte` |
| General TypeScript files | lowercase `kebab-case` | `community-service.ts`, `date-utils.ts` |
| Feature and route directories | lowercase `kebab-case` | `community-directory/`, `learning-passport/` |
| SvelteKit route files | Use the exact SvelteKit special filenames | `+page.svelte`, `+page.server.ts` |
| True module-level constants | `UPPER_SNAKE_CASE` | `MAX_UPLOAD_SIZE` |
| Other constant bindings | `camelCase` | `defaultFilters` |
| CSS classes | `kebab-case` | `.community-card__title` |
| Database tables and columns | `snake_case` | `user_profiles`, `community_id` |
| Environment variables | `UPPER_SNAKE_CASE` | `PUBLIC_SUPABASE_URL` |
| TypeScript test files | `<module-name>.test.ts` | `community-service.test.ts` |

Additional naming rules:

- Name functions with verbs that describe their result, such as `getCommunityBySlug`, `filterFestivals`, `canEditCommunity`, and `awardMissionStamp`.
- Use `Id` consistently in TypeScript identifiers, such as `userId` and `communityId`; use `id` for database primary-key columns when that is the schema name.
- Use `Url` in TypeScript identifiers, such as `imageUrl` and `redirectUrl`.
- Use abbreviations only when they are widely established in the codebase or domain, such as `id`, `URL`, and `API`.
- Use the existing database table and column names. Do not rename database concepts in application queries or introduce synonyms for the same field.
- Use plural table names when defined by the database schema, including `communities`, `festivals`, `products`, `activities`, `activity_joins`, `missions`, and `mission_stamps`.

## 5. File organisation and code placement

- Place files according to the module boundaries and directory structure defined in `/agents/skills/architecture/SKILL.md`.
- Use SvelteKit's required route filenames and route locations. Do not create alternative route entry points that bypass the framework conventions.
- Keep route-specific page rendering and route loading/action logic in the relevant route modules.
- Place reusable UI components in the shared component location defined by the architecture. Do not duplicate a shared component across features.
- Place reusable business rules and data-access functions in the modules assigned to them by the architecture. Do not make page components the source of truth for shared business rules.
- Keep server-only modules, secrets, and privileged data access in server-only locations. Never import a server-only module into browser-executed code.
- Keep pure utility functions free of database, network, browser, and file-system side effects.
- Keep each file focused on one feature or responsibility. Split a file when it contains unrelated responsibilities or becomes difficult to navigate; do not create one-line modules without a clear reuse or boundary requirement.
- Place tests beside the code they test or in the central test directory defined by the architecture. Use one placement convention consistently.

## 6. Svelte and user interface rules

### Components and state

- Use Svelte and SvelteKit APIs supported by the versions installed in the repository. Do not mix incompatible syntax from different framework versions.
- Give each component one clear presentation or interaction responsibility.
- Define and type component props. Make required and optional props explicit.
- Keep non-trivial business rules out of markup and event handlers. Call typed functions from the appropriate business or feature module.
- Keep state at the lowest component level that owns it. Share state only when more than one component needs the same source of truth.
- Use stable record identifiers as keys when rendering lists of database records.
- Do not access browser-only globals such as `window` or `document` during server-side module evaluation or server rendering.
- Do not render untrusted user content with Svelte's raw HTML mechanism. Render it as text. Raw HTML is permitted only for trusted, sanitized content with an explicit security review.

### HTML and accessibility

- Use semantic HTML elements such as `main`, `nav`, `header`, `section`, `button`, and `form` according to their meaning.
- Use a `<button>` for an action and an `<a>` element for navigation. Do not use clickable `div` or `span` elements as substitutes.
- Associate every form control with a visible label. Placeholder text MUST NOT be the only label.
- Use the correct input type and validation constraints for each form field.
- Ensure all interactive controls are keyboard-operable and have a visible focus state.
- Provide meaningful alternative text for informative images. Use empty alternative text for purely decorative images.
- Maintain a logical heading hierarchy. Do not choose heading levels only for their visual size.
- Provide accessible names for icon-only controls.
- Display loading, empty, success, and error states for asynchronous user-facing operations where applicable. Do not leave the user with an unexplained blank area when data is unavailable or a request fails.
- Keep styling consistent with shared design tokens and reusable styles. Do not add page-specific overrides that unintentionally alter shared components.

## 7. Supabase, data access, and security

### Supabase client and sessions

- Create Supabase clients using the repository's configured `@supabase/ssr` approach. Do not create independent clients with inconsistent session handling.
- Use the authenticated, cookie-aware server client for protected server-side reads and writes.
- Perform protected mutations through SvelteKit server actions or server-only modules using the authenticated user's session.
- Use the anon key for normal application access. The service-role key MUST NOT be used by runtime application code.
- Keep the service-role key restricted to controlled seed or administrative scripts. Never expose it to browser code, client bundles, logs, or public environment variables.
- Prefix an environment variable with `PUBLIC_` only when its value is safe to expose to every browser user. Never use the public prefix for passwords, private tokens, or service keys.

### Authorization and validation

- Enable and enforce Supabase Row Level Security (RLS) for tables exposed to application clients.
- Treat RLS policies as the database authorization boundary. Client-side visibility checks and server-side role checks MUST NOT replace RLS.
- Derive the acting user ID from the authenticated session. Never trust a user ID supplied in form data or request parameters as proof of identity or record ownership.
- Allow visitors to create or update only their own personal progress records. Enforce ownership through RLS using the authenticated user identity.
- Allow stewards to modify only records belonging to the community linked to their authenticated profile. Verify the steward's role and linked `community_id`; never trust a browser-supplied community ID as authorization.
- Validate all user-submitted data on the server before using it in a database write. Client-side validation MUST NOT be the only validation.
- Validate IDs, required fields, lengths, formats, enum values, and allowed state transitions at the server boundary.
- Do not assume that hiding a control in the UI prevents a user from calling its underlying action directly.

### Queries, storage, and sensitive data

- Check and handle the error returned by every Supabase query, mutation, upload, and authentication operation.
- Select only the columns required by the current operation. Do not use `select('*')` for routine application queries when the required columns are known.
- Keep repeated query logic in the designated data-access module. Do not duplicate query definitions across unrelated routes.
- Enforce upload file type and size restrictions on the server or through storage policies, not only in the browser.
- Do not store passwords, access tokens, magic links, or service keys in application records or logs.
- Do not log unnecessary personal information. Remove credentials and sensitive values from diagnostic messages.
- Keep local `.env` files and credentials out of version control. Commit only example variable names with placeholder values.

## 8. Comments and documentation

### JSDoc

- Every exported function MUST have a JSDoc comment describing its purpose and externally observable behavior.
- Add `@param`, `@returns`, and `@throws` tags when the parameter meaning, return contract, or failure behavior is not clear from the function signature and description.
- Add JSDoc to exported types or properties when their purpose, constraints, or valid values are not clear from their names and types.
- Add JSDoc to non-exported functions when they contain non-obvious business rules, edge cases, side effects, or constraints that callers must understand.
- Do not add docstrings to simple local variables or obvious markup.

### Inline comments

- Place an inline comment immediately above the code it explains.
- Explain why a non-obvious rule exists, especially for authorization, data integrity, date handling, security controls, and workarounds.
- Do not write comments that merely repeat the code, such as `// increment i` above `i++`.
- Keep comments accurate. Update or remove a comment whenever the related code changes.
- Use `TODO:` only for work that is intentionally deferred. State what remains and include the related issue or OpenSpec task identifier when one exists.
- Add comments to SQL migrations when a policy, constraint, trigger, or schema decision is not self-explanatory.

### Example

```ts
/**
 * Checks whether a steward can edit the specified community.
 * A steward can edit only the community linked to their profile.
 */
export function canEditCommunity(
  profile: UserProfile,
  communityId: string,
): boolean {
  return profile.role === 'steward' && profile.community_id === communityId;
}
```

## 9. Error handling and user feedback

- Handle an error at the layer that can take the appropriate action.
- Check Supabase's returned `error` value after every request. Do not treat a resolved promise as proof that the database operation succeeded.
- Do not catch an error and silently ignore it. Handle it, rethrow it with useful context, or return a defined failure result.
- Do not use empty `catch` blocks.
- Distinguish expected outcomes such as missing records, invalid input, unauthenticated requests, and forbidden actions from unexpected system failures.
- Return clear, non-sensitive error messages to users. Do not expose raw database messages, stack traces, SQL, internal paths, or secrets in the UI.
- Log diagnostic information only on the server, and exclude credentials and unnecessary personal information.
- Show a success message only after the operation has actually succeeded.
- Do not silently substitute empty data for a failed request. Represent loading, empty, and error states separately.

## 10. Testing rules (Vitest)

### Required coverage

- Add or update automated tests for every feature change, business-rule change, and bug fix.
- Add at least one regression test for each fixed bug.
- Test the behavior described by the relevant OpenSpec acceptance scenarios. Do not test only implementation details or internal function calls.
- Use unit tests for pure functions and business rules, including filtering, date labelling, mission completion, and permission predicates.
- Use component tests for important user-visible states and interactions, including loading, empty results, validation, sign-in prompts, and successful or failed actions.
- Use integration tests for interactions across routes, feature modules, and data-access functions where the integration behavior is part of the requirement.
- Test both permitted and denied authorization cases. Include visitor ownership checks and attempts by a steward to modify a different community.
- Supabase mocks MUST NOT be treated as proof that RLS policies work. Verify database policies against a test or development Supabase database as part of the database verification process.

### Test quality

- Mock Supabase and external network services in the normal automated test suite. Unit and component tests MUST NOT depend on a live production service.
- Keep tests deterministic. Control the current date/time, random values, and generated IDs when they affect expected results.
- Cover empty input, missing optional data, invalid input, duplicate actions, unauthenticated requests, forbidden requests, and failed network/database operations where relevant to the requirement.
- Name test files `<module-name>.test.ts`.
- Use `describe` to group related behavior and `it` or `test` to describe each expected outcome.
- Write test names as observable outcomes, for example `it('rejects a steward editing a different community', ...)`.
- Do not delete, skip, or weaken a test merely to make a failing implementation pass. Change a test only when the requirement itself has changed, and update the related OpenSpec artifact.

## 11. Formatting and code consistency

- Use two spaces for indentation. Do not use tabs for indentation.
- Use single quotes for TypeScript strings. Use double quotes only when required to avoid escaping a string unnecessarily or by a syntax format that requires them.
- Use semicolons at the end of TypeScript statements.
- Use trailing commas in multiline arrays, objects, imports, and function arguments.
- Use braces for multi-line control-flow bodies. Do not omit braces from `if`, `else`, `for`, or `while` statements.
- Use parentheses around arrow-function parameters, including a single parameter.
- Use early returns for guard conditions instead of adding unnecessary levels of nesting.
- Break long expressions into named intermediate values when that makes the intent easier to understand.
- Apply the repository's shared formatter and linter configuration. Do not add personal editor rules or file-specific formatting overrides.
- Do not commit formatting-only changes mixed with unrelated behavior changes.

## 12. Completion checklist

A code change is complete only when all applicable items are satisfied.

- [ ] The implementation maps to an approved OpenSpec task and satisfies its acceptance scenarios.
- [ ] No behavior outside the approved requirement has been introduced.
- [ ] Names, file placement, and module boundaries follow this document and `/agents/skills/architecture/SKILL.md`.
- [ ] TypeScript strict checks pass without avoidable `any`, non-null assertions, unsafe casts, or suppressed errors.
- [ ] Server-only code and secrets are not exposed to browser code.
- [ ] User input is validated on the server, and authorization is enforced by RLS.
- [ ] Loading, empty, success, and error states are handled where applicable.
- [ ] Exported functions have the required JSDoc comments, and all comments remain accurate.
- [ ] Relevant Vitest tests have been added or updated and pass.
- [ ] The repository's type-check, test, and production-build commands pass.
- [ ] No secrets, local environment files, debugging statements, or unrelated changes are included.
