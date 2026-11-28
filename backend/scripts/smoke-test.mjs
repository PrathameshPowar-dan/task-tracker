// Automated smoke test for the whole API. Needs Node 18+ and the server running.
// Usage:  node scripts/smoke-test.mjs        (or: npm run test:api)
// Optional: API_URL=https://your-deployed-api.com node scripts/smoke-test.mjs
// Self-contained: it creates its own throwaway users and tasks, so it does not depend on seed data.

const BASE = process.env.API_URL || 'http://localhost:4000';
const stamp = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let passed = 0;
const failures = [];

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}

function check(name, ok, detail = '') {
  if (ok) {
    passed++;
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
  } else {
    failures.push(`${name} ${detail}`);
    console.log(`  \x1b[31m✗\x1b[0m ${name} ${detail}`);
  }
}

// Calls an endpoint, asserts the status, returns the response.
async function expect(name, status, method, path, opts) {
  const r = await call(method, path, opts);
  check(name, r.status === status, `(expected ${status}, got ${r.status}: ${JSON.stringify(r.data)?.slice(0, 200)})`);
  return r;
}

const section = (t) => console.log(`\n\x1b[1m${t}\x1b[0m`);

async function main() {
  console.log(`Testing ${BASE}`);

  section('Health');
  await expect('GET /health', 200, 'GET', '/health');

  section('Auth');
  const emailA = `smoke-a-${stamp}@example.com`;
  const emailB = `smoke-b-${stamp}@example.com`;
  const pw = 'Test@1234';

  const signupA = await expect('signup user A', 201, 'POST', '/api/auth/signup', { body: { name: 'Smoke A', email: emailA, password: pw } });
  check('signup returns token and no password hash', !!signupA.data?.token && !JSON.stringify(signupA.data).includes('passwordHash'));
  await expect('duplicate signup -> 409', 409, 'POST', '/api/auth/signup', { body: { name: 'Smoke A', email: emailA, password: pw } });
  await expect('signup short password -> 400', 400, 'POST', '/api/auth/signup', { body: { name: 'X', email: 'x@example.com', password: '123' } });
  const loginA = await expect('login user A', 200, 'POST', '/api/auth/login', { body: { email: emailA, password: pw } });
  await expect('login wrong password -> 401', 401, 'POST', '/api/auth/login', { body: { email: emailA, password: 'nope-nope' } });
  const tokenA = loginA.data?.token;
  const me = await expect('GET /auth/me', 200, 'GET', '/api/auth/me', { token: tokenA });
  check('me returns correct email', me.data?.user?.email === emailA);
  await expect('no token -> 401', 401, 'GET', '/api/tasks');
  await expect('garbage token -> 401', 401, 'GET', '/api/tasks', { token: 'garbage' });

  const signupB = await expect('signup user B', 201, 'POST', '/api/auth/signup', { body: { name: 'Smoke B', email: emailB, password: pw } });
  const tokenB = signupB.data?.token;

  section('Tasks');
  const c1 = await expect('create task 1', 201, 'POST', '/api/tasks', { token: tokenA, body: { title: 'Smoke task 1', description: 'first' } });
  const c2 = await expect('create task 2', 201, 'POST', '/api/tasks', { token: tokenA, body: { title: 'Smoke task 2' } });
  const t1 = c1.data?.task?.id;
  const t2 = c2.data?.task?.id;
  check('new task defaults to PENDING', c1.data?.task?.status === 'PENDING');
  await expect('create task empty title -> 400', 400, 'POST', '/api/tasks', { token: tokenA, body: { title: '' } });
  const list = await expect('list tasks', 200, 'GET', '/api/tasks', { token: tokenA });
  check('list has both tasks with totalSeconds 0', list.data?.tasks?.length === 2 && list.data.tasks.every((t) => t.totalSeconds === 0));
  const filtered = await expect('filter ?status=PENDING', 200, 'GET', '/api/tasks?status=PENDING', { token: tokenA });
  check('filter returns only PENDING', filtered.data?.tasks?.every((t) => t.status === 'PENDING'));
  await expect('filter invalid status -> 400', 400, 'GET', '/api/tasks?status=WRONG', { token: tokenA });
  await expect('get task', 200, 'GET', `/api/tasks/${t1}`, { token: tokenA });
  const upd = await expect('update title', 200, 'PATCH', `/api/tasks/${t1}`, { token: tokenA, body: { title: 'Smoke task 1 (edited)' } });
  check('title was updated', upd.data?.task?.title === 'Smoke task 1 (edited)');
  await expect('update invalid status -> 400', 400, 'PATCH', `/api/tasks/${t1}`, { token: tokenA, body: { status: 'WRONG' } });
  await expect('update empty body -> 400', 400, 'PATCH', `/api/tasks/${t1}`, { token: tokenA, body: {} });

  section('AI enhance');
  const ai = await expect('enhance', 200, 'POST', '/api/tasks/enhance', { token: tokenA, body: { input: 'follow up with designer' } });
  check(`returns a suggestion (source: ${ai.data?.suggestion?.source})`, !!ai.data?.suggestion?.title);
  await expect('enhance empty input -> 400', 400, 'POST', '/api/tasks/enhance', { token: tokenA, body: { input: '' } });

  section('Time tracking');
  await expect('stop with nothing running -> 400', 400, 'POST', '/api/time-logs/stop', { token: tokenA });
  await expect('start timer on task 1', 201, 'POST', '/api/time-logs/start', { token: tokenA, body: { taskId: t1 } });
  const g1 = await expect('get task 1 after start', 200, 'GET', `/api/tasks/${t1}`, { token: tokenA });
  check('task 1 is IN_PROGRESS', g1.data?.task?.status === 'IN_PROGRESS');
  const act1 = await expect('active timer', 200, 'GET', '/api/time-logs/active', { token: tokenA });
  check('active timer is task 1', act1.data?.timeLog?.taskId === t1);
  await sleep(1500);
  await expect('start timer on task 2 (auto-stops task 1)', 201, 'POST', '/api/time-logs/start', { token: tokenA, body: { taskId: t2 } });
  const act2 = await expect('active timer again', 200, 'GET', '/api/time-logs/active', { token: tokenA });
  check('only task 2 is running now', act2.data?.timeLog?.taskId === t2);
  const logs1 = await expect('logs for task 1', 200, 'GET', `/api/time-logs?taskId=${t1}`, { token: tokenA });
  check('task 1 log was closed with duration >= 1s', logs1.data?.timeLogs?.[0]?.endTime && logs1.data.timeLogs[0].durationSeconds >= 1);
  await sleep(1200);
  const stop = await expect('stop timer', 200, 'POST', '/api/time-logs/stop', { token: tokenA });
  check('stopped log has duration', stop.data?.timeLog?.durationSeconds >= 1);
  await expect('stop again -> 400', 400, 'POST', '/api/time-logs/stop', { token: tokenA });
  const allLogs = await expect('list all logs', 200, 'GET', '/api/time-logs', { token: tokenA });
  check('2 logs recorded, none running', allLogs.data?.timeLogs?.length === 2 && allLogs.data.timeLogs.every((l) => l.endTime));
  const afterList = await expect('list tasks after tracking', 200, 'GET', '/api/tasks', { token: tokenA });
  const task1Row = afterList.data?.tasks?.find((t) => t.id === t1);
  check('task 1 totalSeconds >= 1 and not running', task1Row?.totalSeconds >= 1 && task1Row?.activeStartTime === null);

  section('Daily summary');
  const now = Date.now();
  const from = new Date(now - 3600_000).toISOString();
  const to = new Date(now + 3600_000).toISOString();
  const sum = await expect('summary with range', 200, 'GET', `/api/summary/daily?from=${from}&to=${to}`, { token: tokenA });
  check('total >= 2s and 2 tasks worked on', sum.data?.summary?.totalSeconds >= 2 && sum.data?.summary?.tasksWorkedOn?.length === 2);
  check('open tasks listed', sum.data?.summary?.openTasks?.length === 2);
  await expect('summary default day', 200, 'GET', '/api/summary/daily', { token: tokenA });
  await expect('summary only "from" -> 400', 400, 'GET', `/api/summary/daily?from=${from}`, { token: tokenA });

  section('Data isolation (user B must not touch user A)');
  const bList = await expect('B lists tasks', 200, 'GET', '/api/tasks', { token: tokenB });
  check('B sees none of A tasks', bList.data?.tasks?.length === 0);
  await expect('B gets A task -> 404', 404, 'GET', `/api/tasks/${t1}`, { token: tokenB });
  await expect('B edits A task -> 404', 404, 'PATCH', `/api/tasks/${t1}`, { token: tokenB, body: { title: 'hacked' } });
  await expect('B deletes A task -> 404', 404, 'DELETE', `/api/tasks/${t1}`, { token: tokenB });
  await expect('B starts timer on A task -> 404', 404, 'POST', '/api/time-logs/start', { token: tokenB, body: { taskId: t1 } });
  const bLogs = await expect('B lists time logs', 200, 'GET', '/api/time-logs', { token: tokenB });
  check('B sees none of A logs', bLogs.data?.timeLogs?.length === 0);
  const bSum = await expect('B summary', 200, 'GET', `/api/summary/daily?from=${from}&to=${to}`, { token: tokenB });
  check('B summary is empty', bSum.data?.summary?.totalSeconds === 0 && bSum.data?.summary?.tasksWorkedOn?.length === 0);

  section('Completing tasks');
  await expect('start timer on task 2', 201, 'POST', '/api/time-logs/start', { token: tokenA, body: { taskId: t2 } });
  const done = await expect('mark task 2 COMPLETED', 200, 'PATCH', `/api/tasks/${t2}`, { token: tokenA, body: { status: 'COMPLETED' } });
  check('completedAt is set', !!done.data?.task?.completedAt);
  const actAfter = await expect('active timer after completing', 200, 'GET', '/api/time-logs/active', { token: tokenA });
  check('completing the task stopped its timer', actAfter.data?.timeLog === null);
  await expect('start timer on completed task -> 409', 409, 'POST', '/api/time-logs/start', { token: tokenA, body: { taskId: t2 } });
  const sum2 = await expect('summary after completion', 200, 'GET', `/api/summary/daily?from=${from}&to=${to}`, { token: tokenA });
  check('completed task appears in summary', sum2.data?.summary?.completedTasks?.some((t) => t.id === t2));
  const reopen = await expect('reopen task 2 (PENDING)', 200, 'PATCH', `/api/tasks/${t2}`, { token: tokenA, body: { status: 'PENDING' } });
  check('completedAt cleared on reopen', reopen.data?.task?.completedAt === null);

  section('Delete + cleanup behaviour');
  await expect('delete task 1', 204, 'DELETE', `/api/tasks/${t1}`, { token: tokenA });
  await expect('get deleted task -> 404', 404, 'GET', `/api/tasks/${t1}`, { token: tokenA });
  const orphan = await expect('logs of deleted task', 200, 'GET', `/api/time-logs?taskId=${t1}`, { token: tokenA });
  check('time logs were deleted with the task (cascade)', orphan.data?.timeLogs?.length === 0);

  section('Misc');
  await expect('unknown route -> 404', 404, 'GET', '/api/nope', { token: tokenA });
  await expect('logout -> 204', 204, 'POST', '/api/auth/logout', { token: tokenA });

  console.log('\n' + '-'.repeat(50));
  console.log(`\x1b[32m${passed} passed\x1b[0m, \x1b[${failures.length ? '31' : '32'}m${failures.length} failed\x1b[0m`);
  if (failures.length) {
    console.log('\nFailures:');
    failures.forEach((f) => console.log(' - ' + f));
    process.exit(1);
  }
  console.log(`(test users smoke-*-${stamp}@example.com remain in the DB; delete them in Prisma Studio if you like)`);
}

main().catch((e) => {
  console.error('\nCould not run tests. Is the server running at', BASE, '?\n', e.message);
  process.exit(1);
});
