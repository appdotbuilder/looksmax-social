import { db } from '../db';
import { likesTable, usersTable } from '../db/schema';
import { type Like } from '../schema';
import { eq, count } from 'drizzle-orm';

export async function getLikesByPostId(postId: number): Promise<Like[]> {
  try {
    const results = await db.select()
      .from(likesTable)
      .innerJoin(usersTable, eq(likesTable.user_id, usersTable.id))
      .where(eq(likesTable.post_id, postId))
      .execute();

    return results.map(result => ({
      id: result.likes.id,
      post_id: result.likes.post_id,
      user_id: result.likes.user_id,
      created_at: result.likes.created_at
    }));
  } catch (error) {
    console.error('Failed to fetch likes by post ID:', error);
    throw error;
  }
}

export async function getLikeCount(postId: number): Promise<number> {
  try {
    const result = await db.select({ count: count() })
      .from(likesTable)
      .where(eq(likesTable.post_id, postId))
      .execute();

    return result[0].count;
  } catch (error) {
    console.error('Failed to get like count:', error);
    throw error;
  }
}