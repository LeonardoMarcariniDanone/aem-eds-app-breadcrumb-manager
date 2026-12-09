# Breadcrumb Manager DA Tool

This repository contains a standalone DA sidebar app for generating breadcrumb block rows on saved pages. It reads pages with a `breadcrumb` block and replaces only the rows inside that block. The app does not edit pages until **Update Pages** is selected; use **Dry Run** first.

## Files and registration

- `.da/tools.json` registers the app with DA.
- `tools/breadcrumb-manager/` contains the browser app.
- `src/` contains API and breadcrumb logic.
- `.da/tools/breadcrumb-config.json` is optional and may declare explicit locale prefixes and home labels:

```json
{
  "locales": [
    { "prefix": "/en-ca", "homeLabel": "Home" },
    { "prefix": "/fr-ca", "homeLabel": "Accueil" }
  ]
}
```

Locale-root page metadata `breadcrumb-home-label` overrides the configured label. If no config is supplied, locale prefixes are detected from the first path segment.

## DA integration and behavior

The app expects DA to send an authentication token to the iframe with `postMessage`. It accepts a token only from its parent window on a `da.live` origin, keeps it in memory, and sends it as a Bearer token to the DA APIs. The organization, repository, and current path may be supplied as URL parameters (`org`, `repo`, `path`) or in the DA auth message; the sidebar fields can be completed when that context is not provided. No credential prompt or token persistence is used.

For all-pages and folder runs, the app recursively lists the repository, groups target pages by locale, then reads the target pages and existing ancestors needed to resolve labels. A per-page read or update failure is shown in Results and does not stop other pages. Listing failures stop the run because the target set would be incomplete.

The app uses:

- `GET https://admin.da.live/list/{org}/{repo}/{path}` to enumerate pages.
- `GET https://content.da.live/{org}/{repo}/{path}` to read saved HTML.
- `POST https://content.da.live/{org}/{repo}/{path}` with `text/html` to update saved HTML.

## Local checks

Run the logic tests with `npm test`. For local UI work, serve the repository root over HTTP; opening the HTML directly via `file://` will not load its ES modules.

## Deployment

The source code is maintained in the GitHub repository `LeonardoMarcariniDanone/aem-eds-app-breadcrumb-manager`. The DA workspace supplied for this setup is `leonardomarcarinidanone/aem-eds-test`. Pushing the source to GitHub does not by itself publish the files into that DA workspace.

To host the app in the DA workspace, publish `.da/tools.json` and `tools/breadcrumb-manager/` there so the registered relative URL `/tools/breadcrumb-manager/index.html` resolves. Confirm the tool URL is publicly accessible and enable/register the tool in the target DA environment if required. Validate the iframe authentication message shape and context parameters there before authorizing page updates. Publishing to DA requires an authenticated DA session; the browser used during setup redirected to Adobe sign-in, so the DA-hosting step remains outstanding.
