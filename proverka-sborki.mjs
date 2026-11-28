// Проверка сборки витрины: запускает astro preview, гоняет страницы в playwright
// на 390 и 1440, сверяет SEO-строки, форму, запретные строки и перелинковку.
// Запуск: node proverka-sborki.mjs   (playwright берём из соседнего проекта, как в balance-fit)
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const requirePW = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = requirePW('playwright')); }
catch { ({ chromium } = requirePW('/Users/artemgalimov/Sites/balance-fit/node_modules/playwright')); }

const BASE = 'http://localhost:4321';
const PAGES = ['/', '/zavod/', '/cases/', '/cases/own-site/', '/pricing/', '/about/', '/contacts/', '/blog/', '/guides/', '/privacy-policy/', '/oferta/', '/demo-kabinet/'];
// Строки, которых не должно быть в видимом тексте (правило «Клиентские страницы 27.11.2026» + приёмка v2/v3)
const ZAPRETS = ['229', '134', '3 клиента', 'окно 24', 'станций', 'JSON', '[запросить', 'Роль фото', 'w-ask', 'Прототип ·', 'vibroid'];
const TITLE = 'AI Завод – готовый SEO-завод: статьи, код и поддержка';
const DESC = 'Готовый SEO-завод: код системы, настройка под ваш сайт, поддержка и результаты открыто. Тексты проходят замер живости. Разбор до покупки – бесплатно.';

let fail = 0;
const ok = (name) => console.log(`  PASS ${name}`);
const bad = (name, det = '') => { fail++; console.log(`  FAIL ${name}${det ? ' – ' + det : ''}`); };

const server = spawn('npx', ['astro', 'preview'], { stdio: 'pipe' });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('preview не поднялся')), 30000);
  const wait = async () => {
    try { const r = await fetch(BASE + '/'); if (r.ok) { clearTimeout(t); resolve(); return; } } catch {}
    setTimeout(wait, 300);
  };
  wait();
});

try {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();

  for (const page of PAGES) {
    const url = BASE + page;
    const resp = await ctx.request.get(url);
    if (!resp.ok()) { bad(`открывается ${page}`, `статус ${resp.status()}`); continue; }
    const html = await resp.text();
    const size = Buffer.byteLength(html);
    size < 300 * 1024 ? ok(`вес ${page} ${(size / 1024).toFixed(0)} КБ`) : bad(`вес ${page}`, `${size} байт`);

    const p = await ctx.newPage();
    const reqs = [];
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) reqs.push(r.url()); });
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto(url, { waitUntil: 'load' });
    const w1440 = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    w1440.sw <= w1440.cw ? ok(`1440 без прокрутки ${page}`) : bad(`1440 прокрутка ${page}`, `${w1440.sw}>${w1440.cw}`);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(150);
    const w390 = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    w390.sw <= w390.cw ? ok(`390 без прокрутки ${page}`) : bad(`390 прокрутка ${page}`, `${w390.sw}>${w390.cw}`);

    // Запретные строки – в видимом тексте
    const visible = await p.evaluate(() => document.body.innerText);
    const found = ZAPRETS.filter((s) => visible.includes(s));
    found.length === 0 ? ok(`запретных строк нет ${page}`) : bad(`запретные строки ${page}`, found.join(', '));

    // Консоль без ошибок
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    await p.reload({ waitUntil: 'load' });
    errors.length === 0 ? ok(`консоль чистая ${page}`) : bad(`ошибки консоли ${page}`, errors.join('; '));
    await p.close();
    if (reqs.length) bad(`внешние запросы ${page}`, reqs.join(', ')); else ok(`внешних запросов нет ${page}`);
  }

  // Главная: SEO и форма
  const home = await ctx.newPage();
  await home.goto(BASE + '/', { waitUntil: 'load' });
  const seo = await home.evaluate(() => ({
    title: document.title,
    desc: document.querySelector('meta[name="description"]')?.content || '',
    canonical: document.querySelector('link[rel="canonical"]')?.href || '',
    h1: [...document.querySelectorAll('h1')].map((h) => { const c = h.cloneNode(true); c.querySelectorAll('br').forEach((br) => br.replaceWith(' ')); return c.textContent.trim(); }),
    ld: !!document.querySelector('script[type="application/ld+json"]'),
    faq: document.body.innerHTML.toLowerCase().includes('faqpage')
  }));
  seo.title === TITLE && seo.title.length <= 65 ? ok(`title точная строка (${seo.title.length} зн ≤65)`) : bad('title', seo.title);
  seo.desc === DESC && seo.desc.length <= 160 ? ok(`description точная строка (${seo.desc.length} зн ≤160)`) : bad('description', seo.desc.slice(0, 60));
  seo.canonical.startsWith('https://xn--80aegbamtybgbg2atc.xn--p1ai') ? ok(`canonical punycode ${seo.canonical}`) : bad('canonical', seo.canonical);
  seo.h1 = seo.h1.map((t) => t.replace(/\s+/g, ' ').trim());
  seo.h1.length === 1 && seo.h1[0] === 'SEO-завод, который уже работает' ? ok('h1 единственный, по SEO-заданию') : bad('h1', seo.h1.join(' | '));
  seo.ld ? ok('Organization JSON-LD есть') : bad('Organization JSON-LD');
  !seo.faq ? ok('FAQPage нет – по SEO-заданию') : bad('FAQPage найден, а блока нет');

  for (const anchor of ['puti', 'vnutri', 'dokaz', 'cena', 'istoriya', 'zayavka']) {
    (await home.locator(`#${anchor}`).count()) === 1 ? ok(`якорь #${anchor}`) : bad(`якорь #${anchor}`);
  }

  // Форма: галочка запирает кнопку, отправка – локальный тестовый успех, наружу не уходит
  await home.setViewportSize({ width: 390, height: 844 });
  const send = home.locator('form button[type="submit"]');
  (await send.getAttribute('disabled')) !== null ? ok('кнопка заперта до галочки') : bad('кнопка активна до галочки');
  await home.locator('input[data-agree]').check();
  (await send.getAttribute('disabled')) === null ? ok('галочка отпирает кнопку') : bad('галочка не отпёрла');
  const reqs2 = [];
  home.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) reqs2.push(r.url()); });
  await home.fill('input[name="name"]', 'Тест');
  await home.fill('input[name="site"]', 'test.ru');
  await home.fill('input[name="telegram"]', '@test');
  await send.click();
  await home.waitForTimeout(200);
  (await home.locator('.form__success.show').count()) === 1 ? ok('тестовый успех показан') : bad('успех не показан');
  reqs2.length === 0 ? ok('форма никуда не шлёт (тест)') : bad('форма шлёт наружу', reqs2.join(', '));
  await home.close();

  // 404 и robots
  const r404 = await ctx.request.get(BASE + '/net-takoy-stranitsy/');
  r404.status() === 404 ? ok('404 отдаёт код 404') : bad('404 код', String(r404.status()));
  const robots = await (await ctx.request.get(BASE + '/robots.txt')).text();
  robots.includes('Disallow: /') ? ok('robots: Disallow all (тест-режим)') : bad('robots');
  const demo = await (await ctx.request.get(BASE + '/demo-kabinet/')).text();
  demo.includes('noindex') ? ok('demo-kabinet noindex') : bad('demo-kabinet без noindex');

  await browser.close();
} catch (e) {
  bad('скрипт упал', String(e));
} finally {
  server.kill('SIGTERM');
}
console.log(fail === 0 ? '\nВСЕ ПРОВЕРКИ PASS' : `\n${fail} ПРОВЕРОК УПАЛИ`);
process.exit(fail === 0 ? 0 : 1);
