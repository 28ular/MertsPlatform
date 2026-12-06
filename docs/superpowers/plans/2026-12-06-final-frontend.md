# Финальный этап MertsPlatform — план реализации

**Цель:** выполнить пользовательское ТЗ финального этапа: auth swap, рейтинг групп, магазин, инвентарь и рамки.
**Архитектура:** существующие React Router, React Query, Zustand и CSS Modules. Общие Avatar и показатели пользователя; операции магазина сохраняют requestId до подтверждённого результата.
**Ограничения:** backend не изменять; DESIGN.md не использовать; Arial, #0B1220/#111827, родные градиенты и фиолетовые акценты; без новых зависимостей.

## Задачи
- [x] Auth: Login.jsx и login.module.scss — общий постоянный layout для /auth, /login и /register; форма слева/справа, виньетка с двумя слоями crossfade и портретом/монограммой. Видео не размонтируется при смене маршрута. На <1024px виньетка сверху. Сохранить TelegramSession и привязку.
- [x] Avatar.jsx и UserIndicators.jsx — все четыре рамки, общий media resolver, баланс-ссылка и доступный щит стрика. Подключить к Header/Profile/Leaderboard/recentAchievers.
- [x] LeaderboardPage — GET /leaderboard и /leaderboard/groups, месяц в URL, пагинация личного рейтинга, состояния загрузки/ошибки/пустоты.
- [x] ShopPage и API — все страницы каталога, фильтры, четыре состояния покупки, native dialog/modal или bottom sheet; expectedPriceCoins + устойчивый requestId; серверный баланс и обновление профиля/остатков/заказов.
- [x] Profile — выбор купленной рамки, живое превью, PATCH activeAvatarFrame и обновление общего кэша. achievements/:id — канонический маршрут и recentAchievers с Avatar.
- [x] Проверки — lint, build и Playwright 375/390/1440: auth/video identity/crossfade/fallback/TMA, рейтинг, покупка/повтор/ошибки, инвентарь, рамки, 44px, overflow, консоль. Повторить сценарии этапа 2.
- [x] Unslop, Ponytail-review: блокирующих замечаний нет.
- [ ] Коммит и push main с указанным пользователем сообщением; CONTEXT/HANDOFF и отдельный Vault-коммит.

## Особые проверки
- Смена auth-маршрута сохраняет DOM-узел видео и currentTime.
- Таймаут после успешного списания: повторяется тот же UUID, баланс не списывается дважды.
- Сервер изменил цену/остаток: показать ошибку, обновить каталог и не обещать покупку.
- Ошибка загрузки медиа: монограмма/плейсхолдер, без бесконечного повтора URL.
- Ответ /users/me содержит envelope user + корневые balances/stats; рамки и currentMonth читаются из user.

## Результаты проверки
- npm run lint и npm run build — exit 0; предупреждение Vite о JS-чанке >500 kB.
- tests/final.e2e.mjs — PASS 390×844, 1440×900, 375×844: auth/video, группы, покупки/инвентарь, все четыре рамки, 44px и overflow. Основные сценарии без ошибок консоли; отдельные отрицательные проверки намеренно возвращают сетевую ошибку и HTTP 409/500.
- TMA linked/unlinked и повтор покупки с тем же UUID после потери ответа/перезагрузки — PASS.
- tests/tasks.e2e.mjs — PASS 390×844 и 1440×900. Исправлены envelope текущего пользователя в фикстуре и область поиска details, чтобы новые подсказки щита не считались попытками ДЗ.
- При поднятом vite preview: PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/final.e2e.mjs. PREVIEW_URL меняет адрес (по умолчанию http://127.0.0.1:4174); E2E_VIDEO задаёт локальный MP4 для фикстуры (по умолчанию встроенный backend asset, только чтение).
