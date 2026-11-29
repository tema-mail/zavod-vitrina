// Свои проверки главной v5 (задание site-prototype): node proverka-v5.mjs <glavnaya-v5.html> <папка снимков>
// H1/H2 дословно, лимиты запросов, цепочка data-next, слабые кнопки, слоп-словарь, цифры из обязательной правды,
// форма, noindex, якоря, data-mob; Playwright: 390/1440 без горизонтали по каждому блоку, консоль, внешние запросы, скрины.
import { createRequire } from 'node:module';
import { existsSync, readdirSync, mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { homedir } from 'node:os';

const file = resolve(process.argv[2] || '');
const outDir = resolve(process.argv[3] || join(dirname(file), '_snimki-v5'));
mkdirSync(outDir, { recursive: true });
if (!existsSync(file)) { console.error('Нет файла:', file); process.exit(2); }
const html = await import('node:fs').then(fs => fs.readFileSync(file, 'utf8'));

const errors = [], ok = [];
const chek = (name, cond, detail) => { if (cond) ok.push(name); else errors.push(name + (detail ? ' – ' + detail : '')); };

// Видимый текст: без script/style, комментариев и скрытых слоёв (w-note, w-logic, w-seo, w-success, w-bar).
function vidimyi(html) {
  let s = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  s = s.replace(/<(?:div|p)\b[^>]*class="[^"]*\b(?:w-note|w-logic|w-seo|w-success|w-bar|w-ask-count)\b[^"]*"[^>]*>[\s\S]*?<\/(?:div|p)>/g, ' ');
  s = s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  return s.replace(/\s+/g, ' ');
}
const visible = vidimyi(html);
const bezKomm = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' '); // без комментариев (kit.css содержит секцию-пример)
const norm = t => String(t || '').replace(/\s+/g, ' ').trim();
const lower = s => norm(s).toLowerCase();

// 1. H1 один и дословно
const H1 = 'Статьи для сайта под ключ – видно, за что вы платите';
const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map(m => norm(m[1].replace(/<[^>]+>/g, '')));
chek('H1: ровно один', h1s.length === 1, 'найдено ' + h1s.length);
chek('H1 дословно из SEO-задания', h1s.length === 1 && h1s[0] === H1, '«' + (h1s[0] || '–') + '»');

// 2. H2 всех 9 секций дословно, по порядку блоков
const H2 = ['Ситуации, с которыми приходят за ведением контента сайта',
  'Чем завод отличается от агентства, копирайтера, нейросетей',
  'Как завод работает на вашем сайте',
  'Вы читаете сайт, который наполнен заводом',
  'Кто стоит за заводом',
  'Завод стоит 49 900 ₽ один раз',
  'Когда завод не подойдёт',
  'Что спрашивают перед подключением завода',
  'Как подключить завод к сайту'];
const h2s = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(m => norm(m[1].replace(/<[^>]+>/g, '')));
chek('H2: 9 штук (блоки 2–10)', h2s.length === 9, 'найдено ' + h2s.length + ': ' + h2s.join(' | '));
for (let i = 0; i < H2.length; i++) chek(`H2 блока ${i + 2} дословно`, h2s[i] === H2[i], 'ожидалось «' + H2[i] + '», стоит «' + (h2s[i] || '–') + '»');

