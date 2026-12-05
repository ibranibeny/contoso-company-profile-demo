import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import ejs from 'ejs';
import { build, outDir } from '../build.mjs';

let pages = [];
const html = {};
let careers;

before(async () => {
  pages = await build({ quiet: true });
  for (const p of pages) html[p] = await readFile(path.join(outDir, p), 'utf8');
  careers = JSON.parse(await readFile(new URL('../src/data/careers.json', import.meta.url), 'utf8'));
});

test('builds the core company profile pages', () => {
  for (const p of ['index.html', 'solutions.html', 'about.html', 'news.html', 'careers.html', 'contact.html']) {
    assert.ok(pages.includes(p), `${p} should be built`);
  }
});

test('every page has a title and exactly one h1', () => {
  for (const p of pages) {
    assert.match(html[p], /<title>[^<]+<\/title>/, `${p} needs a <title>`);
    const h1 = html[p].match(/<h1[\s>]/g) || [];
    assert.equal(h1.length, 1, `${p} should have exactly one <h1>`);
  }
});

test('every image has an alt attribute', () => {
  for (const p of pages) {
    for (const img of html[p].match(/<img\b[^>]*>/g) || []) {
      assert.match(img, /\salt=/, `${p}: ${img} is missing alt text`);
    }
  }
});

test('internal links and assets resolve', async () => {
  for (const p of pages) {
    const refs = [...html[p].matchAll(/(?:href|src)="([^"#?]+)(?:[#?][^"]*)?"/g)].map((m) => m[1]);
    for (const ref of refs) {
      if (/^(https?:|mailto:|tel:|data:)/.test(ref)) continue;
      try {
        await access(path.join(outDir, ref));
      } catch {
        assert.fail(`${p} links to a missing file: ${ref}`);
      }
    }
  }
});

test('every page links to the careers page from the main navigation', () => {
  for (const p of pages) {
    const nav = html[p].match(/<nav id="site-nav"[\s\S]*?<\/nav>/);
    assert.ok(nav, `${p} should have the main navigation`);
    assert.match(nav[0], /<a href="careers\.html"[^>]*>Careers<\/a>/, `${p}: main navigation should link to careers.html`);
  }
  assert.match(html['careers.html'], /<a href="careers\.html" aria-current="page">Careers<\/a>/, 'careers.html should mark Careers as the current page');
});

test('careers page explains why to work at Contoso', () => {
  for (const point of careers.why.points) {
    assert.ok(html['careers.html'].includes(ejs.escapeXML(point.title)), `careers.html should show "${point.title}"`);
    assert.ok(html['careers.html'].includes(ejs.escapeXML(point.text)), `careers.html should explain "${point.title}"`);
  }
});

test('careers page lists every open role with its team, location and an email apply link', () => {
  const articles = html['careers.html'].match(/<article\b[\s\S]*?<\/article>/g) || [];
  const mailto = `mailto:${careers.apply.email}?subject=`;
  for (const role of careers.roles.items) {
    const card = articles.find((a) => a.includes(`<h3>${ejs.escapeXML(role.title)}</h3>`));
    assert.ok(card, `careers.html should list the ${role.title} role`);
    for (const value of [role.team, role.location]) {
      assert.ok(card.includes(ejs.escapeXML(value)), `${role.title} should show "${value}"`);
    }
    const href = card.match(/href="([^"]+)"/)?.[1] ?? '';
    assert.ok(href.startsWith(mailto), `${role.title} should link to ${careers.apply.email}`);
    assert.ok(decodeURIComponent(href.slice(mailto.length)).includes(role.title), `${role.title} apply email should name the role`);
  }
  assert.ok(html['careers.html'].includes(`href="${mailto}`) && html['careers.html'].includes(careers.apply.email), 'careers.html should show the careers email address');
});
