import 'server-only'

export type Database = D1Database

// 获取数据库实例（从 Cloudflare Workers 环境）
export function getDB(env: CloudflareEnv) {
  return env.DB
}

// 自动迁移：确保所有表和列存在
// 注意：在 Cloudflare Workers 无状态环境中，进程级标志无效
// 最佳实践：通过 wrangler d1 migrations 管理 schema
// 使用全局标志避免重复执行
let schemaInitialized = false
let schemaInitializationPromise: Promise<void> | null = null

export async function ensureSchema(db: Database) {
  if (schemaInitialized) return
  if (schemaInitializationPromise) {
    await schemaInitializationPromise
    return
  }

  schemaInitializationPromise = runSchemaMigrations(db).finally(() => {
    schemaInitializationPromise = null
  })

  await schemaInitializationPromise
}

async function runSchemaMigrations(db: Database) {
  try {
    // 安全地添加新列（ALTER TABLE ADD COLUMN 在列已存在时会报错，所以需要 try/catch）
    const columnMigrations = [
      'ALTER TABLE posts ADD COLUMN password TEXT',
      'ALTER TABLE posts ADD COLUMN is_pinned INTEGER DEFAULT 0',
      'ALTER TABLE posts ADD COLUMN is_hidden INTEGER DEFAULT 0',
      'ALTER TABLE posts ADD COLUMN deleted_at INTEGER',
      'ALTER TABLE posts ADD COLUMN cover_image TEXT',
    ]
    for (const sql of columnMigrations) {
      try {
        await db.prepare(sql).run()
      } catch {
        // column already exists
      }
    }
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS post_slug_aliases (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          alias_slug TEXT UNIQUE NOT NULL,
          post_id INTEGER NOT NULL,
          canonical_slug TEXT NOT NULL,
          created_at INTEGER DEFAULT (strftime('%s', 'now')),
          updated_at INTEGER DEFAULT (strftime('%s', 'now'))
        )`,
      )
      .run()
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_post_slug_aliases_post_id ON post_slug_aliases(post_id)',
      )
      .run()
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS media_assets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT NOT NULL DEFAULT 'image',
          source TEXT NOT NULL DEFAULT 'upload',
          r2_key TEXT,
          url TEXT NOT NULL UNIQUE,
          variants_json TEXT,
          mime_type TEXT,
          size_bytes INTEGER,
          width INTEGER,
          height INTEGER,
          alt TEXT,
          prompt TEXT,
          revised_prompt TEXT,
          model TEXT,
          provider_name TEXT,
          source_page_url TEXT,
          created_at INTEGER DEFAULT (strftime('%s', 'now')),
          updated_at INTEGER DEFAULT (strftime('%s', 'now'))
        )`,
      )
      .run()
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_media_assets_type_created_at ON media_assets(type, created_at DESC)',
      )
      .run()
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_media_assets_source_created_at ON media_assets(source, created_at DESC)',
      )
      .run()
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_media_assets_r2_key ON media_assets(r2_key)',
      )
      .run()
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS article_media_links (
          article_slug TEXT NOT NULL,
          asset_id INTEGER NOT NULL,
          role TEXT NOT NULL DEFAULT 'reference',
          first_seen_at INTEGER NOT NULL,
          last_seen_at INTEGER NOT NULL,
          PRIMARY KEY (article_slug, asset_id, role)
        )`,
      )
      .run()
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_article_media_links_asset_last_seen ON article_media_links(asset_id, last_seen_at DESC)',
      )
      .run()
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_article_media_links_slug_last_seen ON article_media_links(article_slug, last_seen_at DESC)',
      )
      .run()
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS ai_chat_tool_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          created_at INTEGER NOT NULL,
          conversation_id TEXT,
          message_id TEXT,
          tool_name TEXT NOT NULL,
          tool_call_id TEXT,
          status TEXT NOT NULL,
          input_json TEXT,
          output_json TEXT,
          error TEXT,
          metadata_json TEXT
        )`,
      )
      .run()
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_ai_chat_tool_logs_created_at ON ai_chat_tool_logs(created_at DESC)',
      )
      .run()
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_ai_chat_tool_logs_tool ON ai_chat_tool_logs(tool_name, created_at DESC)',
      )
      .run()

    // posts 索引（加速公开文章列表查询）
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_posts_status_published_at ON posts(status, published_at DESC)',
      )
      .run()

    // 软删除兼容：回填历史数据中的 deleted_at
    await db
      .prepare(
        "UPDATE posts SET deleted_at = COALESCE(updated_at, published_at, strftime('%s', 'now')) WHERE status = 'trash' AND deleted_at IS NULL",
      )
      .run()
    await db
      .prepare("UPDATE posts SET deleted_at = NULL WHERE status != 'trash'")
      .run()

    // 软删除索引（加速回收站列表与清理任务）
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_posts_status_deleted_at ON posts(status, deleted_at DESC)',
      )
      .run()
    await db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_posts_is_hidden_status_deleted_at ON posts(is_hidden, status, deleted_at)',
      )
      .run()

    schemaInitialized = true
  } catch (error) {
    console.error('Schema migration error:', error)
    schemaInitializationPromise = null
  }
}
