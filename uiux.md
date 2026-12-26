# Key Vault UI/UX rules

These rules apply to every screen, component and future UI change in this repository. Read this file before changing UI. The implementation plan and verification record live in [docs/ui-refactor.md](docs/ui-refactor.md).

## Reference and scope

Adapted from the FC RWW site's [admin standard](../fcrww-site/docs/ux/admin-ui-standard.md), [list standard](../fcrww-site/docs/ux/admin-lists.md), [button audit](../fcrww-site/docs/ux/admin-button-audit.md), [panel audit](../fcrww-site/docs/ux/admin-panel-audit.md) and [verification](../fcrww-site/docs/ux/admin-ux-verification.md). Reuse their interaction rules and Heroicons outline vocabulary; use the vault's neutral white/light and black/dark themes and preserve security boundaries. Website publishing, media and editorial workflows are not vault features.

## Navigation and page structure

- Use a compact persistent desktop sidebar; a labeled, expandable Menu on mobile. Keep visible destination labels and an active state that does not rely on color alone.
- Every section, record and create/edit task has a reloadable URL. Use real links for destinations, buttons for actions. Preserve modified-click/open-in-new-tab behavior.
- Keep context in the URL: owner type, owner ID and consuming application. URLs never contain tokens, values, drafts or credentials. UI route parameters never establish authorization.
- Back/Forward restores the view and context. Local tabs use hashes and browser history. Unknown routes/tabs have a safe fallback or a clear not-found state.
- One H1 describes the current task/record. Named breadcrumb navigation links to real parents. Browser titles include the tab and record.
- Lists lead to dedicated record pages. Creation and editing do not expand the collection into a long vertical form.

## Layout and progressive disclosure

- Desktop first, usable at 320 px. Use the available width, aligned horizontal toolbars, two/three-column form grids and compact metadata rows. Stack related fields on narrow screens.
- Use horizontal tabs for related record features: resources, mappings, integrations, approval, grants and runtime instances. Do not put unrelated tasks in a growing stack of accordions.
- Keep short single-task forms simple. Use tabs only when they separate meaningful tasks. Keep comparison data together in a real table.
- Tabs have tablist/tab/tabpanel semantics, selected state, a single tab stop, Arrow Left/Right and Home/End navigation. Preserve drafts across tab switches. Hidden controls cannot block another form's validation.
- Tables and tab rails scroll inside named containers. Do not widen the document or truncate the only record identity.

## Themes and color

- Support explicit Light (white-oriented), Dark (black-oriented), and System appearance. Use neutral grays for canvas, panels, borders, text and primary actions; avoid decorative gradients, saturated accents and fancy colors.
- Selection uses weight, border/underline and text as well as contrast. Status always has text. Reserve restrained danger styling for destructive actions and errors.
- Keep readable contrast, native control color-scheme, visible keyboard focus and consistent disabled states in both themes. Store only the non-sensitive appearance preference.

## Buttons and icons

- Use visible, specific verb labels: Edit application, Save links, Create resource, Reveal value, Revoke grant. Links navigate; buttons mutate or change local controls.
- One primary action per form/task. Secondary actions use a border/neutral surface. Dangerous actions use danger styling and explicit wording, consequence text and confirmation.
- Use the existing Heroicons outline set (20 px), marked aria-hidden when decorative. Familiar repeated edit/open/copy/refresh controls may be icon-only only with a contextual accessible name and tooltip. Navigation and destructive actions retain text on mobile.
- Buttons have type=button unless they submit their owning form. Disabled permission controls explain the missing permission. Only pending operations use a busy cursor; do not show a wait cursor for ordinary disabled controls.
- Touch targets are at least 44 px where practical; visible focus is required.

## Forms, saves and recovery

- Persistent visible labels, requirements before entry, useful examples and field-level help. Place errors beside the relevant task, preserve input on failure and announce errors with role=alert; success uses role=status.
- Each Save names its scope and sends only its owning fields with the accepted revision. Keep server validation, conflicts and permissions authoritative. Never retry a conflict using a new revision automatically.
- No implicit saves on selection, navigation or tab changes. Distinguish Save, reveal, enable, revoke, rotate, activate and delete.
- Unsaved indicators identify affected tabs. Warn on route/scope changes, browser history and reload/close; Cancel retains the draft. Successful saves clear only accepted drafts. Failed writes retain them.
- Loading, empty, no filter matches, permission denied and provider error are distinct states. Failed fetches must not be presented as an empty catalog.
- Automatic/Manual radio choices are appropriate only for real inheritance; show source and override scope, retain pending overrides, apply only after Save.

## Vault-specific safeguards and additional tips

- Values are masked by default and revealed only by an explicit action. Keep revealed values out of URLs, storage, analytics, logs and clipboard unless explicitly requested. Clear reveals when leaving a record or changing scope/version.
- Display development/environment, owning scope, consuming application, current version and enabled/workload-only status near the task. Metadata visibility is not permission to reveal or mutate.
- Separate routine metadata/mapping edits from access, grant revocation, key activation and deletion. Confirm the named target and explain the consequence. Preserve workload-only restrictions and tenant approval checks.
- A root status is liveness, not proof of backend/provider readiness. Do not imply that a green badge verifies authorization or adoption.
- Keep import/export metadata-only. Explain that saving configuration and consumer adoption are different events.
- Never persist drafts or secrets in local/session storage. Keep them in component memory only. Do not fetch secret values for list previews or automated visual checks.

## Verification

Check all changed pages/tabs, direct-load URLs, Back/Forward, modified clicks, retained drafts, rejected saves, scope changes, loading/error/empty states, keyboard focus, named controls, and desktop/narrow containment. Run typecheck and the relevant interaction/security regression suite. Use existing services only. Record actual evidence and any blocked authenticated/device checks; unit tests do not establish deployed authorization or WCAG certification.

## Route and architecture reference

- The startup page is `/console/architecture`. Both `/` and `/console` redirect there. Brand/home links and the Key Vault breadcrumb return to Architecture, never Runtime configuration.

- Sections: `/console/architecture`, `/console/runtime`, `/console/applications`, `/console/keys`, `/console/secrets`.
- Records: `/console/applications/{application}`, `/console/runtime/{tenant}`, `/console/keys/{resource}`, `/console/secrets/{resource}`.
- Tasks: `/console/applications/new`, `/console/secrets/new`, `/console/secrets/new/integration`; legacy exact-version editors also preserve their version parameter.
- Hashes identify local tabs, such as `#links`, `#grants`, `#rotation`, `#components` and `#bootstrap`. Context query parameters are routing metadata only.
- Architecture is a neutral, keyboard-accessible graph with an equivalent component/settings table. Keep it aligned with API `docs/ARCHITECTURE.md`; identify its source verification date. Link to real application/tenant settings, and describe operator-owned root settings honestly instead of inventing an editable Vault API application. The graph is documentation, not live health monitoring.

## Browser-audit refinements

- Home and same-page links must update both the URL and selected tab; changing only a hash must retain the current draft. Late streamed metadata must not replace a readable record/task title with an ID or `new`.
- Operational lists are scoped to the visible owner/application and paginated where needed. A destructive control must not offer an action against a different scope or without the required permission.
- Keep repeated row actions reachable inside a horizontally scrolling list. Use neutral theme-aware scrollbars and a separate heading/action row on narrow screens.
- Integration fields use readable labels and the available form width. Explain Save prerequisites without disabling unrelated fields. Preserve enum/boolean types and distinguish empty numeric fields from zero.
- Key creation pages must use the correct resource kind and valid format defaults; operator-owned application key provisioning is guidance rather than an unusable editor.
