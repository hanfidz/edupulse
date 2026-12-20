import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';
import { generateId } from '../lib/crypto';

const locker = new Hono<{ Bindings: Env; Variables: AppVariables }>();
locker.use('*', requireAuth);

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_CATEGORIES = [
  'Academic Documents',
  'Lecture Notes',
  'Assignments',
  'Examination Materials',
  'Certificates',
  'Personal Documents',
];

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'file';
}

// --- Folders ---
locker.get('/folders', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare(
    `SELECT f.*, (SELECT COUNT(*) FROM locker_files lf WHERE lf.folder_id = f.id AND lf.user_id = f.user_id) as file_count
     FROM locker_folders f
     WHERE f.user_id = ?
     ORDER BY f.name ASC`
  )
    .bind(user.id)
    .all();

  return c.json({ folders: rows.results });
});

locker.post('/folders', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{ name?: string; category?: string }>();
  const name = (body.name ?? '').trim();
  if (!name) return c.json({ error: 'Folder name is required.' }, 400);

  const category = ALLOWED_CATEGORIES.includes(body.category ?? '')
    ? body.category!
    : 'Academic Documents';

  const id = generateId();
  await c.env.DB.prepare(
    'INSERT INTO locker_folders (id, user_id, name, category) VALUES (?, ?, ?, ?)'
  )
    .bind(id, user.id, name, category)
    .run();

  return c.json({ id, message: 'Folder created' }, 201);
});

locker.put('/folders/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{ name?: string; category?: string }>();
  const name = (body.name ?? '').trim();
  if (!name) return c.json({ error: 'Folder name is required.' }, 400);

  const category = ALLOWED_CATEGORIES.includes(body.category ?? '')
    ? body.category!
    : 'Academic Documents';

  const res = await c.env.DB.prepare(
    "UPDATE locker_folders SET name = ?, category = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
  )
    .bind(name, category, id, user.id)
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'Folder not found.' }, 404);
  return c.json({ message: 'Folder updated' });
});

locker.delete('/folders/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  // Unlink files from deleted folder rather than deleting student files silently
  await c.env.DB.prepare('UPDATE locker_files SET folder_id = NULL WHERE folder_id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  const res = await c.env.DB.prepare('DELETE FROM locker_folders WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Folder not found.' }, 404);
  return c.json({ message: 'Folder deleted' });
});

// --- Files ---
locker.get('/files', async (c) => {
  const user = c.get('user');
  const folderId = c.req.query('folder_id');
  const category = c.req.query('category');
  const search = (c.req.query('search') ?? '').trim().toLowerCase();
  const sort = c.req.query('sort') ?? 'newest';

  let query = `SELECT f.*, fo.name as folder_name
               FROM locker_files f
               LEFT JOIN locker_folders fo ON fo.id = f.folder_id
               WHERE f.user_id = ?`;
  const params: string[] = [user.id];

  if (folderId === 'unfiled') {
    query += ' AND f.folder_id IS NULL';
  } else if (folderId) {
    query += ' AND f.folder_id = ?';
    params.push(folderId);
  }
  if (category && ALLOWED_CATEGORIES.includes(category)) {
    query += ' AND f.category = ?';
    params.push(category);
  }
  if (search) {
    query += ' AND (LOWER(f.name) LIKE ? OR LOWER(f.original_name) LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  switch (sort) {
    case 'oldest':
      query += ' ORDER BY f.created_at ASC';
      break;
    case 'name':
      query += ' ORDER BY LOWER(f.name) ASC';
      break;
    case 'size':
      query += ' ORDER BY f.size_bytes DESC';
      break;
    default:
      query += ' ORDER BY f.created_at DESC';
  }

  const rows = await c.env.DB.prepare(query).bind(...params).all();
  return c.json({ files: rows.results });
});

