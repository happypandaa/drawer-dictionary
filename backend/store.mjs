import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const dayMs = 24 * 60 * 60 * 1000
export const retentionChoices = [7, 30, 90, 0]
export const listLimit = 300

/** History, favorites and the retention setting, in data/main.sqlite. See docs/database.md. */
export function openStore() {
  const db = new DatabaseSync(join(process.env.APP_DATA_DIR, 'main.sqlite'))
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;')
  db.exec(`
    BEGIN IMMEDIATE;
    CREATE TABLE IF NOT EXISTS dict_schema (version INTEGER PRIMARY KEY);
    INSERT OR IGNORE INTO dict_schema (version) VALUES (1);
    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('word', 'sentence')),
      source TEXT NOT NULL CHECK (source IN ('zh', 'en', 'ja', 'ko')),
      target TEXT NOT NULL CHECK (target IN ('zh', 'en', 'ja', 'ko')),
      result_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      in_history INTEGER NOT NULL DEFAULT 1 CHECK (in_history IN (0, 1)),
      favorited_at INTEGER,
      UNIQUE (text, kind, source, target)
    );
    CREATE INDEX IF NOT EXISTS entries_created ON entries (created_at);
    CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);
    COMMIT;
  `)

  const toEntry = row => row && {
    id: row.id,
    text: row.text,
    kind: row.kind,
    source: row.source,
    target: row.target,
    result: JSON.parse(row.result_json),
    createdAt: row.created_at,
    favorite: row.favorited_at !== null,
  }

  function write(run) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const value = run()
      db.exec('COMMIT')
      return value
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK')
      throw error
    }
  }

  function getRetention() {
    const value = Number(db.prepare("SELECT value FROM settings WHERE name = 'retention_days'").get()?.value ?? 30)
    return retentionChoices.includes(value) ? value : 30
  }

  /** Expired history goes away. Favorites stay, and only leave the history list. */
  function prune() {
    const days = getRetention()
    const cutoff = days ? Date.now() - days * dayMs : 0
    write(() => {
      db.prepare('DELETE FROM entries WHERE favorited_at IS NULL AND (in_history = 0 OR created_at < ?)').run(cutoff)
      db.prepare('UPDATE entries SET in_history = 0 WHERE in_history = 1 AND created_at < ?').run(cutoff)
    })
  }

  prune()
  setInterval(prune, dayMs / 2).unref()

  return {
    getRetention,
    setRetention(days) {
      write(() => db.prepare(`INSERT INTO settings (name, value) VALUES ('retention_days', ?)
        ON CONFLICT (name) DO UPDATE SET value = excluded.value`).run(String(days)))
      prune()
    },
    save(text, { kind, source, target, result }) {
      return toEntry(write(() => db.prepare(`
        INSERT INTO entries (text, kind, source, target, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT (text, kind, source, target) DO UPDATE SET
          result_json = excluded.result_json, created_at = excluded.created_at, in_history = 1
        RETURNING *`).get(text, kind, source, target, JSON.stringify(result), Date.now())))
    },
    list(which, query, limit = listLimit) {
      const pattern = '%' + query.replace(/[\\%_]/g, '\\$&') + '%'
      const [filter, order] = which === 'favorites' ? ['favorited_at IS NOT NULL', 'favorited_at'] : ['in_history = 1', 'created_at']
      const total = db.prepare(`SELECT COUNT(*) AS n FROM entries WHERE ${filter}`).get().n
      const rows = db.prepare(`SELECT * FROM entries WHERE ${filter} AND (text LIKE ?1 ESCAPE '\\' OR result_json LIKE ?1 ESCAPE '\\')
        ORDER BY ${order} DESC LIMIT ?2`).all(pattern, limit)
      return { total, entries: rows.map(toEntry) }
    },
    /** Everything saved as a favorite, without the list limit, for export. */
    allFavorites: () => db.prepare('SELECT * FROM entries WHERE favorited_at IS NOT NULL ORDER BY favorited_at DESC').all().map(toEntry),
    setFavorite: (id, favorite) => toEntry(write(() =>
      db.prepare('UPDATE entries SET favorited_at = ? WHERE id = ? RETURNING *').get(favorite ? Date.now() : null, id))),
    clearHistory() {
      write(() => {
        db.exec('DELETE FROM entries WHERE favorited_at IS NULL')
        db.exec('UPDATE entries SET in_history = 0')
      })
    },
    close: () => db.close(),
  }
}
