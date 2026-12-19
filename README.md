# ConfHub — лабораторная работа № 3

ConfHub показывает конференции, программу и спикеров из учебного REST API. «Моё расписание» и «Избранное» общие для веб-приложения, мобильного клиента и Swagger.

## Запуск

В проекте использован Node.js 26. Зависимости устанавливаются через npm.

```bash
npm ci
npm run dev
```

Откройте адрес из терминала, обычно `http://localhost:5173`. Vite перенаправляет `/api/labs/confhub/*` на учебный backend. Адрес прокси и базовый URL клиента заданы в `.env`. Для другой среды задайте `CONFHUB_PROXY_TARGET` и `VITE_API_BASE_URL` в `.env.local`.

```bash
npm test
npm run lint
npm run build
npm run preview
```

При публикации `dist` настройте на хостинге проксирование `/api/labs/confhub/*` и выдачу `index.html` для вложенных маршрутов приложения. Для локальной проверки сборки обе настройки уже есть в Vite.

## Маршруты

| Адрес | Экран |
| --- | --- |
| `/`, `/conferences` | Конференции |
| `/conferences/:conferenceId` | Конференция, треки, залы и спикеры |
| `/conferences/:conferenceId/schedule` | Программа выбранной конференции |
| `/schedule` | Программа первой конференции |
| `/talks/:talkId` | Доклад |
| `/speakers/:speakerId` | Спикер и его доклады |
| `/my-schedule` | Моё расписание |
| `/favorites` | Избранное |

Пример фильтра: `/conferences/1/schedule?day=1&track=backend&search=PostgreSQL`. Прямые ссылки используют числовые ID из API, например `/talks/3` и `/speakers/3`.

В [отчёте по ЛР3](REPORT-LAB-3.md) описаны архитектура, проверки и сценарии защиты. [Описание ЛР2](ОПИСАНИЕ.txt) относится к предыдущей версии проекта.
