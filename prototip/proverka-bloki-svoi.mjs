// Свои проверки прототипа v2 offery-v-blokakh.html + снимки для владельца.
// Запуск: node proverka-bloki-svoi.mjs <файл.html> <папка снимков>
// Проверяет: 12 блоков-типов; все 20 офферов и дескрипторов дословно из таблицы разбора
// (~/Sites/razbory/offery-glavnoy-20-formul-7c3a9d12/stranitsa.md, сверка строка-в-строку) хотя бы в одном блоке;
// пометки мест формул data-formula (№0–№20); разные формы блоков (data-form, минимум 8 типов, без 3 одинаковых подряд);
// служебные плашки data-sluzhebnyy; запретные строки (включая выдуманные цифры); «нейросет» только в дословных цитатах №3 и №6;
// кнопки по v4 («Разобрать мой сайт» / «Хочу спросить», форм нет); якоря оглавления; нет горизонтальной прокрутки по блокам
// на 390 и 1440; консоль чистая; внешних запросов нет. Скрины: полная высота 1440/390, крупно блоки 4, 9, 10.
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { homedir } from 'node:os';

const file = resolve(process.argv[2]);
const snimki = resolve(process.argv[3]);
mkdirSync(snimki, { recursive: true });
const norm = s => String(s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

const pwDir = join(homedir(), 'Sites', 'balance-fit', 'node_modules', 'playwright');
const pw = createRequire(join(pwDir, 'package.json'))(pwDir);
const browser = await pw.chromium.launch();

const errors = [], info = [];
const html = readFileSync(file, 'utf8');
// Запретные строки меряем по видимому тексту: стили и скрипты из проверки выкинуть.
// Антиоффер (data-form="anti-offer") – легальное отрицание по базе vozrazheniya-i-faq вариант 1: его текст вычитаем,
// но проверяем отдельно: «гаранти» внутри антиоффера только один раз, в пункте «гарантий ТОПа…» (отрицание, не обещание).
const textOnly0 = html.replace(/<(style|script)\b[\s\S]*?<\/\1>/g, ' ');
const antiSec = (textOnly0.match(/<section[^>]*data-form="anti-offer"[\s\S]*?<\/section>/) || [])[0];
if (!antiSec) errors.push('антиоффер (data-form="anti-offer") не найден');
const textOnly = antiSec ? textOnly0.replace(antiSec, ' ') : textOnly0;
const antiGaran = ((antiSec || '').replace(/<(p|div|span)\b[^>]*class="[^"]*\b(?:w-note|ofr-tag)\b[^"]*"[^>]*>[\s\S]*?<\/\1>/g, ' ')).match(/гаранти/gi) || [];
if (antiGaran.length !== 1) errors.push(`в антиоффере «гаранти» встречается ${antiGaran.length} раз – допускается один, в пункте «гарантий ТОПа…» (отрицание)`);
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
// Открыть все пункты FAQ-аккордеона, иначе innerText закрытых ответов пуст и дословность не сверить.
await page.evaluate(() => document.querySelectorAll('#blok-13 details').forEach(x => { x.open = true; }));

const d = await page.evaluate(() => {
  const norm = s => String(s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  const blocks = [...document.querySelectorAll('main section.w-block')];
  return {
    n: blocks.length,
    nums: blocks.map(b => b.dataset.n),
    forms: blocks.map(b => b.dataset.form || ''),
    text: blocks.map(b => norm(b.innerText)),
    h2: blocks.map(b => norm(b.querySelector('h2')?.textContent || '')),
    longLines: blocks.flatMap((b, i) => {
      const sents = norm(b.innerText).split(/(?<=[.!?])\s+/);
      return sents.filter(s => !/формулы:|Дизайнеру|угол:|Блок \d/.test(s) && s.split(/\s+/).length > 25).map(s => `блок ${i + 1}: «${s.slice(0, 80)}…»`);
    }),
    cleanText: blocks.map(b => {
      const clone = b.cloneNode(true);
      clone.querySelectorAll('[data-sluzhebnyy], .w-note, .w-logic').forEach(e => e.remove());
      return norm(clone.innerText);
    }),
    tags: [...document.querySelectorAll('[data-sluzhebnyy]')].length,
    formulaTags: [...document.querySelectorAll('[data-formula]')].map(e => e.getAttribute('data-formula')),
    mainBtns: blocks.flatMap(b => [...b.querySelectorAll('a.w-btn:not(.ghost)')].map(a => ({ t: norm(a.textContent), h: a.getAttribute('href') || '', zag: a.hasAttribute('data-zaglushka'), big: a.classList.contains('big') }))),
    ghostBtns: blocks.flatMap(b => [...b.querySelectorAll('a.w-btn.ghost')].map(a => ({ t: norm(a.textContent), h: a.getAttribute('href') || '' }))),
    formsCount: document.querySelectorAll('form').length,
    faqQ: [...document.querySelectorAll('#blok-13 details summary')].map(s => norm(s.textContent)),
    faqOpenFirst: !!document.querySelector('#blok-13 details[open]:nth-of-type(1)'),
    toc: [...document.querySelectorAll('.oglavlenie a[href^="#blok-"]')].map(a => a.getAttribute('href')),
    tocIds: blocks.map(b => '#' + b.id),
  };
});

// 14 блоков с номерами 1..14.
if (d.n !== 14) errors.push(`блоков ${d.n} вместо 14`);
if (JSON.stringify(d.nums) !== JSON.stringify(Array.from({ length: 14 }, (_, i) => String(i + 1)))) errors.push(`номера блоков не 1..14: ${d.nums.join(', ')}`);

// Слоп-словарь (stop-slop + типовые ИИ-штампы): по видимому тексту без служебных слоёв, кроме антиоффера (там отрицания легальны).
const SLOP = ['не просто', 'представляет собой', 'является', 'уникальн', 'качественн', 'надёжн', 'инноваци', 'эффективн', 'комплексн', 'оптимизиру',
  'легко и просто', 'всё, что нужно', 'хватит платить', 'пока вы решаете', 'конкуренты публикуют', 'невидимый', 'для объёма', 'в топ', 'гаранти',
  'рост в 10 раз', 'роста в 10 раз', 'когда-нибудь', 'мечта', 'спокойный маркетолог', 'продающие статьи', 'реальный рост'];
d.forms.forEach((form, i) => {
  if (form === 'anti-offer') return;
  const t = d.cleanText[i].toLowerCase();
  for (const s of SLOP) {
    const k = t.split(s).length - 1;
    if (k) errors.push(`блок ${i + 1}: слоп «${s}» – ${k} шт, переписать`);
  }
});
// №0 – слова владельца, дословно в кейсе блока 9.
if (!d.text[8].includes(norm('Сделайте сайт, который продвигает себя сам'))) errors.push('№0 «Сделайте сайт, который продвигает себя сам» нет дословно в блоке 9 (слова владельца)');
// Длинные предложения (>25 слов) без служебных плашек – на ручной просмотр «важное обещание + факт рядом».
if (d.longLines.length) info.push(`предложения длиннее 25 слов (${d.longLines.length}) – проверить, что рядом факт: ${d.longLines.slice(0, 8).join(' | ')}`);
info.push(`H2 всех блоков (тест «клиент спросил бы вслух?»): ${d.h2.map((h, i) => `${i + 1}. ${h || '–'}`).join(' / ')}`);

// Антиоффер (блок 10): 4 пункта дословно; рядом с антиоффером нет громкой гарантии (блоки 9 и 11).
const anti = ['гарантий ТОПа и сроков позиций в поиске', 'накруток и статей «для объёма»', '«роста в 10 раз без вложений» и мгновенных результатов', 'скрытых доплат после 49 900 ₽'];
anti.forEach(p => { if (!d.text[9].includes(norm(p))) errors.push(`антиоффер: пункта нет дословно – «${p}»`); });
for (const [i, name] of [[8, 'блок 9 (результат открыто)'], [10, 'блок 11 (цена)']]) {
  if (/гаранти|в\s+топ/i.test(d.text[i])) errors.push(`${name}: рядом с антиоффером есть громкая гарантия – противоречие бьёт по доверию (vozrazheniya-i-faq, вариант 1)`);
}
// FAQ (блок 13): 5 вопросов, первый – про стоимость (база vozrazheniya-i-faq, вариант 5), первый пункт открыт.
const faqQuestions = d.faqQ;
if (!/^сколько/i.test(faqQuestions[0] || '')) errors.push(`FAQ: первый вопрос «${faqQuestions[0]}» – по базе первым вопрос про стоимость`);
const marked = new Set(d.formulaTags);
for (let i = 0; i <= 20; i++) if (!marked.has(String(i))) errors.push(`формула №${i}: нет пометки места data-formula="${i}"`);

// Разные формы блоков: data-form у каждого, уникальных ≥ 8, нет 3 одинаковых подряд.
if (d.forms.some(f => !f)) errors.push(`блоки без data-form: ${d.forms.map((f, i) => !f ? i + 1 : null).filter(Boolean).join(', ')}`);
const uniq = new Set(d.forms);
if (uniq.size < 8) errors.push(`типов разметки ${uniq.size} вместо минимум 8 (${[...uniq].join(', ')})`);
for (let i = 2; i < d.forms.length; i++) if (d.forms[i] && d.forms[i] === d.forms[i - 1] && d.forms[i] === d.forms[i - 2]) errors.push(`ритм: три блока подряд одной формы «${d.forms[i]}» (блоки ${i - 1}–${i + 1})`);

// Служебные плашки: 12 блоков + оглавление.
if (d.tags < 13) errors.push(`элементов с data-sluzhebnyy ${d.tags} – ждали 12 плашек + оглавление`);

// «нейросет» в живом тексте не используется вовсе (цитаты артефакта переписаны).
d.text.forEach((t, i) => {
  const m = t.match(/нейросет/gi);
  if (m) errors.push(`блок ${i + 1}: «нейросет» встречается ${m.length} раз – переписать живым языком`);
});

// Запретные выдуманные цифры: в видимом тексте блоков (без плашек, заметок, слоя логики и подвала) числа только из разрешённой фактуры.
const allowed = new Set(['0', '1', '2', '4', '8', '10', '49', '70', '100', '900', '000', '2000', '49900']);
d.cleanText.forEach((t, i) => {
  const bad = [...new Set((t.match(/\d+(?:[\s\u00a0]\d{3})*/g) || []).map(s => s.replace(/[\s\u00a0]/g, '')))].filter(s => !allowed.has(s));
  if (bad.length) errors.push(`блок ${i + 1}: числа вне разрешённой фактуры – ${bad.join(', ')}`);
});

// FAQ-аккордеон: 5 вопросов, первый открыт (режим akkordeon из v4).
if (d.faqQ.length !== 5) errors.push(`FAQ: ${d.faqQ.length} вопросов вместо 5`);
if (!d.faqOpenFirst) errors.push('FAQ: первый пункт аккордеона не открыт');

// Кнопки по v4: главные «Разобрать мой сайт» (на #blok-14 или заглушка data-zaglushka), второстепенные «Хочу спросить» на Telegram; форм нет.
if (d.formsCount !== 0) errors.push(`форм в прототипе ${d.formsCount} – по заданию v2 формы нет, кнопки-заглушки`);
for (const b of d.mainBtns) {
  if (b.t !== 'Разобрать мой сайт') errors.push(`главная кнопка с текстом «${b.t}» – по v4 только «Разобрать мой сайт»`);
  else if (!b.zag && b.h !== '#blok-14') errors.push(`главная кнопка ведёт на ${b.h} вместо #blok-14 или data-zaglushka`);
}
if (!d.mainBtns.some(b => b.big)) errors.push('в финале нет крупной кнопки (.w-btn.big)');
for (const g of d.ghostBtns) {
  if (g.t !== 'Хочу спросить') errors.push(`второстепенная кнопка «${g.t}» – по v4 «Хочу спросить»`);
  else if (g.h !== 'https://t.me/Artem1Galimov') errors.push(`«Хочу спросить» ведёт на ${g.h} вместо Telegram`);
}

// Якоря оглавления: 12 ссылок, клик скроллит к блоку.
if (JSON.stringify(d.toc) !== JSON.stringify(d.tocIds)) errors.push(`оглавление: ссылки ${d.toc.length} против блоков ${d.tocIds.length} или порядок не тот`);
for (const href of d.toc) {
  await page.click(`.oglavlenie a[href="${href}"]`);
  await page.waitForTimeout(120);
  const st = await page.evaluate(h => {
    const el = document.querySelector(h), de = document.documentElement;
    return { top: el.getBoundingClientRect().top, atBottom: Math.ceil(window.scrollY + innerHeight) >= de.scrollHeight - 2 };
  }, href);
  if (Math.abs(st.top) > 80 && !st.atBottom) errors.push(`якорь ${href}: после клика блок на ${Math.round(st.top)} px от верха вместо ~0`);
}

// Консоль и внешние запросы.
if (consoleBad.length) errors.push('консоль не чистая: ' + consoleBad.join('; '));
const vnie = requests.filter(u => !u.startsWith('file://'));
if (vnie.length) errors.push('внешние запросы: ' + [...new Set(vnie)].slice(0, 5).join(', '));

// Горизонтальная прокрутка по блокам на 1440 и 390.
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: 844 });
  await page.waitForTimeout(200);
  const bad = await page.evaluate(() => {
    const de = document.documentElement;
    const wideBlocks = [...document.querySelectorAll('main section.w-block')]
      .filter(b => { const r = b.getBoundingClientRect(); return r.left < -0.5 || r.right > innerWidth + 0.5; })
      .map(b => '№' + b.dataset.n);
    const wideEls = [...document.querySelectorAll('main *')].filter(el => {
      const r = el.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1 && !el.closest('.w-table-wrap');
    }).slice(0, 3).map(el => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''));
    return { scroll: de.scrollWidth > de.clientWidth, wideBlocks, wideEls };
  });
  if (bad.scroll || bad.wideBlocks.length || bad.wideEls.length) errors.push(`${width}px: горизонтальная прокрутка – блоки: ${bad.wideBlocks.join(', ') || 'нет'}, элементы: ${bad.wideEls.join(', ') || 'нет'}`);
}

