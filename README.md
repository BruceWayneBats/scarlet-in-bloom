# Scarlet — Code in full bloom

Портфолио Scarlet с рисуемой на Canvas 2D ASCII-сакурой. Английский и русский интерфейсы, интерактивные лепестки, пауза анимации и поддержка системной настройки уменьшенного движения.

## Локальный запуск

```sh
python3 -m http.server 4173 --directory site
```

Откройте http://localhost:4173/. Сборка и установка пакетов не требуются.

Содержание и ссылки находятся в `site/index.html`, русская локализация — в `site/main.js`. Canvas читает цвета из локального эскиза `site/assets/sakura.jpg` и рисует цветок символами ASCII. Шрифты и их лицензии находятся в `site/assets`.

## Публикация

В Settings → Pages выбирается источник GitHub Actions. После этого изменения в `main` запускают публикацию каталога `site` через `.github/workflows/pages.yml`.
