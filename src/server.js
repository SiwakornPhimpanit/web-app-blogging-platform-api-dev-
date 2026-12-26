import { createApp } from './app.js';
import { openPosts } from './posts.js';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';

mkdirSync(new URL('../data/', import.meta.url), { recursive: true });
const posts = openPosts(fileURLToPath(new URL('../data/blog.db', import.meta.url)));
const port = Number(process.env.PORT ?? 3000);
const server = createApp(posts);
server.listen(port, '127.0.0.1', () => {
  console.log('Blog API ready at http://127.0.0.1:' + port + '/posts');
});
server.on('close', () => posts.close());
process.on('SIGINT', () => server.close());
