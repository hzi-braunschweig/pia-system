# PIA

Monorepo of PIA services (`psa.service.*`), libraries (`psa.lib.*`), and apps (`psa.app.*`).

## Conventions

### Comments

Write only comments that increase maintainability — on public methods / module exports
and on non-obvious code blocks. A comment describes the current state and purpose. It
must be change-independent: do not describe what the code was before, why it was
changed, or how it relates to a previous version. Keep them short.

### Persistence & repositories

- TypeORM is the way to access the database. `pg-promise` and other direct DB
  access (e.g. `postgresqlHelper`) are deprecated.
- TypeORM entities (camelCase) are the go-to model. snake_case attribute models
  (`DbStudy`, etc.) are deprecated.
- Repository methods return entities. Callers that still need a deprecated
  snake_case model convert at the wire boundary via the repository's static
  `toLegacyModel(entity)`. Keep that mapping in `toLegacyModel` only — one
  type-checked place where a renamed or removed column fails to compile. Do not
  bridge the naming styles with raw SQL and `as`-casts.
- Migrate deprecated access when it is on your path and refactoring it now makes
  sense; do not detour for unrelated rewrites.
