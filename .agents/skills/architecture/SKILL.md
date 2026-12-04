# Architecture

## 1. Chosen architectural pattern

### 1.1 Feature-based MVVM

The application MUST follow a **feature-based Model-View-ViewModel (MVVM)** architecture adapted to SvelteKit. The application is organised by functional features, with each feature containing its own UI components, ViewModels, and types where appropriate. 

The primary data flow is:

- **Page loading (reading data):** SvelteKit server load → Repository → Supabase → Server load returns data → View / ViewModel
- **User action (changing data):** View → ViewModel → View submits request → Server action → Repository → Supabase → Response

Shared functionality is placed in common modules rather than duplicated across features.

Domain functions are used by the appropriate layer when business rules or data transformations are required.

The architecture separates the following responsibilities:

- **View:** Displays information and handles user interactions.
- **ViewModel:** Manages UI-related state, derived data, filters, and interaction handlers.
- **Server load/actions:** Handles server-side requests, authentication context, input validation, and coordination of data operations.
- **Repository:** Handles database queries and mutations.
- **Domain:** Contains reusable business rules, validation logic, and calculations.
- **Database:** Stores persistent application data and enforces authorization through Row Level Security (RLS).

### 1.2 Reasons for choosing this architecture

- **Seven-day development period:** The architecture should be simple enough for the team to implement and understand quickly.
- **Feature independence:** Team members can work on different features with minimal conflicts.
- **Testability:** Business rules can be tested independently, while database operations can be mocked at the repository boundary.
- **Maintainability:** Clear module responsibilities reduce duplicated logic and make future changes easier.
- **Supabase integration:** Server-side access and RLS provide a consistent security boundary.
- **Agentic AI development:** Explicit module boundaries and naming conventions help AI coding agents generate code that follows the same structure.

---

## 2. Responsibilities of each architectural layer

### 2.1 View

**Location:** `src/routes/` and `src/lib/features/<feature>/components/`

The View is responsible for presenting information and receiving user interactions.

Responsibilities:

- Render data supplied by SvelteKit page data or component props.
- Display loading, empty, success, and error states where applicable.
- Forward user interactions to the appropriate ViewModel or SvelteKit form action.
- Use reusable components for repeated UI elements.
- Maintain accessible and responsive UI.

Rules:

- Views MUST NOT directly access Supabase.
- Views MUST NOT contain substantial business rules or database queries.
- Views SHOULD remain focused on presentation and event wiring.
- Simple presentation-only state MAY remain within a Svelte component when it is not shared or sufficiently complex to require a ViewModel.

### 2.2 ViewModel

**Location:** `src/lib/features/<feature>/<feature>.viewmodel.svelte.ts`

The ViewModel manages the UI-related logic for a page or feature.

Responsibilities:

- Manage reactive UI state using Svelte 5 reactivity.
- Manage filters, search terms, selected options, and derived lists.
- Provide action handlers for user interactions.
- Call pure domain functions when business rules or transformations are needed.
- Coordinate client-side interactions with SvelteKit server actions where necessary.

Rules:

- ViewModels MUST NOT duplicate business rules already defined in domain modules.
- A ViewModel MUST NOT be created for every individual Svelte component by default.
- Each page with substantial independent UI state SHOULD have its own ViewModel (the page or feature has enough interactive state or logic to justify one). 
- Shared logic SHOULD be extracted into reusable modules when multiple features genuinely need it and to avoid duplication.
- Components belonging to the same page MAY share a ViewModel when they need the same source of truth. 
- A simple component with only presentation and minor event handling MAY operate without a separate ViewModel.

**ViewModel initialisation and communication:**

The corresponding Svelte page (+page.svelte) creates or initialises its ViewModel using the data received from the server load function.

When a user performs an action requiring server-side processing, the ViewModel coordinates the UI interaction, while the View submits the request through the appropriate SvelteKit form action or request mechanism. The ViewModel MUST NOT directly import repositories or server-only modules.

For example:

1. `+page.server.ts` loads marketplace products.
2. SvelteKit passes the returned data to +page.svelte.
3. The page initialises its ViewModel with the loaded products.
4. The ViewModel manages filtering and sorting.
5. When the user performs a protected action, the View submits the appropriate request to the server, while the ViewModel manages the relevant UI state.

