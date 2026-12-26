# Key Vault browser UI/UX audit

Date: 26 December 2026. Baseline: app `0.1.30`, commit `c12b647`. Rules: [uiux.md](../uiux.md). Existing user-managed APP/API services were used throughout.

## Executed browser coverage

The signed-in local console was inspected with the in-app Chromium browser using visible navigation, record links, tabs, screenshots and DOM layout/accessibility measurements. No Vault records, values, grants, approval settings, instances or keys were changed or revealed. Only appearance preferences and empty integration-type selections were changed; the selection draft was discarded. System appearance and the original browser viewport were restored, with Architecture left open.

The recorded matrix contained **506 successful view checks across 48 distinct page URLs**. This is a count of inspected page/tab/theme states, not 506 independent automated tests. Affected screens were rechecked after corrections.

| Layout / theme | Recorded views |
| --- | ---: |
| Desktop light | 108 |
| Desktop dark | 111 |
| Mobile light | 143 |
| Mobile dark | 144 |

The effective desktop width was 1440 CSS pixels. The narrow pass measured 320 CSS pixels; two initial mobile observations measured 500 CSS pixels. Requested viewport dimensions differed from effective CSS dimensions because of the browser's current scaling; measurements use the observed dimensions.

Coverage included Architecture's three tabs; all top-level collections; all five application records and their feature tabs; tenant resources, mappings, approval and instances; 30 discovered resource-detail URLs with value, sharing, rotation and access/deletion tabs as applicable; application/secret/key creation templates; and the Bexio, Dropbox, Pingen and Email integration forms. Workload-only and admin-managed resource variants were inspected without revealing values or performing mutations. Scope variants are distinct URLs; this is not a claim to exhaust every possible owner/query combination.

The recorded measurements found **zero document-width overflows, zero unnamed visible buttons, zero unlabeled visible form controls, and zero page alert errors**. Wide comparison tables and the architecture graph retain internal scrolling. Screenshots were inspected for representative page families in both appearances and at narrow width; DOM/interaction checks covered all recorded views.

## Findings fixed

| Finding | Resolution |
| --- | --- |
| Home and same-page architecture links changed the URL while leaving the previous tab selected. | Programmatic navigation now notifies tab listeners, preserves drafts for same-page tab destinations, and resets Home to System map. |
| Streamed server metadata could replace the active tab/record title with a raw ID or `new`. | Creation metadata names the task; visible workspace titles stay authoritative when late metadata arrives. A reload was rechecked against the displayed record name. |
| Runtime instances included other applications and produced an excessively long list. | Filter to the current application, search/paginate at ten rows, preserve retirement drafts, and disable retirement when rotation permission or the correct application scope is absent. |
| Integration fields were restricted to a narrow form and disabled until a name was entered. | Responsive three/two/one-column fields use the task width. Fields remain editable; Save explains the missing name. Labels are readable, enum/boolean values retain schema types, and empty optional numeric fields stay absent. |
| Application Keys offered a creation form that could only create a secret; tenant keys defaulted to plain text. | Application key provisioning is described as an operator task. Tenant key creation has the correct resource kind, hexadecimal format, length requirement and masked input. |
| Table actions were clipped at constrained widths. | Keep management action columns reachable during horizontal scrolling and compact repeated Architecture settings links to named, tooltip-equipped icons. |
| Long mobile headings competed with wrapped action buttons. | Stack heading and action rows at the mobile breakpoint and retain readable labels. Tab scrollbars follow the neutral theme. |
| Mobile navigation could remain open after a deferred discard/navigation. | Close the menu when the accepted route changes. Theme icons also have tooltips. |

## Other interaction checks

Home returns to `/console/architecture` and selects System map. Graph settings links select the requested destination/tab. Browser history and direct tab URLs were exercised; the existing isolated suite also covers canceled multi-entry Back, retained mapping drafts, and failed writes. Discard was exercised with an empty integration selection, without storing real credentials. Permission-controlled actions remained guarded and workload-only values stayed masked.

The sign-in route was opened: the existing authenticated session correctly redirected to Architecture. A signed-out Clerk form could not be retained without changing the user's session; a separate loopback-IP attempt could not connect because this dev service listens on localhost. Setup and the legacy-console mode require different server configuration and were not activated. These inactive states remain source/unit reviewed, not claimed as live browser acceptance. No service configuration, authentication bypass, sign-out, service start/restart, deployed role test or physical-device/screen-reader certification was performed.

## Verification

The focused regression suite covers same-page graph/home navigation, late metadata titles, instance scope/permission/pagination, tenant key defaults, operator-owned application key guidance, and typed integration forms. Final full-suite, typecheck and production-build results are recorded after completion below.

Final local verification: **144 tests passed, zero failed/skipped**; production build including TypeScript validation passed; `git diff --check` passed. Changes remain local for review; no commit, push or deployment was requested for this follow-up.
