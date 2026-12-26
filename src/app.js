import { createServer } from 'node:http';
import { readPost } from './validation.js';

export function createApp(posts) {
  return createServer(async (req, res) => {
    function send(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
    }
    const missing = () => send(404, { errors: ['Post not found'] });
    try {
      const { pathname, searchParams } = new URL(req.url, 'http://localhost');
      const route = pathname.match(/^\/posts(?:\/(\d+))?\/?$/);
      if (!route) return send(404, { errors: ['Route not found'] });
      const single = route[1] !== undefined;
      const id = Number(route[1]);
      if (single && (!Number.isSafeInteger(id) || id < 1)) return missing();

      const allowed = single ? ['GET', 'PUT', 'DELETE'] : ['GET', 'POST'];
      if (!allowed.includes(req.method)) {
        res.setHeader('Allow', allowed.join(', '));
        return send(405, { errors: ['Method not allowed'] });
      }
      if (req.method === 'GET') {
        if (!single) return send(200, posts.list(searchParams.get('term') ?? ''));
        const post = posts.get(id);
        return post ? send(200, post) : missing();
      }
      if (req.method === 'DELETE') {
        if (!posts.delete(id)) return missing();
        res.writeHead(204);
        return res.end();
      }

      if (single && !posts.get(id)) return missing();
      const { value, errors } = await readPost(req);
      if (errors) return send(400, { errors });
      if (req.method === 'POST') {
        const post = posts.create(value);
        res.setHeader('Location', '/posts/' + post.id);
        return send(201, post);
      }
      const post = posts.update(id, value);
      return post ? send(200, post) : missing();
    } catch (error) {
      console.error(error);
      if (!res.headersSent) send(500, { errors: ['Internal server error'] });
    }
  });
}
