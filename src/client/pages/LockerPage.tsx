import React, { useEffect, useState } from 'react';
import {
  FolderPlus,
  Folder,
  Upload,
  Download,
  Eye,
  Trash2,
  Pencil,
  FileText,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { EmptyState } from '../components/ui';

interface LockerFolder {
  id: string;
  name: string;
  category: string;
  file_count: number;
}

interface LockerFile {
  id: string;
  folder_id: string | null;
  folder_name?: string;
  name: string;
  original_name: string;
  category: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

const CATEGORIES = [
  'Academic Documents',
  'Lecture Notes',
  'Assignments',
  'Examination Materials',
  'Certificates',
  'Personal Documents',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function LockerPage() {
  const [folders, setFolders] = useState<LockerFolder[]>([]);
  const [files, setFiles] = useState<LockerFile[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');

  // Folder form
  const [folderName, setFolderName] = useState('');
  const [folderCategory, setFolderCategory] = useState('Academic Documents');

  // Upload form
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadName, setUploadName] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Academic Documents');
  const [uploadFolderId, setUploadFolderId] = useState('');
  const [uploading, setUploading] = useState(false);

  // Preview modal
  const [previewFile, setPreviewFile] = useState<LockerFile | null>(null);

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadFolders = async () => {
    const res = await apiFetch<{ folders: LockerFolder[] }>('/api/locker/folders');
    setFolders(res.folders);
  };

  const loadFiles = async () => {
    const params = new URLSearchParams();
    if (selectedFolder) params.set('folder_id', selectedFolder);
    if (categoryFilter) params.set('category', categoryFilter);
    if (search.trim()) params.set('search', search.trim());
    if (sort) params.set('sort', sort);
    const res = await apiFetch<{ files: LockerFile[] }>(`/api/locker/files?${params.toString()}`);
    setFiles(res.files);
  };

  useEffect(() => {
    loadFolders().catch(() => {});
  }, []);

  useEffect(() => {
    loadFiles().catch(() => {});
  }, [selectedFolder, categoryFilter, search, sort]);

  const createFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/locker/folders', {
        method: 'POST',
        body: JSON.stringify({ name: folderName, category: folderCategory }),
      });
      setFolderName('');
      setMsg('Folder created.');
      loadFolders();
    } catch (error) {
      setErr((error as Error).message);
    }
  };

  const renameFolder = async (f: LockerFolder) => {
    const next = window.prompt('Rename folder:', f.name);
    if (!next || !next.trim()) return;
    await apiFetch(`/api/locker/folders/${f.id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: next.trim(), category: f.category }),
    });
    loadFolders();
    loadFiles();
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setErr('Please choose a file to upload.');
      return;
    }
    setUploading(true);
    setErr('');
    setMsg('');
    try {
      const form = new FormData();
      form.append('file', uploadFile);
      if (uploadName.trim()) form.append('name', uploadName.trim());
      form.append('category', uploadCategory);
      if (uploadFolderId) form.append('folder_id', uploadFolderId);

      const res = await fetch('/api/locker/files', {
        method: 'POST',
        credentials: 'include',
        body: form,
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Upload failed.');

      setUploadFile(null);
      setUploadName('');
      setMsg('File uploaded to your private locker.');
      loadFolders();
      loadFiles();
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const renameFile = async (file: LockerFile) => {
    const next = window.prompt('Rename file:', file.name);
    if (!next || !next.trim()) return;
    await apiFetch(`/api/locker/files/${file.id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: next.trim(), folder_id: file.folder_id, category: file.category }),
    });
    loadFiles();
  };

  const deleteFile = async (file: LockerFile) => {
    if (!window.confirm(`Delete "${file.name}" permanently?`)) return;
    await apiFetch(`/api/locker/files/${file.id}`, { method: 'DELETE' });
    setMsg('File deleted.');
    loadFolders();
    loadFiles();
  };

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">Digital Student Locker</h1>
          <p className="page-subtitle">Private Cloudflare R2 storage for your academic and personal documents (max 15 MB per file).</p>
        </div>
      </div>

      {err && <div className="alert alert-error">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {/* Preview Modal */}
      {previewFile && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1rem',
          }}
        >
          <div className="card" style={{ maxWidth: 860, width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div className="card-title" style={{ marginBottom: 0 }}>
              <span>{previewFile.name}</span>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <a className="btn btn-secondary btn-sm" href={`/api/locker/files/${previewFile.id}/download`}>
                  <Download size={14} /> Download
                </a>
                <button className="btn btn-outline btn-sm" onClick={() => setPreviewFile(null)}>
                  <X size={14} />
                </button>
              </div>
            </div>
            <div style={{ flex: 1, overflow: 'auto', minHeight: 320, borderRadius: 8, background: 'var(--bg-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {previewFile.mime_type.startsWith('image/') ? (
                <img
                  src={`/api/locker/files/${previewFile.id}/download?preview=1`}
                  alt={previewFile.name}
                  style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
                />
              ) : previewFile.mime_type === 'application/pdf' || previewFile.mime_type.startsWith('text/') ? (
                <iframe
                  src={`/api/locker/files/${previewFile.id}/download?preview=1`}
                  title={previewFile.name}
                  style={{ width: '100%', height: '65vh', border: 'none' }}
                />
              ) : (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <FileText size={36} style={{ marginBottom: '0.5rem' }} />
                  <div>Inline preview is not available for this file type. Use Download to open it.</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Upload & New Folder */}
      <div className="grid grid-2" style={{ marginBottom: '1.5rem', alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Upload size={17} color="var(--teal)" /> Upload Document
            </span>
          </h2>
          <form onSubmit={handleUpload}>
            <div className="form-group">
              <label className="form-label">Select File</label>
              <input
                type="file"
                className="form-input"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setUploadFile(f);
                  if (f && !uploadName) setUploadName(f.name);
                }}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Display Name (Optional)</label>
              <input className="form-input" value={uploadName} onChange={(e) => setUploadName(e.target.value)} placeholder="e.g. CSC2103 Lecture Notes Week 1" />
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value)}>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Folder (Optional)</label>
                <select className="form-select" value={uploadFolderId} onChange={(e) => setUploadFolderId(e.target.value)}>
                  <option value="">No folder</option>
                  {folders.map((fo) => <option key={fo.id} value={fo.id}>{fo.name}</option>)}
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={uploading}>
              <Upload size={15} /> {uploading ? 'Uploading...' : 'Upload to Locker'}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <FolderPlus size={17} color="var(--teal)" /> Folders
            </span>
          </h2>
          <form onSubmit={createFolder} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <input
              className="form-input"
              style={{ flex: 1, minWidth: 140 }}
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              placeholder="e.g. Semester 1 Notes"
              required
            />
            <select className="form-select" style={{ width: 'auto' }} value={folderCategory} onChange={(e) => setFolderCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <button type="submit" className="btn btn-secondary btn-sm">Create</button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <button
              type="button"
              className={`btn btn-sm ${selectedFolder === '' ? 'btn-primary' : 'btn-outline'}`}
              style={{ justifyContent: 'space-between' }}
              onClick={() => setSelectedFolder('')}
            >
              <span>All Files</span>
            </button>
            {folders.map((fo) => (
              <div key={fo.id} style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${selectedFolder === fo.id ? 'btn-primary' : 'btn-outline'}`}
                  style={{ flex: 1, justifyContent: 'space-between' }}
                  onClick={() => setSelectedFolder(fo.id)}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Folder size={14} /> {fo.name}
                  </span>
                  <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>{fo.file_count}</span>
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => renameFolder(fo)} aria-label="Rename folder">
                  <Pencil size={13} />
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={async () => {
                    if (!window.confirm(`Delete folder "${fo.name}"? Files inside will remain unfiled.`)) return;
                    await apiFetch(`/api/locker/folders/${fo.id}`, { method: 'DELETE' });
                    if (selectedFolder === fo.id) setSelectedFolder('');
                    loadFolders();
                    loadFiles();
                  }}
                  aria-label="Delete folder"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Files Table */}
      <div className="card">
        <div className="card-title" style={{ flexWrap: 'wrap' }}>
          <span>Stored Files ({files.length})</span>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              className="form-input"
              style={{ width: 200 }}
              placeholder="Search files..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="form-select" style={{ width: 'auto' }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select className="form-select" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="name">Name (A–Z)</option>
              <option value="size">Largest</option>
            </select>
          </div>
        </div>

        {files.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Your locker is empty"
            description="Upload lecture notes, assignments, certificates, or personal documents to keep them safe."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Folder</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {files.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{f.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{f.mime_type}</div>
                    </td>
                    <td><span className="badge badge-sky">{f.category}</span></td>
                    <td>{f.folder_name || '—'}</td>
                    <td>{formatBytes(f.size_bytes)}</td>
                    <td>{f.created_at.slice(0, 10)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.3rem' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => setPreviewFile(f)} title="Preview">
                          <Eye size={14} />
                        </button>
                        <a className="btn btn-outline btn-sm" href={`/api/locker/files/${f.id}/download`} title="Download">
                          <Download size={14} />
                        </a>
                        <button className="btn btn-outline btn-sm" onClick={() => renameFile(f)} title="Rename">
                          <Pencil size={14} />
                        </button>
                        <button className="btn btn-outline btn-sm" onClick={() => deleteFile(f)} title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