locker.post('/files', async (c) => {
  const user = c.get('user');
  if (!c.env.LOCKER) {
    return c.json({ error: 'Cloudflare R2 storage binding (LOCKER) is not configured.' }, 500);
  }

  const form = await c.req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return c.json({ error: 'Please select a file to upload.' }, 400);
  }
  if (file.size === 0) {
    return c.json({ error: 'File is empty.' }, 400);
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return c.json({ error: 'File exceeds the 15 MB limit.' }, 400);
  }

  const customName = (typeof form.get('name') === 'string' ? (form.get('name') as string) : '').trim();
  const folderIdRaw = typeof form.get('folder_id') === 'string' ? (form.get('folder_id') as string).trim() : '';
  const categoryRaw = typeof form.get('category') === 'string' ? (form.get('category') as string).trim() : '';
  const category = ALLOWED_CATEGORIES.includes(categoryRaw) ? categoryRaw : 'Academic Documents';

  // Verify folder ownership if provided
  let folderId: string | null = null;
  if (folderIdRaw) {
    const folder = await c.env.DB.prepare('SELECT id FROM locker_folders WHERE id = ? AND user_id = ?')
      .bind(folderIdRaw, user.id)
      .first<{ id: string }>();
    if (!folder) return c.json({ error: 'Selected folder not found.' }, 404);
    folderId = folder.id;
  }

  const id = generateId();
  const safeName = sanitizeFilename(file.name);
  const r2Key = `${user.id}/${id}/${safeName}`;
  const mimeType = file.type || 'application/octet-stream';

  await c.env.LOCKER.put(r2Key, await file.arrayBuffer(), {
    httpMetadata: {
      contentType: mimeType,
    },
    customMetadata: {
      userId: user.id,
      originalName: file.name,
    },
  });

  await c.env.DB.prepare(
    `INSERT INTO locker_files (id, user_id, folder_id, name, original_name, category, mime_type, size_bytes, r2_key)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, user.id, folderId, customName || file.name, file.name, category, mimeType, file.size, r2Key)
    .run();

  return c.json({ id, message: 'File uploaded successfully' }, 201);
});

locker.get('/files/:id/download', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const inline = c.req.query('preview') === '1';

  const row = await c.env.DB.prepare('SELECT * FROM locker_files WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<{
      name: string;
      original_name: string;
      mime_type: string;
      r2_key: string;
    }>();

  if (!row) return c.json({ error: 'File not found.' }, 404);

  const object = await c.env.LOCKER.get(row.r2_key);
  if (!object) return c.json({ error: 'Stored file missing in R2.' }, 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('Content-Type', row.mime_type || 'application/octet-stream');
  const disposition = inline ? 'inline' : 'attachment';
  headers.set('Content-Disposition', `${disposition}; filename="${sanitizeFilename(row.name)}"`);
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(object.body, { headers });
});

locker.put('/files/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{ name?: string; folder_id?: string | null; category?: string }>();

  const name = (body.name ?? '').trim();
  if (!name) return c.json({ error: 'File name is required.' }, 400);

  const category = ALLOWED_CATEGORIES.includes(body.category ?? '')
    ? body.category!
    : 'Academic Documents';

  let folderId: string | null = null;
  if (body.folder_id) {
    const folder = await c.env.DB.prepare('SELECT id FROM locker_folders WHERE id = ? AND user_id = ?')
      .bind(body.folder_id, user.id)
      .first<{ id: string }>();
    if (!folder) return c.json({ error: 'Selected folder not found.' }, 404);
    folderId = folder.id;
  }

  const res = await c.env.DB.prepare(
    "UPDATE locker_files SET name = ?, folder_id = ?, category = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
  )
    .bind(name, folderId, category, id, user.id)
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'File not found.' }, 404);
  return c.json({ message: 'File updated' });
});

locker.delete('/files/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');

  const row = await c.env.DB.prepare('SELECT r2_key FROM locker_files WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<{ r2_key: string }>();

  if (!row) return c.json({ error: 'File not found.' }, 404);

  if (c.env.LOCKER) {
    await c.env.LOCKER.delete(row.r2_key);
  }
  await c.env.DB.prepare('DELETE FROM locker_files WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();

  return c.json({ message: 'File deleted' });
});

export default locker;
