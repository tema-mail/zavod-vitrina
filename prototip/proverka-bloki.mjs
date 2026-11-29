// Сборка:   node proverka.mjs sobrat <куда.html>   – шаблон с kit.css внутри (прототип – один файл)
// Проверка: node proverka-bloki.mjs <путь к prototip.html> [папка для снимков]
// Playwright берётся из первого найденного: node_modules рядом с прототипом, затем ~/Sites/*/node_modules/playwright.
// Меряет форму: прокрутку вбок на 390 и 1440, блоки без вопроса клиента, цепочку вопросов (data-next дословно = data-question
// следующего блока), lorem/TODO, длинное тире, noindex, метки «запросить», первый экран, H2-рубрики и H2-приёмы, слабые кнопки,
// SEO-задание script#w-seo; ИНФО – блоки подряд без кнопки и блоки выше двух окон на 390.
// АДАПТАЦИЯ для offery-v-blokakh.html (v2 – офферы в типах блоков, 29.11.2026):
// 1) H1 здесь один (блок 1 – первый экран); остальные 11 блоков – типы блоков продающей страницы с H2;
// 2) блоки – последовательность страницы (не кандидаты): цепочку data-next проверяем;
// 3) формы в этом прототипе нет (кнопки-заглушки) – проверки форм пропускаются, когда form нет.
// Остальное – без изменений из ~/.claude/skills/marketolog/prototip/proverka.mjs.
import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { homedir } from 'node:os';

const ARGS = process.argv.slice(2).filter(a => !a.startsWith('--'));
const file = resolve(ARGS[0] || '');
if (!existsSync(file)) { console.error('Нет файла прототипа:', file); process.exit(2); }
const outDir = resolve(ARGS[1] || join(dirname(file), '_snimki-bloki'));
mkdirSync(outDir, { recursive: true });

function findPlaywright() {
  const candidates = [join(dirname(file), 'node_modules', 'playwright')];
  const sites = join(homedir(), 'Sites');
  if (existsSync(sites)) for (const d of readdirSync(sites)) candidates.push(join(sites, d, 'node_modules', 'playwright'));
  for (const c of candidates) if (existsSync(join(c, 'package.json'))) return createRequire(join(c, 'package.json'))(c);
  return null;
}