### 2.3 SvelteKit server loads and actions

**Location:** `src/routes/**/+page.server.ts`, `+layout.server.ts`, and `+server.ts` where applicable.

SvelteKit server-side modules handle requests and coordinate server-side operations.

Responsibilities:

- Load the data required by a page.
- Access the authenticated session and user profile through SvelteKit's server context.
- Validate user-submitted data before performing mutations.
- Call the appropriate repository functions.
- Return page data or structured action results to the View.
- Handle expected outcomes such as unauthenticated requests, missing records, and forbidden actions.

Rules:

- Protected mutations MUST be processed by SvelteKit server actions or appropriate server-only request handlers.
- The root SvelteKit server layout SHOULD load the authenticated user and their profile, making safe profile information available to child routes. Feature-specific data SHOULD be loaded independently.

### 2.4 Domain

**Location:** `src/lib/domain/`

The Domain layer contains reusable business rules and application concepts that should remain independent of the UI and database.

Responsibilities:

- Implement pure business logic.
- Perform reusable filtering, calculations, and transformations.
- Define reusable predicates for role and permission checks.
- Represent application concepts that are independent of Supabase.

Examples:

- `festival-date.ts`: Fixed-date and approximate seasonal date labelling.
- `permissions.ts`: Role and community-scope predicates.

Rules:

- Domain functions SHOULD be pure whenever possible.
- Domain modules MUST NOT directly access Supabase, SvelteKit request objects, or browser APIs.
- Business rules SHOULD have one authoritative application-level implementation. Authorization rules MUST also be enforced by Supabase RLS, with equivalent outcomes across application-level checks and database policies.
- Domain functions SHOULD be independently testable using Vitest.

Types used exclusively within one feature SHOULD remain inside that feature's directory.

The Domain layer MAY import shared types, but MUST NOT import types from feature-specific modules. This prevents circular dependencies between the Domain and Feature layers.

### 2.5 Data layer (Repositories)

**Location:** `src/lib/server/repositories/`

Repositories are responsible for communicating with Supabase and translating database operations into application-level results.

Responsibilities:

- Perform database queries and mutations.
- Select the required database columns.
- Map database records to application types when necessary.
- Keep repeated query logic in one place.

Rules:

- Repositories MUST NOT contain UI logic.
- Repositories MUST NOT implement unrelated presentation or filtering behaviour.
- Repositories MUST use the configured Supabase server client rather than creating independent clients with inconsistent session handling.
- Repositories SHOULD receive the request-scoped Supabase client from their caller instead of maintaining a global client.
- Repositories MUST check the error returned by Supabase operations.
- Repository modules MUST remain server-only.

**Error handling**

Repositories MUST handle errors returned by Supabase operations and convert them into meaningful application errors.

The project SHOULD use typed errors (for example, a `RepositoryError`) for expected repository failures. Repositories SHOULD throw these errors rather than silently ignoring failures or returning ambiguous values.

Server actions MUST catch expected application errors and translate them into appropriate SvelteKit action responses. Unexpected errors SHOULD be allowed to reach the central error-handling mechanism.

This keeps database-specific error handling inside the repository layer while allowing server actions to handle application-level responses.

### 2.6 Database

**Location:** `supabase/migrations/` and `supabase/seed.sql`

Responsibilities:

- Store application records.
- Maintain relationships and constraints between tables.
- Enforce access permissions through RLS policies.
- Prevent duplicate records where required.
- Provide persistent user progress across sessions.

Rules:

- Database access MUST be protected by appropriate RLS policies, as described in Section 6.2.

---

## 3. Project file structure

The project SHOULD follow the structure below.

