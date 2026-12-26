import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createApp } from '../src/app.js';
import { openPosts } from '../src/posts.js';

const sample = { title: 'Hello', content: 'กาฬสินธุ์', category: 'Technology', tags: ['Code'] };

async function setup(t) {
  const posts = openPosts(':memory:');
  const server = createApp(posts).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); posts.close(); });
  const base = 'http://127.0.0.1:' + server.address().port + '/posts';
  return async (method, path, status, data) => {
    const res = await fetch(base + path, {
      method, headers: { 'Content-Type': 'application/json' },
      body: typeof data === 'string' ? data : JSON.stringify(data)
    });
    assert.equal(res.status, status);
    if (status === 204) return assert.equal(await res.text(), '');
    const result = await res.json();
    if (status >= 400) assert.ok(result.errors.length);
    return result;
  };
}

test('create, list, read, replace and delete', async t => {
  const call = await setup(t);
  assert.deepEqual(await call('GET', '', 200), []);
  const first = await call('POST', '', 201, sample);
  assert.equal(first.id, 1);
  assert.equal(first.createdAt, first.updatedAt);
  assert.ok(Number.isFinite(Date.parse(first.createdAt)));
  assert.deepEqual(await call('GET', '/1', 200), first);
  const updated = await call('PUT', '/1', 200, { ...sample, title: 'Updated', tags: [] });
  assert.deepEqual(updated, { ...first, title: 'Updated', tags: [], updatedAt: updated.updatedAt });
  assert.ok(updated.updatedAt >= first.updatedAt);
  assert.deepEqual(await call('GET', '', 200), [updated]);
  await call('DELETE', '/1', 204);
  for (const method of ['GET', 'PUT', 'DELETE']) await call(method, '/1', 404);
});

test('invalid input leaves stored data unchanged', async t => {
  const call = await setup(t);
  const first = await call('POST', '', 201, sample);
  for (const data of ['{', null, {}, { ...sample, title: ' ' }, { ...sample, tags: [4] }]) {
    await call('POST', '', 400, data);
    await call('PUT', '/1', 400, data);
  }
  await call('PATCH', '/1', 405);
  assert.deepEqual(await call('GET', '', 200), [first]);
});

test('search title, content and category only', async t => {
  const call = await setup(t);
  const first = await call('POST', '', 201, sample);
  await call('POST', '', 201, { title: 'Other', content: 'Travel', category: 'Food', tags: ['tech'] });
  for (const term of ['ell', 'กาฬ', 'tech']) {
    assert.deepEqual(await call('GET', '?term=' + encodeURIComponent(term), 200), [first]);
  }
  for (const term of ['Code', '%25', '_']) assert.deepEqual(await call('GET', '?term=' + term, 200), []);
});

test('SQLite survives reopening', () => {
  const dir = mkdtempSync(join(tmpdir(), 'blog-'));
  const path = join(dir, 'blog.db');
  const db = openPosts(path);
  const post = db.create(sample);
  db.close();
  const reopened = openPosts(path);
  assert.deepEqual(reopened.get(post.id), post);
  reopened.close();
  rmSync(dir, { recursive: true });
});
