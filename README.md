# Your Energy

Курсова робота з дисципліни «Основи веб-розробки (JavaScript)». Застосунок для пошуку вправ, перегляду техніки виконання та збереження улюблених вправ. Побудований на репозиторії-шаблоні GoIT (Vite Vanilla JS).

## Запуск

Встановіть Node.js 22 або новішу LTS-версію, потім:

```bash
npm ci
npm run dev
```

Відкрити адресу з термінала (зазвичай http://localhost:5173/your-energy/).
Збірка: `npm run build`. Перевірка production-збірки: `npm run preview`.

## Можливості

- адаптивна верстка (mobile, tablet, desktop), локальні шрифти DM Sans, modern-normalize;
- каталог фільтрів Muscles / Body parts / Equipment, пошук, пагінація та обробка помилок;
- цитата дня, кешована протягом дня, з API;
- картка вправи з GIF, описом, рейтингом, обладнанням та спаленими калоріями;
- Favorites у localStorage; додавання та видалення зберігається між сеансами;
- рейтинг вправи через PATCH, підписка через POST, валідація форм;
- адаптивний хедер та модальні вікна з кнопками закриття й Escape.

API: https://your-energy.b.goit.study/api-docs/#/

## Перевірка

`npm run build` — успішно.
`python tests/api_read.py` — реальні GET-запити GoIT: цитата, усі три категорії, вправи й деталі.
`python tests/smoke.py` — локальна Chromium-перевірка за допомогою Playwright з тестовими відповідями API (в тому числі PATCH і POST, без відправлення реального рейтингу або підписки). Перед запуском тестів запустіть `npm run preview -- --port 4173`. За потреби змінні TEST_BASE і CHROMIUM_PATH визначають адресу та шлях до Chromium.

## GitHub Pages

Workflow `.github/workflows/deploy.yml` підготовлений для main → gh-pages.
Опубліковано на [GitHub Pages](https://kb509281-creator.github.io/your-energy/) із гілки gh-pages / root. Повторний push у main запускає автоматичну збірку.
Локальна перевірка HTML-Validate обох сторінок пройдена. Зовнішня перевірка W3C не повернула машинозчитуваний результат, PageSpeed Insights повернув HTTP 429; оцінки 90+ не підтверджено. Точну відповідність Figma та code review викладачем потрібно перевірити окремо.

## Файли

- `src/partials/` — компоненти сторінок;
- `src/css/styles.css` — стилі;
- `src/images/` — оптимізовані WebP (1x/2x);
- `src/main.js` — інтеграція з API, стан, UI, favorites;
- `src/index.html`, `src/favorites.html` — сторінки;
- `tests/` — автоматизовані перевірки.