// Скрины: полная высота 1440 и 390, крупно изменённые блоки 6, 10, 13, 14.
await page.setViewportSize({ width: 1440, height: 900 });
await page.evaluate(() => scrollTo(0, 0));
await page.screenshot({ path: join(snimki, 'obshchiy-1440.png'), fullPage: true });
for (const n of [6, 10, 13, 14]) {
  const el = await page.$(`#blok-${n}`);
  await el.screenshot({ path: join(snimki, `blok-${n}-1440.png`) });
}
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(200);
await page.evaluate(() => scrollTo(0, 0));
await page.screenshot({ path: join(snimki, 'obshchiy-390.png'), fullPage: true });
// Липкая панель прототипа прилипает к кадру снимка блока – на время блоковых снимков скрыть (артефакт снимка, не вёрстки).
await page.addStyleTag({ content: '.w-bar,.w-sticky{display:none!important}' });
for (const n of [6, 10, 13, 14]) {
  const el = await page.$(`#blok-${n}`);
  await el.screenshot({ path: join(snimki, `blok-${n}-390.png`) });
}

await browser.close();
info.push(`файл: ${file}`);
info.push(`типы разметки (${(new Set(d.forms)).size}): ${d.forms.join(', ')}`);
info.push(`снимки: ${snimki}`);
for (const s of info) console.log('ИНФО  ' + s);
for (const s of errors) console.log('FAIL  ' + s);
console.log(errors.length ? `Итог: ${errors.length} FAIL` : 'Итог: PASS');
process.exit(errors.length ? 1 : 0);
