// Витрина AI Завода (сеокентзавод.рф): статический сайт, ЧПУ со слэшем.
// site – тестовый адрес до перевода DNS; при бое сменить на https://xn--80aegbamtybgbg2atc.xn--p1ai/
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://vitrina.132-243-114-150.sslip.io',
  trailingSlash: 'always',
  build: { format: 'directory' },
  compressHTML: true
});