```
src/
├── routes/
│   ├── +layout.svelte
│   ├── +layout.server.ts
│   ├── +page.svelte
│   │
│   ├── communities/
│   │   ├── +page.svelte
│   │   ├── +page.server.ts
│   │   └── [slug]/
│   │       ├── +page.svelte
│   │       └── +page.server.ts
│   │
│   ├── calendar/
│   │   ├── +page.svelte
│   │   └── +page.server.ts
│   │
│   ├── passport/
│   │   ├── +page.svelte
│   │   └── +page.server.ts
│   │
│   ├── marketplace/
│   │   ├── +page.svelte
│   │   ├── +page.server.ts
│   │   └── [id]/
│   │       ├── +page.svelte
│   │       └── +page.server.ts
│   │
│   ├── activities/
│   │   ├── +page.svelte
│   │   ├── +page.server.ts
│   │   └── [id]/
│   │       ├── +page.svelte
│   │       └── +page.server.ts
│   │
│   ├── auth/
│   │   ├── +page.svelte
│   │   ├── +page.server.ts
│   │   └── callback/
│   │       └── +server.ts
│   │
│   └── steward/
│       ├── +layout.svelte
│       ├── +layout.server.ts
│       └── ... (steward management pages)
│
├── lib/
│   ├── features/
│   │   ├── community-directory/
│   │   │   ├── community-directory.viewmodel.svelte.ts
│   │   │   ├── community-directory.types.ts
│   │   │   └── components/
│   │   │       └── CommunityCard.svelte
│   │   │
│   │   ├── festival-calendar/
│   │   │   ├── festival-calendar.viewmodel.svelte.ts
│   │   │   ├── festival-calendar.types.ts
│   │   │   └── components/
│   │   │
│   │   ├── learning-passport/
│   │   │   ├── learning-passport.viewmodel.svelte.ts
│   │   │   ├── learning-passport.types.ts
│   │   │   └── components/
│   │   │
│   │   ├── marketplace/
│   │   │   ├── marketplace.viewmodel.svelte.ts
│   │   │   ├── marketplace.types.ts
│   │   │   └── components/
│   │   │
│   │   ├── donation-drives/
│   │   │   ├── donation-drives.viewmodel.svelte.ts
│   │   │   ├── donation-drives.types.ts
│   │   │   └── components/
│   │   │
│   │   └── identity-and-roles/
│   │       ├── identity-and-roles.viewmodel.svelte.ts
│   │       ├── identity-and-roles.types.ts
│   │       └── components/
│   │
│   ├── domain/
│   │   ├── community-filter.ts
│   │   ├── festival-date.ts
│   │   ├── mission-rules.ts
│   │   └── permissions.ts
│   │
│   ├── server/
│   │   ├── repositories/
│   │   │   ├── community.repository.ts
│   │   │   ├── festival.repository.ts
│   │   │   ├── product.repository.ts
│   │   │   ├── activity.repository.ts
│   │   │   └── ...
│   │   └── ...
│   │
│   ├── types/
│   │   ├── database.types.ts
│   │   └── ...
│   │
│   ├── components/
│   │   ├── layout/
│   │   ├── EmptyState.svelte
│   │   └── SignInGate.svelte
│   │
│   └── utils/
│       └── date-utils.ts
│
└── hooks.server.ts

supabase/
├── migrations/
└── seed.sql

tests/
├── domain/
├── features/
├── server/
│   └── repositories/
└── components/
```

The structure is a proposed starting point. Files MAY be added or removed when implementation requires them, provided the architectural responsibilities and naming conventions remain consistent.

Structure conventions:

- Feature-specific code belongs in `lib/features/`.
- Shared types and generated database types belong in `lib/types/`.
- Server-only utilities and repositories belong in `lib/server/`.
- Steward management routes belong under `/steward/` and share a common layout.
- Tests belong in the central `tests/` directory.

### 3.1 Route directories vs feature directories

Route directories and feature directories serve different purposes.

- `src/routes/` follows SvelteKit's routing conventions. Directory names determine the URL structure.
- `src/lib/features/` organises application code according to functional features.

For example:

- Route: `src/routes/communities/` → URL: `/communities`
- Feature: `src/lib/features/community-directory/`

A feature MAY be used by multiple routes, and a route MAY use components from multiple features.

### 3.2 Shared components vs feature components

- Components used only by one feature MUST be placed inside that feature's `components/` directory.
- Components reused across multiple features SHOULD be placed in `src/lib/components/`.
- A component MUST NOT be moved into the shared directory solely because it is theoretically reusable. There should be an actual reuse requirement.

