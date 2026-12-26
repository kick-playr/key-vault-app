# Key Vault UI refactor

This page defines the implementation scope for the whole vault console. Governing rules: [uiux.md](../uiux.md). Existing user dependency and AGENTS.md edits are retained. No service management, credential changes or deployment is part of this refactor.

## Page and task inventory

| Page / area | Refactor |
| --- | --- |
| Architecture | Dedicated sidebar destination; neutral accessible system graph based on API docs/ARCHITECTURE.md; nodes link to application mappings, tenant resources/approval and operator-owned bootstrap guidance. Component/settings table and boundaries are separate tabs. |
| Appearance | Light, Dark and System switcher; neutral white/black/gray surfaces, red danger actions, remembered non-sensitive preference; available on sign-in/setup too. |
| Shared shell | Compact desktop sidebar, mobile Menu, horizontal scope controls, semantic breadcrumbs, task title, consistent buttons/icons and responsive containment. |
| Runtime / tenants | Searchable tenant table; Open tenant navigates to a dedicated page. Tabs separate resources, mappings, approval and instances; integration creation opens its own task page. |
| Applications | Searchable table; Edit application opens a dedicated record. New application has a separate URL. Record tabs separate metadata details, resources, mappings, access grants and instances; integration creation opens its own task page. |
| Keys | Resource table with explicit Edit action and status; dedicated record URL; metadata stays visible; tabs separate protected values, application links, rotation and access/deletion actions. |
| Secrets / integrations | Searchable resource table, dedicated resource and creation URLs; labeled horizontal form fields; values revealed explicitly. |
| Resource mappings | Compact comparison table, named scrolling region, clear linked/unlinked filters, empty state, explicit revisioned Save links and unsaved protection. |
| Integration creation | Dedicated task view, schema fields in a responsive grid, persistent labels, required selection and retained failed drafts. |
| Legacy application workspace | Horizontal feature tabs for details, links and runtime/access operations; preserve existing revision and conflict behavior. |
| Legacy runtime workspace | Horizontal Applications / Tenants / Review tabs, retained shared assignment draft, existing explicit configuration publication. |
| Legacy keys and secrets | Retain inventory/version/editor workflow; deep-link current workspace/record/edit mode, preserve guarded navigation and secure value handling. |
| Sign-in / setup | Preserve authentication boundary, skip link and clear setup task; use the same spacing/control language. |
| All navigation | Reloadable section/record/create URLs, hash tabs, safe owner/application context, browser title and Back/Forward. No credential/draft values in URLs. |

## Implementation checklist

- [x] Establish shared tabs, action, routing and draft-guard patterns.
- [x] Refactor static console collection and dedicated task pages.
- [x] Refactor resource and creation tasks into horizontal features.
- [x] Apply tab/layout/navigation rules to legacy workspaces.
- [x] Apply responsive shell, form, table, status and action styles globally.
- [x] Add neutral Light / Dark / System themes and a remembered appearance switcher.
- [x] Add deep links and Back/Forward for sections, records, tasks and tabs.
- [x] Add the Architecture sidebar section and graph with settings deep links.
- [x] Use Architecture as the startup page and destination of brand/home breadcrumbs.
- [x] Require uiux.md from AGENTS.md.
- [x] Verify regression suite, typecheck, routes and browser state where available.

## Verification record

Local implementation, 26 December 2026. Existing user-managed services were used; no service was started, stopped or restarted. No live Vault mutations, value reveals, grant issuance, key rotation or deployment was performed. Existing AGENTS.md and dependency edits remain intact.

- Production build and typecheck passed. The full regression suite passed: **138 tests, zero failures/skips**. `git diff --check` passed.
- New isolated interactions cover dedicated owner/resource destinations, scope preservation, direct tab URLs, keyboard tabs, route cancellation, Back/Forward, multi-entry Back cancellation, retained failed creation input, tab-scoped metadata saves preserving mapping drafts, theme preference, architecture settings links and server hydration. Existing proxy, authorization, secret masking, exact-version and conflict regressions remain enabled.
- Signed-in localhost browser: application collection → dedicated record → mappings hash; Back restored the previous tab. Light/dark appearance was inspected, then System restored.
- Architecture sidebar page, graph → Club API mappings deep link, Back to graph, Components & settings and direct reload were exercised. The first reload exposed a React/SVG title hydration mismatch; the SVG node title was removed while retaining named links, and a hydration regression was added. The final signed-in reload restored the requested tab without a hydration error. The startup/home follow-up has an isolated redirect/navigation regression; live GET/HEAD of `/` returns 307 to `/console/architecture`.
- Narrow viewport was requested at 375 px; the browser reported an effective CSS width of 416 px. Document width remained 416 px, while the graph scrolled inside its 362 px container (860 px content). Menu collapsed correctly. This is not a physical 320/375 px device or screen-reader certification. Temporary viewport override was reset.
- Live write/reveal/permission-change checks and deployed acceptance are intentionally not claimed. Unit transports are isolated fixtures. The architecture is the documented local topology, not a live dependency-health check.

## Deliberate workflow differences

The legacy runtime Review & save tab publishes the shared assignment draft; Applications/Tenants retain it and do not offer misleading independent publication. Read-only inheritance previews in standalone legacy components may retain a small disclosure, while the routed console links to the application settings page. Integration creation is a dedicated task page, not a nested record accordion. Public sign-in/setup screens keep their single task rather than a full administrative breadcrumb hierarchy.

Final status: all implementation checklist items complete. Source, browser and test evidence above describe the actual local verification scope.

## Full browser follow-up

See [the browser audit](uiux-browser-audit.md) for the 26 December 2026 page/theme/mobile matrix, remaining configuration-dependent coverage limits, fixes and regression results.
