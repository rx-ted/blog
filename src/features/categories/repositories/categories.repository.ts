import 'server-only'

import { ensureSchema, type Database } from '@/server/database/connection'
import type { CategoryRow } from '@/server/database/types'

// 获取所有分类
export async function getCategories(db: Database): Promise<CategoryRow[]> {
  await ensureSchema(db)

  const { results } = await db
    .prepare(
      `SELECT categories.name,
              categories.slug,
              COALESCE(SUM(CASE WHEN posts.deleted_at IS NULL THEN 1 ELSE 0 END), 0) as post_count
       FROM categories
       LEFT JOIN posts
         ON posts.category = categories.name
       GROUP BY categories.id, categories.name, categories.slug
       ORDER BY categories.name`,
    )
    .all<CategoryRow>()

  return results
}

export async function getPublicCategories(
  db: Database,
): Promise<CategoryRow[]> {
  await ensureSchema(db)

  const { results } = await db
    .prepare(
      `SELECT categories.name, categories.slug, COUNT(posts.id) as post_count
       FROM categories
       JOIN posts
         ON posts.category = categories.name
       WHERE posts.status = 'published'
         AND posts.password IS NULL
         AND posts.is_hidden = 0
         AND posts.deleted_at IS NULL
       GROUP BY categories.name, categories.slug
       ORDER BY categories.name`,
    )
    .all<CategoryRow>()

  return results
}

// 创建分类
export async function createCategory(
  db: Database,
  name: string,
  slug: string,
): Promise<void> {
  await ensureSchema(db)
  await db
    .prepare('INSERT OR IGNORE INTO categories (name, slug) VALUES (?, ?)')
    .bind(name, slug)
    .run()
}

// 更新分类
export async function updateCategory(
  db: Database,
  oldSlug: string,
  name: string,
  newSlug: string,
): Promise<void> {
  await ensureSchema(db)

  const cat = await db
    .prepare('SELECT name FROM categories WHERE slug = ?')
    .bind(oldSlug)
    .first<Pick<CategoryRow, 'name'>>()

  if (cat) {
    await db
      .prepare('UPDATE posts SET category = ? WHERE category = ?')
      .bind(name, cat.name)
      .run()
  }

  await db
    .prepare('UPDATE categories SET name = ?, slug = ? WHERE slug = ?')
    .bind(name, newSlug, oldSlug)
    .run()
}

// 删除分类
export async function deleteCategory(
  db: Database,
  slug: string,
): Promise<void> {
  await ensureSchema(db)
  await db.prepare('DELETE FROM categories WHERE slug = ?').bind(slug).run()
}