### 3.3 File naming conventions

| File type | Naming convention | Example |
|---|---|---|
| Feature directory | `kebab-case` | `community-directory/` |
| ViewModel | `<feature>.viewmodel.svelte.ts` | `marketplace.viewmodel.svelte.ts` |
| Repository | `<entity>.repository.ts` | `community.repository.ts` |
| Domain module | `<concept>.ts` | `mission-rules.ts` |
| Feature types | `<feature>.types.ts` | `marketplace.types.ts` |
| Svelte component | `PascalCase.svelte` | `CommunityCard.svelte` |
| Test file | `<module-name>.test.ts` | `mission-rules.test.ts` |
| SvelteKit route | Framework-defined name | `+page.server.ts` |

General TypeScript naming conventions, variable naming, and class naming MUST follow `.agents/skills/coding-standards/SKILL.md`.

---

## 4. Object-oriented programming (OOP) principles

The project SHOULD apply object-oriented design principles where they improve code organisation, maintainability and extensibility.

However, the architecture is function-oriented by default. Developers MUST NOT introduce classes, inheritance or additional abstractions solely to demonstrate object-oriented programming.

Functions, interfaces and composition SHOULD be preferred when they provide a simpler solution. Classes MAY be introduced when encapsulated state, lifecycle management or polymorphism provides a clear benefit.

### 4.1 SOLID principles

The application SHOULD follow the five SOLID principles:

- **Single Responsibility Principle (SRP)**: Each class, module, or function SHOULD have one clear responsibility. For example, repositories handle database access, while ViewModels handle UI-related state and interactions.
- **Open/Closed Principle (OCP)**: Modules SHOULD be designed so that new functionality can be introduced without unnecessarily modifying existing, stable implementations. Use extensible designs only when the requirements justify them.
- **Liskov Substitution Principle (LSP):** Implementations MUST preserve the expected behaviour of the interfaces or contracts they implement. For example, a mock repository used in tests SHOULD behave consistently with the real repository's expected contract.
- **Interface Segregation Principle (ISP)**: Prefer small, focused interfaces over large interfaces that force implementations to depend on methods they do not need.
- **Dependency Inversion Principle (DIP)**: High-level modules SHOULD depend on abstractions rather than unnecessary concrete implementation details. Introduce interfaces or contracts when they provide meaningful flexibility or improve testability.

The team SHOULD prioritise SRP and clear module boundaries. The remaining principles SHOULD be applied when relevant rather than introducing unnecessary abstractions.

### 4.2 Encapsulation and abstraction

- Keep related data and operations together.
- Hide internal implementation details where possible.
- Expose only the functions, types, and interfaces required by other modules.

### 4.3 Inheritance and polymorphism

- Inheritance MUST NOT be introduced solely to demonstrate OOP.
- Prefer composition and reusable functions when they provide a simpler solution.
- Use interfaces and polymorphism when different implementations genuinely need to follow the same contract.

### 4.4 Connascence and coupling

Developers SHOULD minimise unnecessary coupling, particularly between independent features.

Examples:
- **Connascence of Meaning**: Frontend and backend both use 'steward' to represent the steward role. (Guideline: Use shared constants or types where practical.)
- **Connascence of Position**: A function depends on arguments being passed in a particular order. (Guideline: Prefer named object parameters when a function has several related arguments.)
- **Connascence of Algorithm**: TypeScript permission checks and Supabase RLS policies must enforce equivalent authorisation rules. (Guideline: Keep both implementations consistent and test them.)
- **Connascence of Execution**: A user must authenticate before performing a protected action. (Guideline: Make execution requirements explicit through authentication and protected-action checks.)

### 4.5 Code smells and refactoring

Developers SHOULD watch for code smells that indicate unnecessary complexity or poor separation of responsibilities.

Examples:

