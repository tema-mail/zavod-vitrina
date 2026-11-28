# Vitrina – упаковка AI Завода

Публичный сайт сеоконтентзавод.рф, который продвигает себя сам: статьи пишет и выкладывает Завод.
План и решения: https://tema-mail.github.io/razbory/upakovka-zavoda-de8ade6b/
- Astro-вёрстка – в корне репо (src/, astro.config.mjs; решено 28.11, не в site/)
- docs/marketing/ – планы блоков и SEO-задания (скилл marketolog + site-seo)
- prototip/ – ч/б прототипы до вёрстки (агент site-prototype)
- Сборка: npm install && npm run build → dist/
- Деплой: dist/ → claude-vps:/var/www/vitrina (Caddy, тест-адрес vitrina.132-243-114-150.sslip.io до перевода DNS)
- Форма заявки – тестовая (решение владельца 28.11); при бое – приёмник + robots Allow + site в astro.config
