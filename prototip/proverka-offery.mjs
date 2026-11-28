// Сборка:   node proverka.mjs sobrat <куда.html>   – шаблон с kit.css внутри (прототип – один файл)
// Проверка: node proverka.mjs <путь к prototip.html> [папка для снимков] [--boy]
// Playwright берётся из первого найденного: node_modules рядом с прототипом, затем ~/Sites/*/node_modules/playwright.
// Меряет форму: прокрутка вбок на 390 и 1440, блоки без вопроса клиента, цепочку вопросов (data-next), lorem/TODO, длинное тире, noindex, метки «запросить»,
// текст после отправки у форм, вставки в сетке без дыр в ряду; ИНФО – блоки подряд без кнопки и блоки выше двух окон на 390.
// Убедителен ли прототип – решает владелец; проверка этого не ловит.
// АДАПТАЦИЯ для offery-20-blokov.html (выбор H1, 28.11.2026):
// 1) H1 здесь по одному в каждом из 21 блоков – страница и есть сравнение H1-кандидатов;
// 2) служебные плашки кандидатов (.ofr-tag, data-sluzhebnyy) не считаются контентом первого экрана;
// 3) блоки – альтернативные кандидаты первого экрана, не последовательность: цепочку data-next не проверяем.
// Остальное – без изменений из ~/.claude/skills/marketolog/prototip/proverka.mjs.
// Виджеты модуля tema-mail/vidzhety (.vz-root: окна, ярлычок, панели) – не часть вёрстки прототипа: в замерах не участвуют,
// их нижняя панель .vz-sticky засчитывается как липкая панель.
import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const KIT = dirname(fileURLToPath(import.meta.url));
if (process.argv[2] === 'sobrat') {
  const out = resolve(process.argv[3] || 'prototip.html');
  if (existsSync(out)) { console.error('Файл уже есть, не перезаписываю:', out); process.exit(2); }
  const html = readFileSync(join(KIT, 'shablon.html'), 'utf8').replace('/*KIT*/', readFileSync(join(KIT, 'kit.css'), 'utf8'));
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html); console.log('Собрано:', out); process.exit(0);
}

const ARGS = process.argv.slice(2).filter(a => !a.startsWith('--')); // флаги: --boy – режим «бой» (первый экран без «запросить»)
const file = resolve(ARGS[0] || '');
if (!existsSync(file)) { console.error('Нет файла прототипа:', file); process.exit(2); }
const outDir = resolve(ARGS[1] || join(dirname(file), '_snimki'));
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
// Правило 4А (Артём, 18.11.2026, для всех сайтов навсегда): в тексте страницы нет ссылок на чужие сайты – форумы, дилеров, СМИ, Википедию.
// Источник факта живёт в паспорте или данных проекта. Разрешены: свой домен и стенд, карты (маршрут), мессенджеры, соцсети компании, шрифты и виджеты.
{
  const main = (html.match(/<main[\s\S]*?<\/main>/) || [html])[0];
  const OK = /^https?:\/\/([a-z0-9-]+\.)*(tema-mail\.github\.io|yandex\.(ru|by)\/maps|maps\.yandex|2gis\.|google\.[a-z.]+\/maps|maps\.google|maps\.app\.goo\.gl|t\.me|max\.ru|vk\.com|vk\.ru|instagram\.com|youtube\.com|youtu\.be|rutube\.ru|dzen\.ru)/i;
  const chuzhie = [...new Set([...main.matchAll(/href="(https?:\/\/[^"]+)"/g)].map(m => m[1]).filter(u => !OK.test(u)).map(u => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]))];
  if (chuzhie.length) errors.push(`ссылки на чужие сайты в тексте (${chuzhie.slice(0, 5).join(', ')}) – убрать, источник держать в данных проекта (правило 4А)`);
}
if (/lorem|ipsum|\bTODO\b/i.test(html)) errors.push('заглушки lorem/TODO – нужен реальный текст или метка «[запросить: …]»');
if (!/name="robots"[^>]*noindex/.test(html)) errors.push('нет <meta name="robots" content="noindex,nofollow">');
// Адаптация: 21 H1 – по одному на каждого кандидата (страница и есть сравнение H1).
const h1n = (html.match(/<h1[\s>]/g) || []).length;
if (h1n !== 21) errors.push(`H1 должен быть по одному в каждом из 21 блоков (сейчас ${h1n})`);
// Заголовки-рубрики вместо смысла (карточка 39-pravil-teksta п.19; видео YAGLA v07, v19): точное совпадение – FAIL.
const RUBRIKI = ['отзывы', 'наши отзывы', 'наши преимущества', 'преимущества', 'почему мы', 'почему выбирают нас', 'о нас', 'о компании', 'услуги', // «Наши услуги» разрешён: владелец 08.11.2026
 
  'как работаем', 'как мы работаем', 'частые вопросы', 'вопросы и ответы', 'faq', 'контакты', 'оставьте заявку', 'наши работы', 'портфолио', 'кейсы', 'каталог'];
for (const m of html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)) {
  const t = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/[.!?:]+$/, '');
  if (RUBRIKI.includes(t)) errors.push(`H2-рубрика «${m[1].replace(/<[^>]+>/g, '').trim()}» – заголовок должен нести смысл блока`);
}
// Заголовки блоков (правило владельца 15.11.2026, скилл marketolog «Заголовки блоков»): у H2 – ключ или понятное утверждение.
// «Цепляющие» приёмы – ИИ-слоп: FAIL. Исключение по слову владельца – data-h2-ok с причиной.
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
// Текст кнопки не называет, что получит человек (карточка cro/knopki-plohaya-horoshaya-spisok, решение владельца 06.11.2026): точное совпадение – FAIL.
// Владелец сам выбрал такую кнопку или блок выше уже назвал выгоду – у кнопки атрибут data-knopka-ok, причина в выходе.
const SLABYE_KNOPKI = ['оставить заявку', 'связаться', 'связаться со мной', 'связаться с нами', 'перезвоните мне', 'обратный звонок', 'заказать звонок', 'отправить форму',
  'заполнить форму', 'заполнить бриф', 'обсудить проект', 'обсудить задачу', 'узнать подробнее', 'познакомиться', 'начать сотрудничество', 'работать с нами', 'пройти тест'];
