# Breadcrumb Management Tool — Developer Spec (DA Sidebar Tool)

## Overview

A custom DA sidebar tool that scans all pages in the repository, resolves the correct breadcrumb trail for each page that has opted in, and writes the breadcrumb block content back to the page via the DA Content API. The tool appears as a panel inside the DA authoring sidebar.

---

## Authoring Contract

### Opting in
An author opts a page into managed breadcrumbs by placing a `breadcrumb` block on the page. The tool will only process pages that contain this block.

### Block variants
The author may add a modifier class to control behavior:

| Block markup | Behavior |
|---|---|
| `breadcrumb` | Trail ends with the current page as a non-linked label |
| `breadcrumb no-current` | Trail ends at the parent — current page is omitted |

### Breadcrumb title source (priority order)
The tool resolves the display label for each path segment in this order:

1. `breadcrumb-title` metadata key on the page (analogous to AEM's Breadcrumb Title page property) — **preferred**
2. `nav-title` metadata key on the page
3. The page's `<h1>` text content
4. The raw path segment slug (humanized, e.g. `all-products` → `All Products`) — **last resort fallback**

### Skipping a segment
If a path segment has no corresponding page in the DA repository, it is silently skipped — no link and no label is emitted for that segment. This handles cases like `/en-ca/all-products/fibre/source-of-fibre/product/slug/` where `/en-ca/all-products/fibre/` does not exist as a page.

---

## Breadcrumb Block Content Format

The tool writes each breadcrumb step as a row in the block:

- **Linked ancestor steps**: a row with an `<a>` link to the page path
- **Current page** (when `no-current` is NOT set): a row with plain text (no link)

### Example output for `/en-ca/all-products/source-of-fibre/product/strawberry-grains/`

Assuming `/en-ca/all-products/fibre/` does not exist (skipped):

| Row | Content |
|---|---|
| Row 1 | `<a href="/en-ca">Home</a>` |
| Row 2 | `<a href="/en-ca/all-products">All Products</a>` |
| Row 3 | `<a href="/en-ca/all-products/source-of-fibre">Source of Fibre</a>` |
| Row 4 | `<a href="/en-ca/all-products/source-of-fibre/product">Product</a>` |
| Row 5 | `Strawberry Grains` (plain text, current page, no link) |

---

## Tool Architecture

### Registration
Register the tool in `.da/tools.json`:

```json
{
  "tools": [
    {
      "id": "breadcrumb-manager",
      "title": "Breadcrumb Manager",
      "url": "/tools/breadcrumb-manager/index.html"
    }
  ]
}
```

The tool is hosted at `/tools/breadcrumb-manager/index.html` within the same repo (or any publicly accessible URL).

### Authentication
DA injects the user's auth token into the tool iframe via `postMessage`. The tool must listen for this token and pass it as a `Bearer` header on all DA API calls. It must never prompt for credentials.

---

## Locale / Multilingual Support

### Locale prefix detection
The tool must detect and preserve locale prefixes (e.g. `/en-ca`, `/fr-ca`, `/en-us`) at the start of a path. A locale prefix is defined as the **first path segment that matches a known locale pattern**.

Locale detection strategy (in priority order):
1. **Explicit locale list** in tool config (see below) — most reliable
2. **Pattern match** — segment matches `[a-z]{2}(-[a-z]{2,4})?` (e.g. `en`, `en-ca`, `fr-ca`, `pt-br`)

### Locale root as "Home"
The locale root (e.g. `/en-ca/index` or `/en-ca/`) is always treated as the **Home** step in the trail, regardless of its `breadcrumb-title`. Its label defaults to `Home` unless a `breadcrumb-home-label` metadata key is set on that page (e.g. `Accueil` for French).

| Metadata key | Purpose | Example |
|---|---|---|
| `breadcrumb-home-label` | Override "Home" label for locale root | `Accueil` |

### Locale prefix is never a breadcrumb step
The bare locale segment (e.g. `/en-ca`) is **not** emitted as its own breadcrumb step. Only the locale root index page (e.g. `/en-ca/index`) is used as the Home step. If no locale root index page exists in the repo, Home is omitted.

### Cross-locale isolation
The tool **never mixes pages across locales**. When running in "All pages" scope, it groups pages by locale prefix and resolves each group's trails independently. A page under `/en-ca/` will never reference a page under `/fr-ca/` in its trail.

### Locale config in tool settings
The tool should support an optional locale config (editable in the tool UI or stored in `.da/tools/breadcrumb-config.json`) to explicitly declare known locales and their home labels:

```json
{
  "locales": [
    { "prefix": "/en-ca", "homeLabel": "Home" },
    { "prefix": "/fr-ca", "homeLabel": "Accueil" },
    { "prefix": "/en-us", "homeLabel": "Home" },
    { "prefix": "/pt-br", "homeLabel": "Início" }
  ]
}
```

If a page's path does not start with any declared prefix, it is treated as a **non-localized page** (locale prefix = none, Home = site root `/`).

### Scope selector behaviour with locales
When the scope is "All pages in repo", the results log groups output by locale for readability:

```
📁 /en-ca  (12 pages)
  ✓ /en-ca/all-products — updated
  ✓ /en-ca/all-products/source-of-fibre — updated
📁 /fr-ca  (12 pages)
  ✓ /fr-ca/all-products — updated
```

### Processing logic update (locale-aware pseudocode)

```
function run(scope, dryRun):
  pages = listPages(scope)
  pageIndex = buildPageIndex(pages)         // path → { breadcrumbTitle, navTitle, h1, homeLabel }
  localeGroups = groupByLocale(pages)       // { '/en-ca': [...], '/fr-ca': [...], '': [...] }

  for each localePrefix, localePages in localeGroups:
    homeLabel = resolveHomeLabel(localePrefix)
    homePagePath = localePrefix + '/index'

    for each page in localePages:
      block = findBreadcrumbBlock(page)
      if not block: continue

      variant = block.classList.contains('no-current') ? 'no-current' : 'default'
      segments = stripLocalePrefix(page.path, localePrefix).split('/').filter(Boolean)
      trail = []

      // Add Home step if locale root index exists
      if pageIndex[homePagePath]:
        trail.push({ path: homePagePath, label: homeLabel, isCurrent: false })

      for i, segment in segments:
        segmentPath = localePrefix + '/' + segments.slice(0, i+1).join('/')
        if segmentPath === homePagePath: continue         // already added as Home
        if segmentPath === page.path and variant === 'no-current': continue
        if not pageIndex[segmentPath]: continue           // missing page — skip

        label = resolveLabel(pageIndex[segmentPath])
        isCurrent = (segmentPath === page.path)
        trail.push({ path: segmentPath, label, isCurrent })

      newBlockContent = renderBlockRows(trail)

      if dryRun:
        log(page.path, 'preview', newBlockContent)
      else:
        updatePage(page, newBlockContent)
        log(page.path, 'updated')
```

---

## Tool UI (Sidebar Panel)

```
┌─────────────────────────────────┐
│  🍞 Breadcrumb Manager          │
├─────────────────────────────────┤
│  Scope:                         │
│  ○ Current page only            │
│  ● All pages in repo            │
│  ○ Folder: [____________]       │
├─────────────────────────────────┤
│  [ Dry Run ]  [ Update Pages ]  │
├─────────────────────────────────┤
│  Results:                       │
│  📁 /en-ca (12 pages)           │
│  ✓ /en-ca/all-products — updated│
│  ✗ /en-ca/product/slug — error  │
│  📁 /fr-ca (12 pages)           │
│  ✓ /fr-ca/all-products — updated│
└─────────────────────────────────┘
```

- **Dry Run**: resolves and previews breadcrumb trails without writing anything — shows what would change
- **Update Pages**: applies all changes via the DA Content API
- **Scope selector**: run on the current page, all pages, or a specific folder path
- **Results log**: scrollable list grouped by locale, showing status per page

---

## DA APIs Used

| Operation | API |
|---|---|
| List all pages in repo | `GET https://admin.da.live/list/{org}/{repo}/{path}` |
| Read page content | `GET https://content.da.live/{org}/{repo}/{path}` |
| Update page content | `POST https://content.da.live/{org}/{repo}/{path}` |
| Read page metadata | Parse `metadata` block from page HTML |

---

## Metadata Keys (Page Properties)

Authors set these in the **Metadata block** of each page:

| Key | Purpose | Example value |
|---|---|---|
| `breadcrumb-title` | Display label for this page in breadcrumbs | `Source of Fibre` |
| `nav-title` | Fallback label for nav and breadcrumbs | `All Products` |
| `breadcrumb-home-label` | Override "Home" label on locale root index page | `Accueil` |

---

## Edge Cases to Handle

| Case | Behaviour |
|---|---|
| Path segment has no page in repo | Skip silently — no entry in trail |
| Locale root `/en-ca/` or `/en-ca/index` | Always first trail step, labelled "Home" (or `breadcrumb-home-label`) |
| Bare locale segment `/en-ca` | Never emitted as its own breadcrumb step |
| Non-localized page (no locale prefix) | Site root `/index` used as Home step |
| Pages from different locales | Never mixed — each locale group resolved independently |
| Unknown locale prefix (not in config) | Auto-detected by pattern match; home label defaults to "Home" |
| Page has `breadcrumb` block but no rows yet | Tool writes fresh rows |
| Page has `breadcrumb` block with existing rows | Tool overwrites with freshly resolved rows |
| Page metadata has no `breadcrumb-title`, `nav-title`, or `<h1>` | Humanize the slug |
| Network error on a single page | Log error, continue processing remaining pages |
| Author runs tool on a page mid-edit | Tool operates on saved source — unsaved changes in editor are not affected |