import * as SQLite from "expo-sqlite";

let database;
export async function initDatabase() {
  database = await SQLite.openDatabaseAsync("plexicode.db");
  await database.execAsync(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, description TEXT DEFAULT '', language TEXT DEFAULT 'javascript', color TEXT DEFAULT '#6248ff', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, pinned INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL, path TEXT NOT NULL, kind TEXT DEFAULT 'file', content TEXT DEFAULT '', updated_at INTEGER NOT NULL, FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE, UNIQUE(project_id,path));
    CREATE TABLE IF NOT EXISTS revisions (id TEXT PRIMARY KEY NOT NULL, file_id TEXT NOT NULL, content TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS project_imports (id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL, source_url TEXT NOT NULL, imported_at INTEGER NOT NULL);`);
  return database;
}
export const db = () => database;