- **Duplicate code**: The same business logic is implemented in multiple places.
- **Long functions**: A function performs too many responsibilities or becomes difficult to understand.
- **Large modules**: A module contains unrelated responsibilities.
- **God objects**: An object or module controls too many unrelated parts of the application.
- **Feature envy**: A module frequently accesses the internal details of another feature.
- **Shotgun surgery**: A single logical change requires modifications across many unrelated modules.
- **Primitive obsession**: Complex concepts are represented using unrelated primitive values when a clearer type would help.
- **Magic numbers and strings**: Unexplained literal values are scattered throughout the code.
- **Speculative generality**: Abstractions or features are introduced for hypothetical future requirements without a current need.
- **Deep nesting**: Excessive conditional or loop nesting makes control flow difficult to follow.

Developers SHOULD refactor when these issues meaningfully affect readability, maintainability or correctness. Refactoring MUST preserve existing behaviour unless an intentional behaviour change is required.

Avoid introducing abstractions solely to eliminate small amounts of duplication. Refactoring SHOULD remain proportionate to the complexity and requirements of the MVP.

No rigid function-length or parameter-count limits are imposed. These measurements SHOULD be treated as indicators for review rather than automatic reasons to refactor.

---

## 5. Data flow and interaction examples

### 5.1 Public page loading

Example: Opening `/communities`.

1. The user navigates to `/communities`.
2. SvelteKit executes `+page.server.ts`.
3. The server load function calls the community repository.
4. The repository retrieves the required community records from Supabase.
5. The repository returns the data to the server load function.
6. SvelteKit passes the returned data to `+page.svelte`.
7. The ViewModel is initialised using the loaded data and manages search and filtering state where necessary.
8. The View renders the community listings using the data and UI state.

### 5.2 Protected user action

Example: Joining a donation drive.

**Flow:** User interaction → ViewModel → Protected-action gate → Server action → Repository → Supabase → Response → ViewModel → View

1. The user clicks the join button.
2. The ViewModel coordinates the join interaction and manages the relevant UI state.
3. The protected-action gate checks whether the user is authenticated.
4. If authentication is required, the user is directed through the appropriate sign-in flow.
5. The View submits the request through the appropriate SvelteKit form action or request mechanism.
6. The server action independently validates the authenticated user and request.
7. The repository performs the database operation.
8. Supabase RLS enforces the final database-level permission checks.
9. The server action returns the result.
10. The ViewModel updates the UI based on the response.

### 5.3 Steward editing content

Example: A steward editing a community festival.

**Flow:** View → ViewModel → Server action → Repository → Supabase

1. The steward opens the editing page.
2. The server load function verifies the user's identity and retrieves the relevant community data.
3. The ViewModel is initialised with the loaded data.
4. The steward edits the information through the View.
5. The View submits the changes through a server action, while the ViewModel manages the relevant UI state.
6. The server action verifies the steward's permissions and validates the input.
7. The repository performs the update.
8. Supabase RLS checks that the steward can update the relevant records.
9. The result is returned to the page.

---

## 6. Architectural rules and dependency boundaries

### 6.1 Dependency direction

Domain functions can be used by the appropriate layers without depending on the UI or database.

Rules:

- Views MUST NOT directly access repositories or Supabase.
- ViewModels MUST NOT import server-only modules or access Supabase.
- ViewModels communicate with server-side functionality through SvelteKit's form actions or request mechanisms.
- Repositories MUST remain within the server-only boundary.
- Domain modules MUST NOT depend on SvelteKit or Supabase.
- Repositories MUST NOT depend on ViewModels or UI components.
- Server-only modules MUST NOT be imported into browser-executed code.
- Features MUST NOT directly depend on another feature's internal implementation.
- The Domain layer MUST NOT import feature-specific modules. Shared types required by multiple layers MUST be placed in `lib/types/`.

If multiple features need the same functionality, move the genuinely shared functionality into an appropriate shared module rather than creating circular feature dependencies.

### 6.2 Authorization and security