for (const m of html.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
  if (m[1] === 'a' && !/w-btn/.test(m[2])) continue;
  if (/data-knopka-ok/.test(m[2])) continue;
  const t = m[3].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  if (SLABYE_KNOPKI.includes(t.toLowerCase().replace(/[.!]+$/, ''))) errors.push(`Кнопка «${t}» не называет, что человек получит (что я получу, нажав?) – заменить или data-knopka-ok с причиной`);
}
const seoJson = html.match(/<script type="application\/json" id="w-seo">([\s\S]*?)<\/script>/);
if (!seoJson) errors.push('нет SEO-задания страницы (script#w-seo) – попросить site-seo');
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

// Надзаголовки над H2 (kicker, eyebrow) – только с ключом из SEO-задания, иначе ИИ-слоп (решение владельца 15.11.2026, скилл stop-slop).
// Исключение по слову владельца – атрибут data-kicker-ok с причиной.
{
  let seoWords = [];
  try { const d = JSON.parse((seoJson || [])[1] || '{}'); seoWords = [d.title, d.h1, ...(d.keys || [])].join(' ').toLowerCase().match(/[a-zа-яё0-9]{2,}/g) || []; } catch (e) {}
  const STOP = new Set(['в', 'на', 'и', 'по', 'из', 'для', 'под', 'или', 'от', 'до', 'как', 'что', 'это']);
  seoWords = seoWords.filter(w => !STOP.has(w));
  for (const m of html.matchAll(/<(\w+)\b([^>]*class="[^"]*\b(?:kicker|eyebrow|eb|w-kicker|overline)\b[^"]*"[^>]*)>([\s\S]*?)<\/\1>/g)) {
    if (/data-kicker-ok/.test(m[2])) continue;
    const t = m[3].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (!t) continue;
    const words = (t.toLowerCase().match(/[a-zа-яё0-9]{2,}/g) || []).filter(w => !STOP.has(w));
    if (!seoWords.length) { errors.push(`Надзаголовок «${t}» – нет SEO-задания, не с чем сверить ключ`); continue; }
    if (!words.some(w => seoWords.includes(w))) errors.push(`Надзаголовок «${t}» без ключа из SEO-задания – ИИ-слоп: поставить ключ (модель, услуга, город) или убрать; исключение – data-kicker-ok с причиной`);
  }
}

