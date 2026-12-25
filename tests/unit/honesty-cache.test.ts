import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ITEMS } from '../../src/data/items.ts';
import { ar, en } from '../../src/lib/dictionary.ts';

const read = (p: string): string => readFileSync(p, 'utf8');

// Popularity/social-proof claims must not appear on sample cards or hero copy
// while the data is unverified (live-audit FAIL class).
const BANNED_EN =
  /most[-\s]?ordered|best[-\s]?sell|favo[u]?rite|fans\b|loyal|trend|staff recommendation|team'?s pick|people|leading|regular order|classic/i;
const BANNED_AR = /الأكثر|مفضّل|مفضل|محبين|ترند|الفريق|يرشح|ترشيح|يطلبونه|تتصدر|متداول|انتشار|الأفضل/;

describe('sample honesty: neutral card and hero copy', () => {
  it('every card reason is neutral in Arabic and English', () => {
    for (const item of ITEMS) {
      expect(`${item.id}: ${BANNED_EN.test(item.reason.en)}`).toBe(`${item.id}: false`);
      expect(`${item.id}: ${BANNED_AR.test(item.reason.ar)}`).toBe(`${item.id}: false`);
      expect(item.reason.en.toLowerCase()).toContain('sample');
      expect(item.reason.ar).toContain('مثال');
    }
  });

  it('badges, top list, share and hero copy carry no popularity claim', () => {
    const enCopy = [en.badge_most_ordered, en.badge_staff_pick, en.badge_cult_favorite, en.badge_local_favorite, en.topTitle, en.shareText, en.heroSub, en.heroSample, en.submitTitle].join(' ');
    const arCopy = [ar.badge_most_ordered, ar.badge_staff_pick, ar.badge_cult_favorite, ar.badge_local_favorite, ar.topTitle, ar.shareText, ar.heroSub, ar.heroSample, ar.submitTitle].join(' ');
    expect(BANNED_EN.test(enCopy)).toBe(false);
    expect(BANNED_AR.test(arCopy)).toBe(false);
    expect(en.heroSample.toLowerCase()).toContain('sample');
    expect(ar.heroSample).toContain('مثال');
  });

  it('hero shows the sample label in the copy block and on the order card', () => {
    const html = read('index.html');
    expect(html).toContain('class="hero__sample" data-i18n="heroSample"');
    expect(html).toContain('class="order__sample" data-i18n="heroSample"');
  });

  it('manifest makes no best-selling claim', () => {
    expect(read('public/manifest.webmanifest')).not.toMatch(/best[-\s]?sell/i);
  });
});

describe('returning profiles get a fresh index', () => {
  it('declares the canonical URL', () => {
    const html = read('index.html');
    expect(html).toContain('<link rel="canonical" href="https://chartedlife221-hub.github.io/Shno-Atleb/">');
    expect(html).toContain('<meta property="og:url" content="https://chartedlife221-hub.github.io/Shno-Atleb/">');
  });

  it('registers a network-first service worker bypassing the HTTP cache', () => {
    const main = read('src/main.ts');
    expect(main).toContain("createScriptURL('./sw.js')");
    expect(main).toContain("updateViaCache: 'none'");
    const sw = read('public/sw.js');
    expect(sw).toContain("request.mode === 'navigate'");
    expect(sw).toContain("cache: 'no-store'");
    expect(sw).toContain('skipWaiting');
    expect(sw).toContain('clients.claim');
  });

  it('CSP allows the same-origin worker and headers keep index/sw uncached', () => {
    expect(read('scripts/build.ts')).toContain(`"worker-src 'self'"`);
    const headers = read('public/_headers');
    expect(headers).toContain("worker-src 'self'");
    expect(headers).toContain('/index.html\n  Cache-Control: no-cache');
    expect(headers).toContain('/sw.js\n  Cache-Control: no-cache');
    expect(headers).toContain('immutable');
  });
});
