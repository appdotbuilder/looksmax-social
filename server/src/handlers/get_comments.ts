import { db } from '../db';
import { commentsTable } from '../db/schema';
import { type Comment } from '../schema';
import { eq } from 'drizzle-orm';

export async function getCommentsByPostId(postId: number): Promise<Comment[]> {
  try {
    const result = await db.select()
      .from(commentsTable)
      .where(eq(commentsTable.post_id, postId))
      .execute();

    return result;
  } catch (error) {
    console.error('Failed to fetch comments:', error);
    throw error;
  }
}