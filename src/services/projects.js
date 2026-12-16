import { db } from './database';
import { copyAsync, deleteAsync, documentDirectory, makeDirectoryAsync } from 'expo-file-system/legacy';
const id = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const now = () => Date.now();
export async function listProjects() { return db().getAllAsync('SELECT * FROM projects ORDER BY pinned DESC, updated_at DESC'); }
export async function getProject(projectId) { return db().getFirstAsync('SELECT * FROM projects WHERE id = ?', projectId); }
export async function createProject(name, language = 'javascript', starter = true) {
  const projectId = id(); const stamp = now();
  await db().runAsync('INSERT INTO projects(id,name,language,created_at,updated_at) VALUES(?,?,?,?,?)', projectId, name.trim() || 'Untitled project', language, stamp, stamp);
  if (starter) {
    const file = language === 'html' ? ['index.html', '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1" />\n    <title>My project</title>\n    <link rel="stylesheet" href="styles.css" />\n  </head>\n  <body>\n    <main><h1>It works.</h1><p>Your next idea starts here.</p></main>\n    <script src="app.js"></script>\n  </body>\n</html>'] : language === 'python' ? ['main.py', 'def main():\n    print("Hello, Plexi Code")\n\nif __name__ == "__main__":\n    main()'] : ['index.js', 'function greet(name) {\n  return `Hello, ${name}`;\n}\n\nconsole.log(greet("Plexi Code"));'];
    await createFile(projectId, file[0], file[1]);
  }
  return projectId;
}
export async function listFiles(projectId) { return db().getAllAsync("SELECT * FROM files WHERE project_id = ? AND kind != 'asset' ORDER BY path COLLATE NOCASE", projectId); }
export async function importMedia(projectId, asset) {
  const safeName = String(asset.name || 'asset').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120) || 'asset';
  const path = `media/${Date.now()}-${safeName}`;
  const directory = `${documentDirectory}plexicode/${projectId}/media/`;
  await makeDirectoryAsync(directory, { intermediates: true });
  const uri = `${directory}${path.split('/').pop()}`;
  await copyAsync({ from: asset.uri, to: uri });
  const fileId = id();
  await db().runAsync('INSERT INTO files(id,project_id,path,kind,content,updated_at) VALUES(?,?,?,?,?,?)', fileId, projectId, path, 'asset', uri, now());
  await db().runAsync('UPDATE projects SET updated_at = ? WHERE id = ?', now(), projectId);
  return fileId;
}
export async function getFile(fileId) { return db().getFirstAsync('SELECT * FROM files WHERE id = ?', fileId); }
export async function createFile(projectId, path, content = '', kind = 'file') {
  const clean = normalizePath(path); const fileId = id();
  await db().runAsync('INSERT INTO files(id,project_id,path,kind,content,updated_at) VALUES(?,?,?,?,?,?)', fileId, projectId, clean, kind, content, now());
  await db().runAsync('UPDATE projects SET updated_at = ? WHERE id = ?', now(), projectId); return fileId;
}
export async function saveFile(fileId, content) {
  const old = await getFile(fileId); if (!old) return;
  if (old.content !== content) await db().runAsync('INSERT INTO revisions(id,file_id,content,created_at) VALUES(?,?,?,?)', id(), fileId, old.content, now());
  await db().runAsync('UPDATE files SET content = ?, updated_at = ? WHERE id = ?', content, now(), fileId);
  await db().runAsync('UPDATE projects SET updated_at = ? WHERE id = ?', now(), old.project_id);
}
export async function renameFile(fileId, path) { await db().runAsync('UPDATE files SET path = ?, updated_at = ? WHERE id = ?', normalizePath(path), now(), fileId); }
export async function deleteFile(fileId) { await db().runAsync('DELETE FROM files WHERE id = ?', fileId); }
export async function renameProject(projectId, name) { await db().runAsync('UPDATE projects SET name = ?, updated_at = ? WHERE id = ?', name.trim(), now(), projectId); }
export async function deleteProject(projectId) { const assets = await db().getAllAsync("SELECT content FROM files WHERE project_id = ? AND kind = 'asset'", projectId); await Promise.all(assets.map(asset => deleteAsync(asset.content, { idempotent: true }).catch(() => {}))); await db().runAsync('DELETE FROM revisions WHERE file_id IN (SELECT id FROM files WHERE project_id = ?)', projectId); await db().runAsync('DELETE FROM project_imports WHERE project_id = ?', projectId); await db().runAsync('DELETE FROM files WHERE project_id = ?', projectId); await db().runAsync('DELETE FROM projects WHERE id = ?', projectId); }
export async function deleteMedia(fileId) { const asset = await db().getFirstAsync("SELECT content FROM files WHERE id = ? AND kind = 'asset'", fileId); if (!asset) return; await deleteAsync(asset.content, { idempotent: true }); await db().runAsync('DELETE FROM files WHERE id = ?', fileId); }
export async function togglePin(projectId, pinned) { await db().runAsync('UPDATE projects SET pinned = ? WHERE id = ?', pinned ? 1 : 0, projectId); }
export function normalizePath(path) {
  const clean = String(path || '').replace(/\\/g, '/').split('/').filter(part => part && part !== '.' && part !== '..').join('/');
  if (!clean || clean.startsWith('/')) throw new Error('Enter a valid project path.');
  return clean;
}
export async function importGitHub(url, name) {
  const match = url.match(/github\.com\/([^/]+)\/([^/#?]+)/i); if (!match) throw new Error('Paste a public GitHub repository URL.');
  const [, owner, rawRepo] = match; const repo = rawRepo.replace(/\.git$/, '');
  const metadataRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
  if (!metadataRes.ok) throw new Error('Could not find that public repository.');
  const metadata = await metadataRes.json(); const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${metadata.default_branch}?recursive=1`);
  if (!treeRes.ok) throw new Error('Could not read the repository files.');
  const tree = await treeRes.json(); const files = tree.tree.filter(item => item.type === 'blob' && item.size < 200000 && !item.path.startsWith('.') && !/(\.png|\.jpe?g|\.gif|\.webp|\.mp4|\.zip|\.pdf|\.woff2?|\.ttf|\.lock)$/i.test(item.path)).slice(0, 250);
  const projectId = await createProject(name || repo, 'javascript', false);
  for (let offset = 0; offset < files.length; offset += 8) {
    await Promise.all(files.slice(offset, offset + 8).map(async item => {
      const res = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${metadata.default_branch}/${item.path}`);
      if (res.ok) await createFile(projectId, item.path, await res.text());
    }));
  }
  await db().runAsync('INSERT INTO project_imports(id,project_id,source_url,imported_at) VALUES(?,?,?,?)', id(), projectId, url, now());
  return projectId;
}
