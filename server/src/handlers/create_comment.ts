import { db } from '../db';
import { commentsTable } from '../db/schema';
import { type CreateCommentInput, type Comment } from '../schema';

export const createComment = async (input: CreateCommentInput): Promise<Comment> => {
  try {
    // Insert comment record
    const result = await db.insert(commentsTable)
      .values({
        post_id: input.post_id,
        user_id: input.user_id,
        content: input.content
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Comment creation failed:', error);
    throw error;
  }
};