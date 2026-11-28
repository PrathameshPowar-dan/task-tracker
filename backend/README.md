# Backend

Optional hardening migration (guarantees one running timer per user even under double-clicks):

```bash
npx prisma migrate dev --create-only --name one_active_timer
# then add to the generated migration.sql:
# CREATE UNIQUE INDEX "one_active_timer_per_user" ON "TimeLog"("userId") WHERE "endTime" IS NULL;
npx prisma migrate dev
```
