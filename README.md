# Breadcrumb Manager – DA app (AEM micro-frontend)

An [AEM Edge Delivery micro-frontend](https://www.aem.live/docs/ew/developing/micro-frontends/4-build-your-audit-app)
for Document Authoring (DA). It rebuilds the rows of `breadcrumb` blocks on saved pages.
This repo is **code only**: AEM Code Sync serves `tools/breadcrumb-manager/breadcrumb-manager.html`
and DA opens it in an iframe, giving it an auth token through the DA SDK.

## Setup

1. Push this repo to GitHub (`LeonardoMarcariniDanone/breadcrumb-eds-app`, or your chosen name).
2. Install the [AEM Code Sync](https://github.com/apps/aem-code-sync) GitHub app on the repo.
3. Register the repo as a site at <https://tools.aem.live> (Config Service) so
   `https://main--<repo>--<org>.aem.live/tools/breadcrumb-manager/breadcrumb-manager.html` resolves.
   A code-only site is enough; no content mapping is needed.
4. In the **content** site's DA config sheet (`https://da.live/config#/<org>/<content-repo>`), **Apps** tab, add:

   | title | description | path |
   |---|---|---|
   | Breadcrumb Manager | Generate breadcrumbs for saved pages | `/app/<org>/<this-repo>/tools/breadcrumb-manager/breadcrumb-manager` |

   Append `?ref=<branch>` to test a branch (e.g. `?ref=da-app-code-bus`) before merging to `main`.
5. Open it from DA's Apps list.

## Using it

The DA SDK reports *this* repo as context, so set **Organization** and **Repository** in the
app to the **content site** you want to update (e.g. `aem-eds-test`). The values are remembered
in the browser's localStorage (never the token). Then **Dry Run** first, **Update Pages** after.
Scopes: a single page (path required), a folder, or all pages. **Browse** picks a page from the repo tree.
Your DA user needs write access to the target repo.

## Locales

Optional [tools/breadcrumb-manager/breadcrumb-config.json](tools/breadcrumb-manager/breadcrumb-config.json):

```json
{ "locales": [ { "prefix": "/en-ca", "homeLabel": "Home" }, { "prefix": "/fr-ca", "homeLabel": "Accueil" } ] }
```

Locale-root page metadata `breadcrumb-home-label` overrides the label. Without config, locale
prefixes are detected from the first path segment.

## APIs used

`admin.da.live/list`, and `content.da.live` GET/POST for reading and saving HTML.

## Development

`npm test` runs the logic tests. Local UI: `npx -y @adobe/aem-cli up --no-open`, then open
`https://da.live/app/LeonardoMarcariniDanone/aem-eds-test/tools/breadcrumb-manager/breadcrumb-manager?ref=local`.
(Add `?ref=local` to the Apps path.)
