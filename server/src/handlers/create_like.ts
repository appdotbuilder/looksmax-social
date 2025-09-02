import { db } from '../db';
import { likesTable, usersTable, postsTable } from '../db/schema';
import { type CreateLikeInput, type Like } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createLike(input: CreateLikeInput): Promise<Like> {
  try {
    // Verify that the user exists
    const user = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .limit(1)
      .execute();

    if (user.length === 0) {
      throw new Error(`User with id ${input.user_id} not found`);
    }

    // Verify that the post exists
    const post = await db.select()
      .from(postsTable)
      .where(eq(postsTable.id, input.post_id))
      .limit(1)
      .execute();

    if (post.length === 0) {
      throw new Error(`Post with id ${input.post_id} not found`);
    }

    // Check if like already exists
    const existingLike = await db.select()
      .from(likesTable)
      .where(and(
        eq(likesTable.post_id, input.post_id),
        eq(likesTable.user_id, input.user_id)
      ))
      .limit(1)
      .execute();

    if (existingLike.length > 0) {
      throw new Error('User has already liked this post');
    }

    // Insert the like
    const result = await db.insert(likesTable)
      .values({
        post_id: input.post_id,
        user_id: input.user_id
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Like creation failed:', error);
    throw error;
  }
}

export async function removeLike(postId: number, userId: number): Promise<boolean> {
  try {
    // Check if the like exists
    const existingLike = await db.select()
      .from(likesTable)
      .where(and(
        eq(likesTable.post_id, postId),
        eq(likesTable.user_id, userId)
      ))
      .limit(1)
      .execute();

    if (existingLike.length === 0) {
      throw new Error('Like not found');
    }

    // Delete the like
    const result = await db.delete(likesTable)
      .where(and(
        eq(likesTable.post_id, postId),
        eq(likesTable.user_id, userId)
      ))
      .execute();

    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    console.error('Like removal failed:', error);
    throw error;
  }
}