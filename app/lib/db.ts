// Banco local (SQLite). A coleção fica só no celular — sem login.
import * as SQLite from 'expo-sqlite';
import { useSyncExternalStore } from 'react';
import type { Lang } from './tcgdex';

export type Condition = 'NM' | 'LP' | 'MP' | 'HP';

export type Copy = {
  id: number;
  card_id: string;
  set_id: string;
  set_name: string;
  name: string;
  local_id: string;
  image: string | null;
  rarity: string | null;
  condition: Condition;
  lang: string;
  qty: number;
  added_at: string;
};

const db = SQLite.openDatabaseSync('cardvault.db');

db.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS copies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id TEXT NOT NULL,
    set_id TEXT NOT NULL,
    set_name TEXT NOT NULL,
    name TEXT NOT NULL,
    local_id TEXT NOT NULL,
    image TEXT,
    rarity TEXT,
    condition TEXT NOT NULL DEFAULT 'NM',
    lang TEXT NOT NULL DEFAULT 'en',
    qty INTEGER NOT NULL DEFAULT 1,
    added_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_copies_set ON copies(set_id);
  CREATE INDEX IF NOT EXISTS idx_copies_card ON copies(card_id);
  CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
`);

// --- reatividade simples: quem lê a coleção é avisado quando ela muda ---
let version = 0;
const listeners = new Set<() => void>();
function notify() {
  version++;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
export function useDbVersion() {
  return useSyncExternalStore(subscribe, () => version);
}

// --- cópias ---
export type NewCopy = Omit<Copy, 'id' | 'added_at' | 'qty'> & { qty?: number };

export function addCopy(c: NewCopy) {
  const existing = db.getFirstSync<{ id: number }>(
    'SELECT id FROM copies WHERE card_id = ? AND condition = ? AND lang = ?',
    [c.card_id, c.condition, c.lang]
  );
  if (existing) {
    db.runSync('UPDATE copies SET qty = qty + ? WHERE id = ?', [c.qty ?? 1, existing.id]);
  } else {
    db.runSync(
      `INSERT INTO copies (card_id, set_id, set_name, name, local_id, image, rarity, condition, lang, qty, added_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [c.card_id, c.set_id, c.set_name, c.name, c.local_id, c.image, c.rarity, c.condition, c.lang, c.qty ?? 1, new Date().toISOString()]
    );
  }
  notify();
}

export function changeQty(id: number, delta: number) {
  db.runSync('UPDATE copies SET qty = qty + ? WHERE id = ?', [delta, id]);
  db.runSync('DELETE FROM copies WHERE qty <= 0');
  notify();
}

export function removeCopy(id: number) {
  db.runSync('DELETE FROM copies WHERE id = ?', [id]);
  notify();
}

export function allCopies(): Copy[] {
  return db.getAllSync<Copy>('SELECT * FROM copies ORDER BY added_at DESC');
}

export function copiesOfCard(cardId: string): Copy[] {
  return db.getAllSync<Copy>('SELECT * FROM copies WHERE card_id = ? ORDER BY added_at DESC', [cardId]);
}

/** card_id → quantidade total, para uma coleção (set). */
export function ownedInSet(setId: string): Map<string, number> {
  const rows = db.getAllSync<{ card_id: string; q: number }>(
    'SELECT card_id, SUM(qty) AS q FROM copies WHERE set_id = ? GROUP BY card_id',
    [setId]
  );
  return new Map(rows.map((r) => [r.card_id, r.q]));
}

/** set_id → nº de cartas distintas que você tem. */
export function distinctPerSet(): Map<string, number> {
  const rows = db.getAllSync<{ set_id: string; n: number }>(
    'SELECT set_id, COUNT(DISTINCT card_id) AS n FROM copies GROUP BY set_id'
  );
  return new Map(rows.map((r) => [r.set_id, r.n]));
}

// --- configurações ---
export function getLang(): Lang {
  const row = db.getFirstSync<{ v: string }>("SELECT v FROM kv WHERE k = 'lang'");
  return (row?.v as Lang) ?? 'en';
}
export function setLang(lang: Lang) {
  db.runSync("INSERT OR REPLACE INTO kv (k, v) VALUES ('lang', ?)", [lang]);
  notify();
}

// --- backup ---
export function exportBackup(): string {
  return JSON.stringify({ app: 'cardvault', version: 1, exported_at: new Date().toISOString(), copies: allCopies() });
}

export function importBackup(json: string): number {
  const data = JSON.parse(json);
  if (data?.app !== 'cardvault' || !Array.isArray(data.copies)) throw new Error('Arquivo de backup inválido');
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM copies');
    for (const c of data.copies as Copy[]) {
      db.runSync(
        `INSERT INTO copies (card_id, set_id, set_name, name, local_id, image, rarity, condition, lang, qty, added_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.card_id, c.set_id, c.set_name, c.name, c.local_id, c.image, c.rarity, c.condition, c.lang, c.qty, c.added_at]
      );
    }
  });
  notify();
  return data.copies.length;
}