// 3. Лимиты запросов
const seoTitle = norm((html.match(/<script type="application\/json" id="w-seo">([\s\S]*?)<\/script>/) || [])[1] && JSON.parse(html.match(/<script type="application\/json" id="w-seo">([\s\S]*?)<\/script>/)[1]).title || '');
const docTitle = norm((html.match(/<title>([\s\S]*?)<\/title>/) || [])[1]);
const zapros = 'статьи для сайта под ключ';
const q1 = (lower(visible).split(zapros).length - 1) + (lower(seoTitle).split(zapros).length - 1) + (lower(docTitle).split(zapros).length - 1);
chek('«статьи для сайта под ключ» ровно 2 вхождения (title + H1)', q1 === 2, 'вхождений ' + q1);
const q2 = (lower(visible).match(/ведени[ея]м? контента сайта/g) || []).length; // «ведение/ведением контента сайта» – SEO-задание: ключ в косвенном падеже считается
chek('«ведение контента сайта» 1 вхождение (H2 блока 2, косвенный падеж)', q2 === 1, 'вхождений ' + q2);
chek('title в w-seo до 65 знаков', seoTitle.length > 0 && seoTitle.length <= 65, seoTitle.length + ' знаков');
chek('title = «Статьи для сайта под ключ – SEO-завод с отчётом каждую неделю»', seoTitle === 'Статьи для сайта под ключ – SEO-завод с отчётом каждую неделю', '«' + seoTitle + '»');
const seoDesc = norm(JSON.parse(html.match(/<script type="application\/json" id="w-seo">([\s\S]*?)<\/script>/)[1]).description || '');
chek('description = из SEO-задания (136 знаков)', seoDesc === 'Завод наполняет сайт статьями под реальный спрос, отчитывается цифрами каждую неделю. Код остаётся у вас. Разбор до покупки – бесплатно.', '«' + seoDesc.slice(0, 60) + '…»');