const html = readFileSync(file, 'utf8');
const errors = [], info = [];
if (html.includes('—')) errors.push('длинное тире «—» в файле');
// Каналы связи: телефон, заявка, Макс, Telegram (решение владельца 06.11.2026).
if (/wa\.me|api\.whatsapp|whats\s?app|ватсап|вацап/i.test(html.replace(/<!--[\s\S]*?-->/g, ''))) errors.push('WhatsApp в прототипе – каналы связи: телефон, заявка, Макс, Telegram');
// Правило 4А (Артём, 18.11.2026): в тексте страницы нет ссылок на чужие сайты.
{
  const main = (html.match(/<main[\s\S]*?<\/main>/) || [html])[0];
  const OK = /^https?:\/\/([a-z0-9-]+\.)*(tema-mail\.github\.io|yandex\.(ru|by)\/maps|maps\.yandex|2gis\.|google\.[a-z.]+\/maps|maps\.google|maps\.app\.goo\.gl|t\.me|max\.ru|vk\.com|vk\.ru|instagram\.com|youtube\.com|youtu\.be|rutube\.ru|dzen\.ru)/i;
  const chuzhie = [...new Set([...main.matchAll(/href="(https?:\/\/[^"]+)"/g)].map(m => m[1]).filter(u => !OK.test(u)).map(u => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]))];
  if (chuzhie.length) errors.push(`ссылки на чужие сайты в тексте (${chuzhie.slice(0, 5).join(', ')}) – правило 4А`);
}
if (/lorem|ipsum|\bTODO\b/i.test(html)) errors.push('заглушки lorem/TODO – нужен реальный текст или метка «[запросить: …]»');
if (!/name="robots"[^>]*noindex/.test(html)) errors.push('нет <meta name="robots" content="noindex,nofollow">');
// v2: H1 один – в блоке 1 (первый экран); остальные блоки – типы блоков с H2.
const h1n = (html.match(/<h1[\s>]/g) || []).length;
if (h1n !== 1) errors.push(`H1 должен быть один – в первом блоке (сейчас ${h1n})`);
// Заголовки-рубрики вместо смысла (39-pravil-teksta п.19): точное совпадение – FAIL.
const RUBRIKI = ['отзывы', 'наши отзывы', 'наши преимущества', 'преимущества', 'почему мы', 'почему выбирают нас', 'о нас', 'о компании', 'услуги',
  'как работаем', 'как мы работаем', 'частые вопросы', 'вопросы и ответы', 'faq', 'контакты', 'оставьте заявку', 'наши работы', 'портфолио', 'кейсы', 'каталог'];
for (const m of html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)) {
  const t = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/[.!?:]+$/, '');
  if (RUBRIKI.includes(t)) errors.push(`H2-рубрика «${m[1].replace(/<[^>]+>/g, '').trim()}» – заголовок должен нести смысл блока`);
}
// Заголовки блоков (правило владельца 15.11.2026): у H2 – ключ или понятное человеку утверждение. Исключение – data-h2-ok с причиной.
const H2_PRIEMY = [
  [/\s[–—-]\s+и\s/i, 'конструкция «X – и Y»'],
  [/^(?:одн[аио]|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|\d+)\s+(?:строк|вопрос|причин|шаг|сбор|секрет|ошиб|факт|способ|правил|пункт|мифов|вещ)/i, 'счёт ради счёта'],
  [/кому что/i, '«кому что»'],
  [/(?:^|\s)от\s+[а-яё][^\s]*(?:\s+[а-яё][^\s]*)?\s+до\s+[а-яё]/i, 'метафора «от … до …»'],
  [/^(?:сядьте|почувствуйте|откройте для себя|ощутите|встречайте|влюбитесь|забудьте|представьте|узнайте всё)\b/i, 'пафосный призыв'],
];
for (const m of html.matchAll(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/g)) {
  if (/data-h2-ok/.test(m[1])) continue;
  const t = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  for (const [re, name] of H2_PRIEMY) if (re.test(t)) errors.push(`H2-приём «${name}» в заголовке «${t}» – переписать: поисковый ключ или понятное человеку утверждение`);
}
// Текст кнопки не называет, что получит человек (cro/knopki-plohaya-horoshaya-spisok): точное совпадение – FAIL.
const SLABYE_KNOPKI = ['оставить заявку', 'связаться', 'связаться со мной', 'связаться с нами', 'перезвоните мне', 'обратный звонок', 'заказать звонок', 'отправить форму',
  'заполнить форму', 'заполнить бриф', 'обсудить проект', 'обсудить задачу', 'узнать подробнее', 'познакомиться', 'начать сотрудничество', 'работать с нами', 'пройти тест'];
