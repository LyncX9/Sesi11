import * as SQLite from "expo-sqlite";

let db: SQLite.SQLiteDatabase | null = null;

async function getDB() {
  if (!db) {
    db = await SQLite.openDatabaseAsync("databaseName");
  }
  return db;
}

export type Todo = {
  id?: number;
  text: string;
  done: number;
  created_at?: string;
  expected_finished_at?: string;
  finished_at?: string;
};

/** Create table */
export async function initDB(): Promise<void> {
  const db = await getDB();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now')),
      expected_finished_at DATETIME,
      finished_at DATETIME
    );
  `);

  // Migration: Add columns if they don't exist
  try {
    await db.execAsync(`
      ALTER TABLE todos ADD COLUMN expected_finished_at DATETIME;
    `);
  } catch (e) {
    // Column already exists
  }

  try {
    await db.execAsync(`
      ALTER TABLE todos ADD COLUMN finished_at DATETIME;
    `);
  } catch (e) {
    // Column already exists
  }
}

/** Get all todos */
export async function getTodos(): Promise<Todo[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<Todo>("SELECT * FROM todos ORDER BY id DESC;");
  return rows;
}

/** Insert todo */
export async function addTodo(text: string, expected_finished_at?: string): Promise<number> {
  const db = await getDB();

  const result = await db.runAsync(
    "INSERT INTO todos (text, done, expected_finished_at) VALUES (?, 0, ?);",
    [text, expected_finished_at || null]
  );

  return result.lastInsertRowId ?? 0;
}

/** Update todo */
export async function updateTodo(
  id: number,
  fields: { text?: string; done?: number; expected_finished_at?: string; finished_at?: string }
): Promise<void> {
  const db = await getDB();

  const sets: string[] = [];
  const params: any[] = [];

  if (fields.text !== undefined) {
    sets.push("text = ?");
    params.push(fields.text);
  }

  if (fields.done !== undefined) {
    sets.push("done = ?");
    params.push(fields.done);

    if (fields.done === 1 && fields.finished_at === undefined) {
      sets.push("finished_at = datetime('now')");
    } else if (fields.done === 0) {
      sets.push("finished_at = NULL");
    }
  }

  if (fields.expected_finished_at !== undefined) {
    sets.push("expected_finished_at = ?");
    params.push(fields.expected_finished_at || null);
  }

  if (fields.finished_at !== undefined) {
    sets.push("finished_at = ?");
    params.push(fields.finished_at || null);
  }

  if (sets.length === 0) return;

  params.push(id);

  await db.runAsync(
    `UPDATE todos SET ${sets.join(", ")} WHERE id = ?;`,
    params
  );
}

/** Delete todo */
export async function deleteTodo(id: number): Promise<void> {
  const db = await getDB();
  await db.runAsync("DELETE FROM todos WHERE id = ?;", [id]);
}

/** Get todos by status */
export async function getTodosByStatus(status: 'all' | 'done' | 'undone'): Promise<Todo[]> {
  const db = await getDB();

  let query = "SELECT * FROM todos";
  if (status === 'done') {
    query += " WHERE done = 1";
  } else if (status === 'undone') {
    query += " WHERE done = 0";
  }
  query += " ORDER BY id DESC;";

  const rows = await db.getAllAsync<Todo>(query);
  return rows;
}

export default {
  initDB,
  getTodos,
  getTodosByStatus,
  addTodo,
  updateTodo,
  deleteTodo,
};
