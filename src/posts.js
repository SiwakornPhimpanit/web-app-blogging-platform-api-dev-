import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

function decode(row) {
  return row && { ...row, tags: JSON.parse(row.tags) };
}

export function openPosts(filename) {
  const db = new DatabaseSync(filename);
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const select = db.prepare('SELECT * FROM posts WHERE id = ?');
  const search = db.prepare(`
    SELECT * FROM posts
    WHERE title LIKE ? ESCAPE '!' OR content LIKE ? ESCAPE '!' OR category LIKE ? ESCAPE '!'
    ORDER BY id`);
  const insert = db.prepare(`
    INSERT INTO posts (title, content, category, tags, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?) RETURNING *`);
  const replace = db.prepare(`
    UPDATE posts SET title=?, content=?, category=?, tags=?, updatedAt=?
    WHERE id=? RETURNING *`);
  const remove = db.prepare('DELETE FROM posts WHERE id = ?');

  return {
    list(term) {
      // Only the surrounding % signs act as wildcards.
      const pattern = '%' + term.replace(/[!%_]/g, '!$&') + '%';
      return search.all(pattern, pattern, pattern).map(decode);
    },
    get(id) {
      return decode(select.get(id));
    },
    create({ title, content, category, tags }) {
      const now = new Date().toISOString();
      return decode(insert.get(title, content, category, JSON.stringify(tags), now, now));
    },
    update(id, { title, content, category, tags }) {
      const now = new Date().toISOString();
      return decode(replace.get(title, content, category, JSON.stringify(tags), now, id));
    },
    delete(id) {
      return remove.run(id).changes > 0;
    },
    close() { db.close(); }
  };
}