// Первый экран (правило владельца 16.11.2026, ~/.claude/skills/marketolog/references/pervyy-ekran.md):
// гигиена и перечень услуг – FAIL; больше 3 буллетов – FAIL; «[запросить]» в первом экране – FAIL только с флагом --boy.
// Дубль ключа буллета в заголовке ниже и H1 длиннее 12 слов – ИНФО. Исключение по слову владельца – data-hero-ok с причиной на секции.
{
  const h1i = html.search(/<h1[\s>]/);
  if (h1i >= 0) {
    const s0 = html.lastIndexOf('<section', h1i), s1 = html.indexOf('</section>', h1i);
    const hero = html.slice(s0 >= 0 ? s0 : h1i, s1 > 0 ? s1 : h1i + 4000), rest = s1 > 0 ? html.slice(s1) : '';
    const okAttr = /^<section[^>]*data-hero-ok/.test(hero);
    const txt = t => t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const body = hero.replace(/<(p|div|span)\b[^>]*class="[^"]*\b(?:w-hint|hint|w-trust|w-crumbs|crumbs|w-note|w-cap|w-ask|ofr-tag)\b[^"]*"[^>]*>[\s\S]*?<\/\1>/g, '');
    const lines = [...body.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(m => [m[1], txt(m[2])]).filter(([, t]) => t);
    const HYG = /цен[уаы]?\s+(?:называем\s+|назовём\s+|согласуем\s+)?до\s+(?:начала\s+)?работ|опытн\S*\s+мастер|современн\S*\s+оборудован|индивидуальн\S*\s+подход|качественн\S*\s+(?:обслуживан|ремонт|работ)|дилерск\S*\s+оборудован|гарантия\s+на\s+работы(?![^.]{0,40}\d)/i;
    if (!okAttr) {
      for (const [, t] of lines) if (HYG.test(t)) errors.push(`Первый экран: «${t.slice(0, 90)}» – гигиена, так пишет любой конкурент. Убрать ниже или в подсказку у кнопки; исключение – data-hero-ok с причиной`);
      const lis = lines.filter(([k]) => k === 'li');
      if (lis.length > 3) errors.push(`Первый экран: ${lis.length} буллетов – оставить 2–3 с цифрой или фактом`);
      const sub = lines.find(([k]) => k === 'p');
      if (sub && sub[1].split(/[.!?]\s/).some(x => (x.match(/,/g) || []).length >= 3)) errors.push(`Первый экран: подзаголовок – перечень через запятую («${sub[1].slice(0, 80)}…»). Одна фраза на главный страх клиента, перечень – блоком ниже`);
      if (process.argv.includes('--boy') && /w-ask|\[запросить/.test(hero)) errors.push('Первый экран: в режиме «бой» остались метки «запросить» – строка без факта на первый экран не идёт');
    }
    const h1w = txt((hero.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '').split(' ').length;
    if (h1w > 12) info.push(`первый экран: H1 ${h1w} слов – длиннее 12, проверить, влезает ли в первое окно на 390`);
    for (const m of hero.matchAll(/<li[^>]*>\s*<b>([^<]{3,40})<\/b>/g)) {
      const key = m[1].trim().toLowerCase();
      if ([...rest.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/g)].some(h => txt(h[1]).toLowerCase() === key)) info.push(`первый экран: «${m[1].trim()}» повторяется заголовком блока ниже – дубль`);
    }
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
    // Служебная полоса прототипа на сайте не появится – мерить страницу без неё.
    await page.addStyleTag({ content: '.w-bar{display:none!important}' });
    const r = await page.evaluate(() => {
      const de = document.documentElement;
      const blocks = [...document.querySelectorAll('.w-block')];
      const wide = [...document.querySelectorAll('body *')].filter(el => {
        const b = el.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1 && !el.closest('.w-table-wrap, .vz-root');
      }).slice(0, 5).map(el => el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : ''));
      // Формы без личных данных (поиск, «в корзину») помечаются data-bez-pd и галочку не требуют; поля имени, телефона, почты – требуют всегда.
      const forms = [...document.querySelectorAll('form')].filter(f => !f.closest('.vz-root')).filter(f => !(f.hasAttribute('data-bez-pd') && !f.querySelector('input[type=tel], input[type=email], input[autocomplete=name], input[name*=phone i], input[name*=name i]'))).map((f, i) => {
        const a = f.querySelector('input[type=checkbox]'), btn = f.querySelector('button[type="submit"], button:not([type])');
        // Что человек видит до и после отправки: .w-hint у формы и .w-success в форме или её блоке (карточка stranica-spasibo-sleduyushchiy-shag).
        const hint = [...f.querySelectorAll('.w-hint')].some(h => h.textContent.trim().length > 0);
        const ok = f.querySelector('.w-success') || (f.closest('.w-block') && f.closest('.w-block').querySelector('.w-success'));
        return { i, agree: !!a, preChecked: !!(a && a.checked), btnDisabled: !!(btn && btn.disabled), hint,
          success: ok ? ok.textContent.replace(/\s+/g, ' ').trim().length : -1 };
      });
      // Вставка на всю ширину сетки после неполного ряда оставляет пустые ячейки (видео Михалицына XzYDEbAQgJw; баг kategoriya.html газ-мага).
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
      // Блоки подряд без действия (кнопка .w-btn или форма) – место для плашки .w-cta-strip (карточка prizyv-mezhdu-blokami).
      let run = [], longest = [];
      for (const b of document.querySelectorAll('main .w-block')) {
        const act = [...b.querySelectorAll('.w-btn, form button')].some(el => el.getBoundingClientRect().width > 0);
        if (act) run = []; else { run.push(b.dataset.n || '?'); if (run.length > longest.length) longest = [...run]; }
      }
      // Мобильные правила (владелец 15.11.2026, site-lead/references/mobilka.md): блок выше 1,5 экрана – только с выбранным режимом data-mob
      // (vniz – портянкой осознанно, lenta – вбок, pin – закреплённая прокрутка, akkordeon, vkladki, ekran – на весь экран); текст не мельче 13 px.
      const MOB = ['vniz', 'lenta', 'pin', 'akkordeon', 'vkladki', 'ekran', 'skryt'];
      // Владелец 15.11.2026: видео на телефоне только горизонтальное и не больше 40 % экрана («никакое видео не занимает больше экрана»);
      // сравнение с другими моделями («Чем X отличается от Y и Z») на телефоне не ставим – только десктоп.
      const mobVideo = innerWidth <= 500 ? [...document.querySelectorAll('.w-block video')].filter(v => { const r = v.getBoundingClientRect(); return r.width > 0 && (r.height > 0.4 * innerHeight || r.height > r.width); })
        .map(v => `${(v.closest('.w-block') || {}).dataset?.n || '?'} (${Math.round(v.getBoundingClientRect().width)}×${Math.round(v.getBoundingClientRect().height)})`) : [];
      // Владелец 15.11.2026: служебные плашки поверх фото и видео («видео Zeekr», «фото», «рендер», «промо») не ставим – «нахуя они вообще нужны».
      const mediaTags = [...document.querySelectorAll('.w-block figure *, .w-block .w-media *')].filter(e => e.offsetParent && ['absolute', 'fixed'].includes(getComputedStyle(e).position) && /^(видео|фото|рендер|промо)/i.test((e.innerText || '').trim()) && !e.closest('button, a')).map(e => `${(e.closest('.w-block') || {}).dataset?.n || '?'} «${e.innerText.trim().slice(0, 30)}»`);
      // Владелец 15.11.2026: «Глава 01 / Машина» – «мы что, книжку пишем? чтобы больше я такого не видел». Деления страницы на главы не ставим.
      const glavy = [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.children.length === 0 && /^глава\s*\d+/i.test((e.innerText || '').trim())).map(e => e.innerText.trim().slice(0, 20));
      const mobVs = innerWidth <= 500 ? blocks.filter(b => b.getBoundingClientRect().height > 0 && /отлича\S*\s+от\s+.+\s+и\s+|сравнение\s+\S+.*,\s*.+\s+и\s+/i.test((b.querySelector('h2')?.innerText || '') + ' ' + (b.querySelector('.kicker')?.innerText || ''))).map(b => b.dataset.n || '?') : [];
      const mobNoMode = innerWidth <= 500 ? blocks.filter(b => b.getBoundingClientRect().height > 1.5 * innerHeight && !MOB.includes(b.dataset.mob)).map(b => `${b.dataset.n || '?'} (${(b.getBoundingClientRect().height / innerHeight).toFixed(1)} экр.)`) : [];
      const smallText = {};
      if (innerWidth <= 500) for (const e of document.querySelectorAll('.w-block *')) {
        if (!e.offsetParent || e.closest('.w-bar, .vz-root')) continue;
        if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 3)) continue;
        const f = parseFloat(getComputedStyle(e).fontSize);
        if (f < 13) { const k = e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : ''); smallText[k] = Math.min(smallText[k] || 99, f); }
      }
      const tall = blocks.filter(b => b.getBoundingClientRect().height > 2 * innerHeight)
        .map(b => `${b.dataset.n || '?'} (${Math.round(b.getBoundingClientRect().height)} px)`);
      const sticky = [...document.querySelectorAll('.w-sticky, .vz-sticky')].find(el => getComputedStyle(el).display !== 'none') || null;
      // Первое окно: H1 и главная кнопка первого экрана видны без прокрутки (над липкой панелью на телефоне).
      const bottomFree = innerHeight - (sticky && getComputedStyle(sticky).display !== 'none' ? sticky.getBoundingClientRect().height : 0);
      const h1 = document.querySelector('h1');
      const hero = h1 ? h1.closest('.w-block') : null;
      const cta = hero ? [...hero.querySelectorAll('.w-btn:not(.ghost)')].find(b => b.getBoundingClientRect().width > 0) : null;
      const firstWindow = {
        h1: h1 ? Math.round(h1.getBoundingClientRect().bottom) : null,
        cta: cta ? Math.round(cta.getBoundingClientRect().bottom) : null,
        limit: Math.round(bottomFree),
        mainButtons: hero ? hero.querySelectorAll('.w-btn:not(.ghost)').length : 0,
      };
      // Цепочка: вопрос, который вызывает блок, дословно равен вопросу следующего блока (решение владельца 06.11.2026). Плашки призыва в цепочку не входят.
      // Адаптация: блоки этой страницы – альтернативные кандидаты первого экрана, не последовательность, цепочку data-next не проверяем.
      const norm = t => String(t || '').replace(/\s+/g, ' ').trim();
      const chain = [...document.querySelectorAll(document.querySelector('main') ? 'main .w-block:not(.w-cta-strip)' : '.w-block:not(header):not(.w-cta-strip)')];
      const svyazka = [];
      return { svyazka, firstWindow, gridHoles, longest, tall, mobNoMode, mobVideo, mobVs, mediaTags, glavy, smallText,
        scroll: de.scrollWidth > de.clientWidth, wide,
        blocks: blocks.length,
        noQuestion: blocks.filter(b => !b.dataset.question).map(b => b.dataset.n || '?'),
        noProof: blocks.filter(b => !b.dataset.proof).map(b => b.dataset.n || '?'),
        emptyMedia: [...document.querySelectorAll('.w-media')].filter(m => m.textContent.trim().length < 8).length,
        forms,
        stickyVisible: !!sticky && getComputedStyle(sticky).display !== 'none',
        asks: document.querySelectorAll('.w-ask').length,
      };
    });
    const fw = r.firstWindow;
    if (fw.h1 !== null && fw.h1 > fw.limit) errors.push(`${w}px: H1 ниже первого окна (низ ${fw.h1} px при окне ${fw.limit})`);
    if (fw.cta === null) errors.push(`${w}px: в первом экране нет главной кнопки (.w-btn без ghost)`);
    else if (fw.cta > fw.limit) errors.push(`${w}px: главная кнопка ниже первого окна (низ ${fw.cta} px при окне ${fw.limit})`);
    if (w === 1440 && fw.mainButtons > 2) info.push(`первый экран: главных кнопок ${fw.mainButtons} – проверить перегруз`);
    await page.screenshot({ path: join(outDir, `pervoe-okno-${w}.png`) });
    if (r.scroll) errors.push(`${w}px: прокрутка вбок (${r.wide.join(', ') || 'источник не найден'})`);
    if (jsErr.length) errors.push(`${w}px: ошибки скрипта: ${jsErr.join('; ')}`);
    for (const g of r.gridHoles) errors.push(`${w}px: вставка в сетке рвёт ряд – ${g}; пустые ячейки (grid-auto-flow: dense или вставка после полного ряда)`);
    if (r.glavy.length) errors.push(`${w}px: деление на главы («${r.glavy[0]}») – убрать, это сайт, а не книга (владелец 15.11.2026)`);
    if (w === 390 && r.mediaTags.length) errors.push(`служебные плашки поверх фото и видео – ${[...new Set(r.mediaTags)].slice(0, 6).join(', ')}: убрать (владелец 15.11.2026)`);
    if (w === 390 && r.mobVideo.length) errors.push(`390px: видео выше 40 % экрана или вертикальное – ${r.mobVideo.join(', ')}: на телефоне видео горизонтальное 16:9, не больше трети экрана (владелец 15.11.2026)`);
    if (w === 390 && r.mobVs.length) errors.push(`390px: блок сравнения с другими моделями виден на телефоне – ${r.mobVs.join(', ')}: на телефоне не ставим, data-mob="skryt" (владелец 15.11.2026)`);
    if (w === 390 && r.mobNoMode.length) errors.push(`390px: длинные блоки без режима для телефона – ${r.mobNoMode.join(', ')}: увести вбок (data-mob="lenta"), гармошкой, вкладками, закреплённой прокруткой, на весь экран или явно оставить портянкой (data-mob="vniz") – правила site-lead/references/mobilka.md`);
    if (w === 390 && Object.keys(r.smallText).length) errors.push(`390px: текст мельче 13 px – ${Object.entries(r.smallText).slice(0, 6).map(([k, f]) => k + ' ' + f + 'px').join(', ')}`);
    if (w === 390 && r.tall.length) info.push(`внимание 390px: блоки выше двух окон – ${r.tall.join(', ')} (свернуть, убрать или разбить)`);
    if (w === 1440) {
      info.push(`блоков: ${r.blocks}, форм: ${r.forms.length}, меток «запросить»: ${r.asks}`);
      if (r.noQuestion.length) errors.push(`блоки без вопроса клиента: ${r.noQuestion.join(', ')}`);
      for (const t of r.svyazka) errors.push('цепочка вопросов: ' + t);
      if (r.noProof.length) errors.push(`блоки без опоры (data-proof): ${r.noProof.join(', ')}`);
      if (r.emptyMedia) errors.push(`места под фото без роли: ${r.emptyMedia}`);
      if (r.longest.length > 3) info.push(`внимание: блоков подряд без кнопки – ${r.longest.length} (блоки ${r.longest.join(', ')}); нужна ли плашка .w-cta-strip`);
      for (const f of r.forms) {
        if (!f.agree) errors.push(`форма ${f.i + 1}: нет галочки согласия`);
        else if (f.preChecked) errors.push(`форма ${f.i + 1}: галочка согласия отмечена заранее`);
        else if (!f.btnDisabled) errors.push(`форма ${f.i + 1}: кнопка активна до галочки`);
        if (!f.hint) errors.push(`форма ${f.i + 1}: не сказано, что будет после нажатия (.w-hint)`);
        if (f.success < 0) errors.push(`форма ${f.i + 1}: нет текста после отправки (.w-success) – кто и когда свяжется, срочный контакт, что подготовить`);
        else if (f.success < 20) errors.push(`форма ${f.i + 1}: текст после отправки (.w-success) пустой`);
      }
    } else if (!r.stickyVisible) errors.push('390px: нет липкой панели «Позвонить / Написать»');
    await page.addStyleTag({ content: '.w-bar{display:block!important}' });
    await page.evaluate(() => document.body.classList.add('show-logic', 'show-notes', 'show-seo'));
    await page.screenshot({ path: join(outDir, `prototip-${w}.png`), fullPage: true });
    if (w === 390) {
      await page.addStyleTag({ content: '.w-bar,.w-sticky,.vz-root{display:none!important}' });
      const blocks = await page.$$('.w-block');
      for (let i = 0; i < blocks.length; i++) if (await blocks[i].isVisible()) await blocks[i].screenshot({ path: join(outDir, `blok-${String(i).padStart(2, '0')}-390.png`) }); // скрытый на телефоне блок (data-mob="skryt") не снимаем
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
