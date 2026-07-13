# Обязательные TODO

## Блокирующее: lock-файл зависимостей

- [ ] При стабильном доступе к npm registry выполнить `pnpm install` с pnpm `11.7.0`.
- [ ] Проверить и закоммитить созданный `pnpm-lock.yaml`.
- [ ] После появления lock-файла вернуть в Dockerfile `pnpm install --frozen-lockfile` и копирование `pnpm-lock.yaml`.
- [ ] Не использовать npm и не создавать `package-lock.json`.

## Отложенная проверка Docker

- [ ] Выполнить `docker compose config`.
- [ ] Выполнить `docker compose build` и убедиться, что собирается один image для процессов `bot` и `worker`.
- [ ] Запустить PostgreSQL и migration service, затем проверить отдельный запуск `bot` и `worker`.
