import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTrail,
  detectLocale,
  groupPagesByLocale,
  humanizeSlug,
  isWithinPath,
  normalizePath,
  resolvePageLabel,
} from '../tools/breadcrumb-manager/lib/breadcrumbs.js';

test('normalizes URL-like page paths', () => {
  assert.equal(normalizePath('en-ca//all-products/index.html/'), '/en-ca/all-products/index');
  assert.equal(normalizePath(''), '/');
});

test('detects explicit locale prefixes before pattern matching', () => {
  const locales = [{ prefix: '/en-ca' }, { prefix: '/fr-ca' }];
  assert.equal(detectLocale('/en-ca/products/item', locales), '/en-ca');
  assert.equal(detectLocale('/pt-br/products', locales), '/pt-br');
  assert.equal(detectLocale('/products', locales), '');
  assert.equal(detectLocale('/en-ca2/products', locales), '');
});

test('groups pages by locale without cross-locale overlap', () => {
  const pages = [
    { path: '/en-ca/index' },
    { path: '/fr-ca/index' },
    { path: '/products' },
  ];
  const groups = groupPagesByLocale(pages);
  assert.deepEqual([...groups.keys()].sort(), ['', '/en-ca', '/fr-ca']);
  assert.equal(groups.get('/en-ca').length, 1);
});

test('resolves labels in priority order with a humanized slug fallback', () => {
  assert.equal(resolvePageLabel({ path: '/all-products', navTitle: 'Nav' }), 'Nav');
  assert.equal(resolvePageLabel({ path: '/all-products', breadcrumbTitle: 'Preferred', navTitle: 'Nav' }), 'Preferred');
  assert.equal(resolvePageLabel({ path: '/all-products' }), 'All Products');
  assert.equal(humanizeSlug('all_products'), 'All Products');
});

test('builds localized trails, skips absent ancestors, and handles no-current', () => {
  const home = { path: '/en-ca/index', homeLabel: '' };
  const parent = { path: '/en-ca/all-products', breadcrumbTitle: 'Catalog' };
  const current = { path: '/en-ca/all-products/source-of-fibre/product/strawberry-grains' };
  const index = new Map([
    [home.path, home],
    [parent.path, parent],
    [current.path, current],
  ]);
  assert.deepEqual(buildTrail(current, index, 'default', '/en-ca', { homeLabel: 'Home' }), [
    { path: '/en-ca/index', label: 'Home', isCurrent: false },
    { path: '/en-ca/all-products', label: 'Catalog', isCurrent: false },
    { path: current.path, label: 'Strawberry Grains', isCurrent: true },
  ]);
  assert.deepEqual(buildTrail(current, index, 'no-current', '/en-ca', {}), [
    { path: '/en-ca/index', label: 'Home', isCurrent: false },
    { path: '/en-ca/all-products', label: 'Catalog', isCurrent: false },
  ]);
});

test('matches folder scopes only at path boundaries', () => {
  assert.equal(isWithinPath('/en-ca/products/item', '/en-ca/products'), true);
  assert.equal(isWithinPath('/en-ca/products-old/item', '/en-ca/products'), false);
});
