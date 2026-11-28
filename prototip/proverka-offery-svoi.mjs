// Свои проверки прототипа offery-20-blokov.html + снимки для владельца.
// Запуск: node proverka-offery-svoi.mjs <файл.html> <папка снимков>
// Проверяет: 21 блок и 21 H1; все 20 офферов и дескрипторов дословно из таблицы разбора
// (~/Sites/razbory/offery-glavnoy-20-formul-7c3a9d12/stranitsa.md, сверка строка-в-строку);
// служебные плашки с data-sluzhebnyy; запретные строки; кнопки-заглушки; якоря оглавления;
// нет горизонтальной прокрутки по блокам на 390 и 1440; консоль чистая; внешних запросов нет.
// Playwright – из ~/Sites/balance-fit/node_modules (как договорились).
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { homedir } from 'node:os';

const file = resolve(process.argv[2]);
const snimki = resolve(process.argv[3]);
mkdirSync(snimki, { recursive: true });
const mdPath = '/Users/artemgalimov/Sites/razbory/offery-glavnoy-20-formul-7c3a9d12/stranitsa.md';
const md = readFileSync(mdPath, 'utf8');
const rows = [...md.matchAll(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/gm)]
  .map(m => ({ n: +m[1], formula: m[2], offer: m[3], descr: m[4] }));