for (const m of html.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
  if (m[1] === 'a' && !/w-btn/.test(m[2])) continue;
  if (/data-knopka-ok/.test(m[2])) continue;
  const t = m[3].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  if (SLABYE_KNOPKI.includes(t.toLowerCase().replace(/[.!]+$/, ''))) errors.push(`Кнопка «${t}» не называет, что человек получит – заменить или data-knopka-ok с причиной`);
}
const seoJson = html.match(/<script type="application\/json" id="w-seo">([\s\S]*?)<\/script>/);
if (!seoJson) errors.push('нет SEO-задания страницы (script#w-seo)');
else {
  try {
    const d = JSON.parse(seoJson[1]);
    if (!d.title || d.title.length > 65) errors.push(`title пустой или длиннее 65 знаков (${(d.title || '').length})`);
    if (!d.description || d.description.length > 160) errors.push(`description пустой или длиннее 160 знаков (${(d.description || '').length})`);
    if (/из SEO-задания/.test(d.title + d.description)) errors.push('в SEO-задании остались заглушки шаблона');
    const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
    const clean = t => String(t || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (d.h1 && h1 && clean(d.h1) !== clean(h1)) errors.push(`H1 на странице не совпадает с SEO-заданием: «${clean(h1)}» ≠ «${clean(d.h1)}»`);
  } catch (e) { errors.push('SEO-задание (script#w-seo) не читается как JSON: ' + e.message); }
}
// Первый экран (правило 16.11.2026): гигиена и перечень услуг – FAIL; больше 3 буллетов – FAIL.
{
  const h1i = html.search(/<h1[\s>]/);
  if (h1i >= 0) {
    const s0 = html.lastIndexOf('<section', h1i), s1 = html.indexOf('</section>', h1i);
    const hero = html.slice(s0 >= 0 ? s0 : h1i, s1 > 0 ? s1 : h1i + 4000);
    const txt = t => t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const body = hero.replace(/<(p|div|span)\b[^>]*class="[^"]*\b(?:w-hint|hint|w-trust|w-crumbs|crumbs|w-note|w-cap|w-ask|ofr-tag)\b[^"]*"[^>]*>[\s\S]*?<\/\1>/g, '');
    const lines = [...body.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(m => [m[1], txt(m[2])]).filter(([, t]) => t);
    const HYG = /цен[уаы]?\s+(?:называем\s+|назовём\s+|согласуем\s+)?до\s+(?:начала\s+)?работ|опытн\S*\s+мастер|современн\S*\s+оборудован|индивидуальн\S*\s+подход|качественн\S*\s+(?:обслуживан|ремонт|работ)|дилерск\S*\s+оборудован|гарантия\s+на\s+работы(?![^.]{0,40}\d)/i;
    for (const [, t] of lines) if (HYG.test(t)) errors.push(`Первый экран: «${t.slice(0, 90)}» – гигиена, так пишет любой конкурент`);
    const lis = lines.filter(([k]) => k === 'li');
    if (lis.length > 3) errors.push(`Первый экран: ${lis.length} буллетов – оставить 2–3 с цифрой или фактом`);
    const sub = lines.find(([k]) => k === 'p');
    if (sub && sub[1].split(/[.!?]\s/).some(x => (x.match(/,/g) || []).length >= 3)) errors.push(`Первый экран: подзаголовок – перечень через запятую («${sub[1].slice(0, 80)}…»). Одна фраза на главный страх клиента`);
    const h1w = txt((hero.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '').split(' ').length;
    if (h1w > 12) info.push(`первый экран: H1 ${h1w} слов – длиннее 12, проверить, влезает ли в первое окно на 390`);
  }
}

const pw = findPlaywright();
if (!pw) { errors.push('Playwright не найден – вёрстку на 390/1440 не проверить'); }
else {
  const browser = await pw.chromium.launch();
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const jsErr = [];
    page.on('pageerror', e => jsErr.push(e.message));
    await page.goto('file://' + file);
    await page.addStyleTag({ content: '.w-bar{display:none!important}' });
    const r = await page.evaluate(() => {
      const de = document.documentElement;
      const blocks = [...document.querySelectorAll('main .w-block')];
      const wide = [...document.querySelectorAll('body *')].filter(el => {
        const b = el.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1 && !el.closest('.w-table-wrap');
      }).slice(0, 5).map(el => el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : ''));
      const gridHoles = [];
      for (const g of document.querySelectorAll('.w-grid')) {
        const cols = getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length;
        const gw = g.getBoundingClientRect().width;
        const items = [...g.children].map(el => ({ el, r: el.getBoundingClientRect() })).filter(x => x.r.width > 0 && x.r.height > 0);
        if (cols < 2 || !items.length) continue;
        for (const x of items) {
          if (x.r.width < gw - 2) continue;
          const above = items.filter(y => y.r.bottom <= x.r.top + 1);
          if (!above.length) continue;
          const rowTop = Math.max(...above.map(y => Math.round(y.r.top)));
          const row = above.filter(y => Math.abs(Math.round(y.r.top) - rowTop) < 2);
          if (row.length < cols && row.every(y => y.r.width < gw - 2)) {
            const b = g.closest('.w-block');
            gridHoles.push(`блок ${b ? b.dataset.n : '?'}: «${(x.el.querySelector('h3, h2, b') || x.el).textContent.trim().slice(0, 40)}» после ряда ${row.length} из ${cols}`);
          }
        }
      }
      let run = [], longest = [];
      for (const b of blocks) {
        const act = [...b.querySelectorAll('.w-btn')].some(el => el.getBoundingClientRect().width > 0);
        if (act) run = []; else { run.push(b.dataset.n || '?'); if (run.length > longest.length) longest = [...run]; }
      }
      const MOB = ['vniz', 'lenta', 'pin', 'akkordeon', 'vkladki', 'ekran', 'skryt'];
      const mobNoMode = innerWidth <= 500 ? blocks.filter(b => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height > 1.5 * innerHeight && !MOB.includes(b.dataset.mob)).map(b => `${b.dataset.n || '?'} (${(b.getBoundingClientRect().height / innerHeight).toFixed(1)} экр.)`) : [];
      const smallText = {};
      if (innerWidth <= 500) for (const e of document.querySelectorAll('.w-block *')) {
        if (!e.offsetParent || e.closest('.w-bar')) continue;
        if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 3)) continue;
        const f = parseFloat(getComputedStyle(e).fontSize);
        if (f < 13) { const k = e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : ''); smallText[k] = Math.min(smallText[k] || 99, f); }
      }
      const tall = blocks.filter(b => b.getBoundingClientRect().height > 2 * innerHeight)
        .map(b => `${b.dataset.n || '?'} (${Math.round(b.getBoundingClientRect().height)} px)`);
      const sticky = [...document.querySelectorAll('.w-sticky')].find(el => getComputedStyle(el).display !== 'none') || null;
      const bottomFree = innerHeight - (sticky ? sticky.getBoundingClientRect().height : 0);
      const h1 = document.querySelector('h1');
      const hero = h1 ? h1.closest('.w-block') : null;
      const cta = hero ? [...hero.querySelectorAll('.w-btn:not(.ghost)')].find(b => b.getBoundingClientRect().width > 0) : null;
      const firstWindow = {
        h1: h1 ? Math.round(h1.getBoundingClientRect().bottom) : null,
        cta: cta ? Math.round(cta.getBoundingClientRect().bottom) : null,
        limit: Math.round(bottomFree),
      };
      // Цепочка: вопрос, который вызывает блок, дословно равен вопросу следующего блока (решение владельца 06.11.2026).
      const norm = t => String(t || '').replace(/\s+/g, ' ').trim();
      const svyazka = [];
      blocks.forEach((b, i) => {
        if (i < blocks.length - 1) {
          if (!b.dataset.next) svyazka.push(`блок ${b.dataset.n}: нет data-next`);
          else if (norm(b.dataset.next) !== norm(blocks[i + 1].dataset.question)) svyazka.push(`блок ${b.dataset.n}: data-next «${norm(b.dataset.next)}» ≠ вопрос блока ${blocks[i + 1].dataset.n} «${norm(blocks[i + 1].dataset.question)}»`);
        } else if (b.dataset.next) svyazka.push(`блок ${b.dataset.n}: у последнего блока не должно быть data-next`);
      });
      return { firstWindow, gridHoles, longest, tall, mobNoMode, smallText, svyazka,
        scroll: de.scrollWidth > de.clientWidth, wide,
        blocks: blocks.length,
        noQuestion: blocks.filter(b => !b.dataset.question).map(b => b.dataset.n || '?'),
        noProof: blocks.filter(b => !b.dataset.proof).map(b => b.dataset.n || '?'),
        emptyMedia: [...document.querySelectorAll('.w-media')].filter(m => m.textContent.trim().length < 8).length,
        forms: [...document.querySelectorAll('form')].length,
        stickyVisible: !!sticky,
        asks: document.querySelectorAll('.w-ask').length };
    });
    const fw = r.firstWindow;
    if (fw.h1 !== null && fw.h1 > fw.limit) errors.push(`${w}px: H1 ниже первого окна (низ ${fw.h1} px при окне ${fw.limit})`);
    if (fw.cta === null) errors.push(`${w}px: в первом экране нет главной кнопки (.w-btn без ghost)`);
    else if (fw.cta > fw.limit) errors.push(`${w}px: главная кнопка ниже первого окна (низ ${fw.cta} px при окне ${fw.limit})`);
    await page.screenshot({ path: join(outDir, `pervoe-okno-${w}.png`) });
    if (r.scroll) errors.push(`${w}px: прокрутка вбок (${r.wide.join(', ') || 'источник не найден'})`);
    if (jsErr.length) errors.push(`${w}px: ошибки скрипта: ${jsErr.join('; ')}`);
    for (const g of r.gridHoles) errors.push(`${w}px: вставка в сетке рвёт ряд – ${g}`);
    if (w === 390 && r.mobNoMode.length) errors.push(`390px: длинные блоки без режима для телефона (data-mob) – ${r.mobNoMode.join(', ')}`);
    if (w === 390 && Object.keys(r.smallText).length) errors.push(`390px: текст мельче 13 px – ${Object.entries(r.smallText).slice(0, 6).map(([k, f]) => k + ' ' + f + 'px').join(', ')}`);
    if (w === 390 && r.tall.length) info.push(`внимание 390px: блоки выше двух окон – ${r.tall.join(', ')} (свернуть, убрать или разбить; режим data-mob="vniz" – осознанно)`);
    if (w === 1440) {
      info.push(`блоков: ${r.blocks}, форм: ${r.forms}, меток «запросить»: ${r.asks}`);
      if (r.noQuestion.length) errors.push(`блоки без вопроса клиента (data-question): ${r.noQuestion.join(', ')}`);
      for (const t of r.svyazka) errors.push('цепочка вопросов: ' + t);
      if (r.noProof.length) errors.push(`блоки без опоры (data-proof): ${r.noProof.join(', ')}`);
      if (r.emptyMedia) errors.push(`места под фото без роли: ${r.emptyMedia}`);
      if (r.longest.length > 3) info.push(`внимание: блоков подряд без кнопки – ${r.longest.length} (блоки ${r.longest.join(', ')}); в v2 – 14 смысловых типов, кнопки по офферу в блоках 1, 11, 14; прогрев 2–10 без кнопки – решает владелец`);
      if (r.forms === 0) info.push('форм в прототипе нет – кнопки-заглушки (задание v2), проверки форм пропущены');
    } else if (!r.stickyVisible) errors.push('390px: нет липкой панели действий');
    await page.addStyleTag({ content: '.w-bar{display:block!important}' });
    await page.evaluate(() => document.body.classList.add('show-logic', 'show-notes', 'show-seo'));
    await page.screenshot({ path: join(outDir, `prototip-${w}.png`), fullPage: true });
    if (w === 390) {
      await page.addStyleTag({ content: '.w-bar,.w-sticky{display:none!important}' });
      const blocks = await page.$$('main .w-block');
      for (let i = 0; i < blocks.length; i++) if (await blocks[i].isVisible()) await blocks[i].screenshot({ path: join(outDir, `blok-${String(i + 1).padStart(2, '0')}-390.png`) });
    }
    await page.close();
  }
  await browser.close();
  info.push(`снимки: ${outDir}`);
}
for (const s of info) console.log('ИНФО  ' + s);
for (const s of errors) console.log('FAIL  ' + s);
console.log(errors.length ? `Итог: ${errors.length} FAIL` : 'Итог: PASS');
process.exit(errors.length ? 1 : 0);
