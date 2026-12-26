const hasText = value => typeof value === 'string' && value.trim().length > 0;

export async function readPost(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= 1024 * 1024) chunks.push(chunk);
  }
  if (size > 1024 * 1024) return { errors: ['Body exceeds 1 MiB'] };

  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return { errors: ['Invalid JSON'] };
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Expected a JSON object'] };
  }
  const errors = [];
  for (const key of ['title', 'content', 'category']) {
    if (!hasText(body[key])) errors.push(key + ' must be a non-empty string');
  }
  if (!Array.isArray(body.tags) || !body.tags.every(hasText)) {
    errors.push('tags must be an array of non-empty strings');
  }
  return errors.length ? { errors } : { value: body };
}