// 4. Цепочка вопросов: data-next = data-question следующего, 9 связок; блок 10 без data-next
const secs = [...bezKomm.matchAll(/<section\b([^>]*)>/g)].map(m => m[1]);
const attr = (s, a) => { const m = s.match(new RegExp(a + '="([^"]*)"')); return m ? m[1] : null; };
const chain = secs.filter(s => /class="w-block/.test(s) && !/w-cta-strip/.test(s));
chek('Секций в цепочке 10 (без плашек)', chain.length === 10, 'найдено ' + chain.length);
const strips = secs.filter(s => /w-cta-strip/.test(s));
chek('Плашек призыва 2 (после блоков 3 и 5)', strips.length === 2, 'найдено ' + strips.length);
const Q = chain.map(s => attr(s, 'data-question'));
const N = chain.map(s => attr(s, 'data-n'));
for (let i = 0; i < chain.length - 1; i++) chek(`Связка ${N[i]}→${N[i + 1]}: data-next = data-question следующего`, norm(attr(chain[i], 'data-next')) === norm(Q[i + 1]), 'data-next «' + norm(attr(chain[i], 'data-next')) + '» ≠ «' + norm(Q[i + 1]) + '»');
chek('Блок 10 без data-next', !attr(chain[chain.length - 1], 'data-next'));
for (const s of strips) chek(`Плашка ${attr(s, 'data-n') || '?'}: есть data-question и data-proof, нет data-next`, !!attr(s, 'data-question') && !!attr(s, 'data-proof') && !attr(s, 'data-next'));
for (const s of secs) chek(`Блок ${attr(s, 'data-n') || '?'}: есть data-proof`, !!attr(s, 'data-proof'), 'нет data-proof');
chek('Вопрос блока 1 из плана', norm(Q[0]) === 'Что это, для меня ли, чем лучше открытых раньше?', '«' + Q[0] + '»');
chek('Вопрос блока 10 из плана', norm(Q[9]) === 'Что сделать, чтобы получить результат?', '«' + Q[9] + '»');

// 5. Кнопки без слабых
const SLABYE = ['оставить заявку', 'связаться', 'связаться со мной', 'связаться с нами', 'перезвоните мне', 'обратный звонок', 'заказать звонок', 'отправить форму', 'заполнить форму', 'заполнить бриф', 'обсудить проект', 'обсудить задачу', 'узнать подробнее', 'познакомиться', 'начать сотрудничество', 'работать с нами', 'пройти тест'];
const knopki = [...html.matchAll(/<(button|a)\b[^>]*>([\s\S]*?)<\/\1>/g)]
  .filter(m => !(m[1] === 'a' && !/w-btn/.test(m[0])))
  .map(m => norm(m[2].replace(/<[^>]+>/g, '')));
const slab = knopki.filter(t => SLABYE.includes(t.toLowerCase().replace(/[.!]+$/, '')));
chek('Кнопки: слабых нет', slab.length === 0, slab.join(', '));

// 6. Слоп-словарь по видимому тексту (не w-note)
const slop = ['не просто', 'уникальн', 'хватит платить', 'пока вы решаете', 'конкуренты публикуют', 'невидимый', 'навсегда', 'спокойн', 'открыто'];
for (const s of slop) chek(`Слоп «${s}»: 0 в видимом тексте`, !visible.toLowerCase().includes(s));
// «для объёма» – только блок 8, в кавычках-отрицании
const b8 = (() => { const m = html.match(/id="nepodoydet"[\s\S]*?<\/section>/); return m ? m[0] : ''; })();
const outside = html.replace(b8, '');
chek('Слоп «для объёма» вне блока 8: 0', !vidimyi(outside).includes('для объёма'));
chek('«для объёма» в блоке 8 – в кавычках-отрицании', /«для объёма»/.test(b8));

// 7. Цифры только из обязательной правды (+ нумерация шагов и счётчик ленты)
let cifri = visible
  .replace(/49 900/g, ' ').replace(/2 000/g, ' ').replace(/0–100/g, ' ').replace(/4–8/g, ' ')
  .replace(/10\+/g, ' ').replace(/10 лет/g, ' ').replace(/70/g, ' ').replace(/1 \/ 3/g, ' ');
const ost = [...cifri.matchAll(/\d+/g)].map(m => m[0]);
const dopust = new Set(['1', '2', '3', '4', '5']); // нумерация шагов («Шаг 1…5») и счётчик ленты
chek('Цифры только из списка правды {49 900, 2 000, 4–8, 70, 0–100, 10+, 5 шагов, 2 000 ₽/мес} + нумерация шагов', ost.every(x => dopust.has(x)), 'лишние: ' + ost.join(', '));

// 8. Форма: data-agree пустая, submit disabled, w-hint, w-success
const form = html.match(/<form[\s\S]*?<\/form>/);
chek('Форма блока 10 есть', !!form);
if (form) {
  const f = form[0];
  chek('Форма: галочка data-agree', /data-agree/.test(f));
  chek('Форма: галочка не отмечена заранее', !/data-agree[^>]*checked|checked[^>]*data-agree/.test(f));
  chek('Форма: кнопка type=submit disabled', /type="submit"[^>]*disabled|disabled[^>]*type="submit"/.test(f));
  chek('Форма: .w-hint с текстом', /class="w-hint"[^>]*>[^<]+/.test(f) || /class="w-hint"[^>]*>\s*\S/.test(f));
  chek('Форма: .w-success с текстом', /class="w-success"[\s\S]*?\S[\s\S]*?<\/div>/.test(f));
  chek('Форма: w-success «Принято. Вернёмся с планом статей.»', /Принято\.\s*<\/b>\s*Вернёмся с планом статей\./.test(f));
  chek('Форма: поля «Адрес сайта» и «Telegram или телефон»', /Адрес сайта/.test(f) && /Telegram или телефон/.test(f));
}

// 9. noindex, canonical, разметка, FAQ = видимый текст
chek('noindex-мета есть', /name="robots"[^>]*noindex/.test(html));
chek('Canonical на punycode', /rel="canonical" href="https:\/\/xn--80aegbamtzggyr\.xn--p1ai\/"/.test(html));
chek('Organization в разметке, без sameAs', /"@type":\s*"Organization"/.test(html) && !/"sameAs"/.test(html));
chek('FAQPage в разметке', /"@type":\s*"FAQPage"/.test(html));
const ldFaq = html.match(/<script type="application\/ld\+json" id="ld-faq">([\s\S]*?)<\/script>/);
if (ldFaq) {
  const faq = JSON.parse(ldFaq[1]);
  chov: for (const q of faq.mainEntity) {
    const det = html.match(new RegExp('<summary>' + q.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</summary>\\s*<p>([\\s\\S]*?)</p>'));
    if (!det) { chek('FAQ «' + q.name + '»: видимый ответ найден', false); continue; }
    const vid = norm(det[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' '));
    const ld = norm((q.acceptedAnswer || {}).text);
    chek('FAQ «' + q.name + '»: разметка = видимый текст', vid === ld, 'разметка «' + ld.slice(0, 40) + '…» ≠ «' + vid.slice(0, 40) + '…»');
  }
}
chek('Перелинковка: /zavod/ (блок 1)', /href="\/zavod\/"/.test(html));
chek('Перелинковка: /cases/own-site/ (блок 1)', /href="\/cases\/own-site\/"/.test(html));
chek('Перелинковка: /cases/ (3, 5, 10)', (html.match(/href="\/cases\/"/g) || []).length >= 3);
chek('Перелинковка: /pricing/ (7, FAQ-1)', (html.match(/href="\/pricing\/"/g) || []).length >= 2);

// 10. Якоря
const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
const yacori = [...html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]).filter(x => x);
for (const y of new Set(yacori)) chek('Якорь #' + y + ' ведёт на существующий id', ids.has(y));
const pustomesto = (html.match(/href="#"/g) || []).length;
ok.push('Заглушек href="#" (Telegram, юрдокументы): ' + pustomesto + ' – адреса от владельца');

// 11. data-mob у каждого блока
for (const s of secs) chek('Блок ' + (attr(s, 'data-n') || '?') + ': data-mob', !!attr(s, 'data-mob'), 'нет data-mob');

// 12. H1 в первом окне проверяет proverka.mjs; здесь – тире и прочее
chek('Длинное тире «—» отсутствует', !html.includes('—'));
chek('WhatsApp отсутствует', !/wa\.me|whats\s?app|ватсап|вацап/i.test(html.replace(/<!--[\s\S]*?-->/g, '')));

// Playwright: вёрстка по каждому блоку на 390 и 1440, консоль, внешние запросы, скрины
function findPlaywright() {
  const cand = [join(dirname(file), 'node_modules', 'playwright'), join(homedir(), 'Sites', 'balance-fit', 'node_modules', 'playwright')];
  const sites = join(homedir(), 'Sites');
  if (existsSync(sites)) for (const d of readdirSync(sites)) cand.push(join(sites, d, 'node_modules', 'playwright'));
  for (const c of cand) if (existsSync(join(c, 'package.json'))) return createRequire(join(c, 'package.json'))(c);
  return null;
}
const pw = findPlaywright();
if (!pw) { errors.push('Playwright не найден'); }
else {
  const browser = await pw.chromium.launch();
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const jsErr = [], consErr = [], vnesh = [];
    page.on('pageerror', e => jsErr.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') consErr.push(m.type() + ': ' + m.text()); });
    page.on('request', r => { if (!r.url().startsWith('file://')) vnesh.push(r.url()); });
    await page.goto('file://' + file);
    await page.addStyleTag({ content: '.w-bar{display:none!important}' });
    const r = await page.evaluate(() => {
      const de = document.documentElement;
      const bloki = [...document.querySelectorAll('.w-block')].map(b => ({ n: b.dataset.n || '?', right: Math.round(b.getBoundingClientRect().right), left: Math.round(b.getBoundingClientRect().left), w: Math.round(b.getBoundingClientRect().width) }));
      return { scroll: de.scrollWidth > de.clientWidth, bloki, shir: de.clientWidth };
    });
    chek(`${w}px: нет прокрутки вбок страницы`, !r.scroll);
    for (const b of r.bloki) chek(`${w}px: блок ${b.n} не шире окна (right ${b.right} ≤ ${r.shir})`, b.right <= r.shir + 1 && b.left >= -1, `right=${b.right}`);
    chek(`${w}px: консоль чистая (ошибок и предупреждений нет)`, jsErr.length === 0 && consErr.length === 0, [...jsErr, ...consErr].slice(0, 3).join('; '));
    chek(`${w}px: внешних запросов нет`, vnesh.length === 0, vnesh.slice(0, 3).join(', '));
    await page.screenshot({ path: join(outDir, `polnaya-${w}.png`), fullPage: true });
    for (const n of ['1', '3', '5', '7']) {
      const el = await page.$(`.w-block[data-n="${n}"]`);
      if (el) await el.screenshot({ path: join(outDir, `krupno-blok-${String(n).padStart(2, '0')}-${w}.png`) });
    }
    await page.close();
  }
  await browser.close();
}
console.log('OK    ' + ok.length + ' проверок пройдено');
for (const s of errors) console.log('FAIL  ' + s);
console.log(errors.length ? `Итог v5: ${errors.length} FAIL` : 'Итог v5: PASS');
process.exit(errors.length ? 1 : 0);