- Server-side authentication and validation MUST be performed for protected actions.
- User IDs and community IDs supplied by the browser MUST NOT be trusted as proof of ownership.
- Authentication information MUST be derived from the server-side session, not trusted from browser-submitted user IDs.
- Public reads and protected writes MUST follow the permissions defined in `design.md` and the identity-and-roles specification.
- UI checks MAY hide unavailable controls but MUST NOT be treated as authorization.
- Server modules MUST NOT expose secrets or privileged credentials to client-side code.
- Server actions MUST NOT replace database-level RLS enforcement. RLS is the final database authorization boundary.
- RLS MUST be enabled and enforced for application tables exposed to the application.
- Public content MAY be read without authentication according to the approved specifications.
- Stewards MUST only be able to modify content belonging to their linked community.
- Visitors MUST only be able to modify their own personal progress records.
- The Supabase service-role key MUST NOT be used by runtime application code. Application requests MUST use the appropriate user-scoped Supabase client.

### 6.3 Shared utilities

- Shared utilities SHOULD be introduced only when multiple modules have a genuine common requirement.
- Feature-specific logic SHOULD remain inside its feature or domain module.
- Avoid placing unrelated functionality into a general-purpose utility file.
- Extract repeated business rules into the domain layer rather than duplicating them.

### 6.4 Supabase client handling

- Use the configured `@supabase/ssr` integration.
- Create request-scoped clients using the SvelteKit server context.
- Repositories SHOULD receive the appropriate Supabase client from their caller.
- Do not create a global authenticated client shared across unrelated requests.
- Do not expose server-only environment variables to browser code.

---

## 7. Testing architecture

**Testing framework:** Vitest

**Test location:** `tests/`

All tests MUST be placed in a central tests/ directory, organised to mirror the source structure where practical.

The Vitest configuration MUST explicitly include the central test directory in its test discovery patterns, so that tests outside src/ are executed.

Example:

```text
tests/
├── domain/
│   ├── community-filter.test.ts
│   ├── festival-date.test.ts
│   ├── mission-rules.test.ts
│   └── permissions.test.ts
│
├── features/
│   ├── community-directory/
│   ├── festival-calendar/
│   ├── learning-passport/
│   ├── marketplace/
│   └── donation-drives/
│
├── server/
│   └── repositories/
│
└── components/
    ├── CommunityCard.test.ts
    └── ...
```

### 7.1 Unit testing

Use unit tests for:

- Pure domain functions.
- Filtering and search logic.
- Festival date labelling.
- Mission completion rules.
- Permission predicates.
- Other isolated business rules.

These tests SHOULD NOT require a live Supabase connection.

### 7.2 Component testing

Use component tests for:

- Important UI states.
- Loading and empty states.
- Search and filter interactions.
- Form validation.
- Sign-in prompts.
- Successful and failed user actions.

### 7.3 Integration testing

Use integration tests for:

- Interactions between server actions and repositories.
- Feature workflows involving multiple modules.
- Data loading and mutation behaviour.
- Important authentication and authorization flows.

Supabase SHOULD be mocked in the normal automated test suite.

However, mocked Supabase tests MUST NOT be treated as proof that actual RLS policies work. Database policies MUST also be verified against a test or development Supabase project.

### 7.4 Mocking boundary

- When testing server-side code, mock Supabase at the repository boundary. When testing ViewModels or UI behaviour, mock the relevant server-action or request-response boundary.
- Unit tests MUST NOT depend on a live production database.
- Tests SHOULD verify observable behaviour rather than implementation details.
- Every acceptance scenario that can be tested automatically SHOULD have corresponding automated test coverage.

Detailed testing requirements are defined in `.agents/skills/coding-standards/SKILL.md`.

---

## 8. Adding a new feature

When implementing a new feature, follow this checklist:

- [ ] Confirm that the feature is described in an approved OpenSpec requirement and task.
- [ ] Create the feature directory under `src/lib/features/`.
- [ ] Define feature-specific types where necessary.
- [ ] Create a ViewModel if the page has substantial UI state or interaction logic.
- [ ] Create feature-specific Svelte components.
- [ ] Add the required route under `src/routes/`.
- [ ] Implement server-side loading and actions where database access or protected mutations are required.
- [ ] Add or update the relevant repository functions.
- [ ] Put reusable business rules in the domain layer.
- [ ] Add unit, component, and integration tests where applicable.
- [ ] Verify that dependency boundaries and naming conventions are followed.
- [ ] Update relevant OpenSpec artifacts if the implementation requires an architectural or requirement change.