if (rows.length !== 20) { console.log(`FAIL  в таблице разбора нашлось ${rows.length} строк вместо 20`); process.exit(1); }
const norm = s => String(s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

const pwDir = join(homedir(), 'Sites', 'balance-fit', 'node_modules', 'playwright');
const pw = createRequire(join(pwDir, 'package.json'))(pwDir);
const browser = await pw.chromium.launch();

const errors = [], info = [];
const html = readFileSync(file, 'utf8');
// Запретные строки меряем по видимому тексту: стили и скрипты из проверки выкинуть (там проценты – это CSS).
const textOnly = html.replace(/<(style|script)\b[\s\S]*?<\/\1>/g, ' ');

// Запретные строки (кроме «нейросет» – её считаем отдельно, с допуском в дословном оффере №3).
for (const [re, name] of [
  [/229/, 'счётчик процессов «229»'],
  [/станц/i, 'счётчик «станций»'],
  [/гаранти/i, 'обещание-гарантия'],
  [/в\s+топ\b/i, 'обещание «в топ»'],
  [/продвин/i, 'обещание «продвинем»'],
  [/%/, 'проценты'],
  [/—/, 'длинное тире «—»'],
  [/за\s+\d+\s*(?:дн|дня|дней|день)/i, 'срок «за N дней»'],
]) if (re.test(textOnly)) errors.push(`запретная строка в файле: ${name}`);

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleBad = [], requests = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') consoleBad.push(`${m.type()}: ${m.text()}`); });
page.on('pageerror', e => consoleBad.push('pageerror: ' + e.message));
page.on('request', r => requests.push(r.url()));
await page.goto('file://' + file);

const d = await page.evaluate(() => {
  const norm = s => String(s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  const blocks = [...document.querySelectorAll('main section.w-block')];
  return {
    n: blocks.length,
    h1: blocks.map(b => norm(b.querySelector('h1')?.textContent || '')),
    text: blocks.map(b => norm(b.innerText)),
    wide: blocks.filter(b => { const r = b.getBoundingClientRect(); return r.left < -0.5 || r.right > innerWidth + 0.5; }).map(b => '№' + b.dataset.n),
    tags: [...document.querySelectorAll('[data-sluzhebnyy]')].length,
    neyro: blocks.map(b => (b.innerText.match(/нейросет/gi) || []).length),
    mainBtns: blocks.map(b => [...b.querySelectorAll('a.w-btn:not(.ghost)')].map(a => ({ t: norm(a.textContent), h: a.getAttribute('href') }))),
    ghostBtns: blocks.map(b => [...b.querySelectorAll('a.w-btn.ghost')].map(a => norm(a.textContent))),
    big20: !!blocks[20]?.querySelector('.w-btn.big'),
    toc: [...document.querySelectorAll('.oglavlenie a[href^="#ofr-"]')].map(a => a.getAttribute('href')),
    tocIds: blocks.map(b => '#' + b.id),
  };
});

if (d.n !== 21) errors.push(`блоков ${d.n} вместо 21`);
if (d.h1.filter(Boolean).length !== 21) errors.push('не в каждом блоке есть H1');

// Дословность: в каждом блоке N оффер и дескриптор из таблицы; в H1 – оффер (у №20 распределение перевёрнуто: H1 = дескриптор).
for (const r of rows) {
  const b = d.text[r.n], h1 = d.h1[r.n];
  if (!b) { errors.push(`блок №${r.n}: не найден`); continue; }
  if (!b.includes(norm(r.offer))) errors.push(`блок №${r.n}: оффера нет дословно`);
  if (!b.includes(norm(r.descr))) errors.push(`блок №${r.n}: дескриптора нет дословно`);
  if (r.n === 20) {
    if (!h1.includes(norm(r.descr))) errors.push('блок №20: в H1 ждали дескриптор (перевёрнутое распределение)');
  } else if (!h1.includes(norm(r.offer))) errors.push(`блок №${r.n}: в H1 оффер не дословно`);
}
if (!d.h1[0].includes(norm('Сделайте сайт, который продвигает себя сам'))) errors.push('блок №0: прежний H1 владельца не дословно');

// «нейросет» – только один раз, только в дословном оффере №3 (H1 блока №3).
const neyroTotal = d.neyro.reduce((a, b) => a + b, 0);
if (neyroTotal !== 1 || d.neyro[3] !== 1) errors.push(`«нейросет» встречается ${neyroTotal} раз – допускается один раз, в дословном оффере №3`);

// Служебные плашки и оглавление.
if (d.tags < 22) errors.push(`элементов с data-sluzhebnyy ${d.tags} – ждали 21 плашку + оглавление`);

// Кнопки-заглушки: в каждом блоке главная «Разобрать мой сайт» на #zayavka; в №0–№19 ещё «Хочу спросить»; в №20 – крупная.
d.mainBtns.forEach((btns, i) => {
  const m = btns.find(x => x.t === 'Разобрать мой сайт');
  if (!m) errors.push(`блок №${i}: нет главной кнопки «Разобрать мой сайт»`);
  else if (m.h !== '#zayavka') errors.push(`блок №${i}: главная кнопка ведёт на ${m.h} вместо #zayavka`);
});
d.ghostBtns.forEach((g, i) => { if (i < 20 && !g.includes('Хочу спросить')) errors.push(`блок №${i}: нет второстепенной кнопки «Хочу спросить»`); });
if (!d.big20) errors.push('блок №20: нет крупной кнопки (.w-btn.big)');
if (d.wide.length) errors.push(`1440px: блоки шире окна – ${d.wide.join(', ')}`);

// Якоря оглавления: клик скроллит к блоку.
if (JSON.stringify(d.toc) !== JSON.stringify(d.tocIds)) errors.push(`оглавление: ссылки ${d.toc.length} против блоков ${d.tocIds.length} или порядок не тот`);
for (const href of d.toc) {
  await page.click(`.oglavlenie a[href="${href}"]`);
  await page.waitForTimeout(120);
  const st = await page.evaluate(h => {
    const el = document.querySelector(h), de = document.documentElement;
    return { top: el.getBoundingClientRect().top, atBottom: Math.ceil(window.scrollY + innerHeight) >= de.scrollHeight - 2 };
  }, href);
  // Последний короткий блок у конца документа до верха доскроллиться не может – принимаем прокрутку до низа.
  if (Math.abs(st.top) > 80 && !st.atBottom) errors.push(`якорь ${href}: после клика блок на ${Math.round(st.top)} px от верха вместо ~0`);
}

// Консоль и внешние запросы.
if (consoleBad.length) errors.push('консоль не чистая: ' + consoleBad.join('; '));
const vnie = requests.filter(u => !u.startsWith('file://'));
if (vnie.length) errors.push('внешние запросы: ' + [...new Set(vnie)].slice(0, 5).join(', '));

// Снимки: общий вид 1440 (полная высота) и крупно блоки №0, №1, №18.
await page.setViewportSize({ width: 1440, height: 900 });
await page.evaluate(() => scrollTo(0, 0));
await page.screenshot({ path: join(snimki, 'obshchiy-1440.png'), fullPage: true });
for (const n of [0, 1, 18]) {
  const el = await page.$(`#ofr-${n}`);
  await el.screenshot({ path: join(snimki, `blok-${n}-1440.png`) });
}
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(200);
await page.evaluate(() => scrollTo(0, 0));
const wide390 = await page.evaluate(() => {
  const blocks = [...document.querySelectorAll('main section.w-block')];
  return blocks.filter(b => { const r = b.getBoundingClientRect(); return r.left < -0.5 || r.right > innerWidth + 0.5; }).map(b => '№' + b.dataset.n);
});
if (wide390.length) errors.push(`390px: блоки шире окна – ${wide390.join(', ')}`);
await page.screenshot({ path: join(snimki, 'obshchiy-390.png'), fullPage: true });

await browser.close();
info.push(`таблица разбора: ${rows.length} строк, файл: ${file}`);
info.push(`снимки: ${snimki}`);
for (const s of info) console.log('ИНФО  ' + s);
for (const s of errors) console.log('FAIL  ' + s);
console.log(errors.length ? `Итог: ${errors.length} FAIL` : 'Итог: PASS');
process.exit(errors.length ? 1 : 0);
