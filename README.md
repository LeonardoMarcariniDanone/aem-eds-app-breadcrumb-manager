# Breadcrumb Manager DA Tool

This repository contains a standalone DA sidebar app for generating breadcrumb block rows on saved pages. It reads pages with a `breadcrumb` block and replaces only the rows inside that block. The app does not edit pages until **Update Pages** is selected; use **Dry Run** first.

## Files and registration

- `.da/tools.json` registers the app with DA.
- `index.html` is the GitHub Pages entry point.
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

The source is maintained in `LeonardoMarcariniDanone/aem-eds-app-breadcrumb-manager` and can be hosted on GitHub Pages at `https://leonardomarcarinidanone.github.io/aem-eds-app-breadcrumb-manager/`. The root `index.html` loads the app, `.nojekyll` keeps repository files such as `.da/tools.json` and optional locale config available, and GitHub Pages does not add restrictive `X-Frame-Options` or `Content-Security-Policy` headers by default.

The `.da/tools.json` registration uses the absolute GitHub Pages URL so DA projects can register this reusable hosted app without copying the app source into each project. A DA workspace still needs its own registration/configuration to make the app visible in that workspace.
