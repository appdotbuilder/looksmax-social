import { db } from '../db';
import { followsTable, usersTable } from '../db/schema';
import { type CreateFollowInput, type Follow } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createFollow(input: CreateFollowInput): Promise<Follow> {
  try {
    // Validate that both users exist
    const followerExists = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.follower_id))
      .execute();
    
    if (followerExists.length === 0) {
      throw new Error('Follower user does not exist');
    }

    const followingExists = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.following_id))
      .execute();
    
    if (followingExists.length === 0) {
      throw new Error('Following user does not exist');
    }

    // Prevent self-following
    if (input.follower_id === input.following_id) {
      throw new Error('Users cannot follow themselves');
    }

    // Check if follow relationship already exists
    const existingFollow = await db.select()
      .from(followsTable)
      .where(
        and(
          eq(followsTable.follower_id, input.follower_id),
          eq(followsTable.following_id, input.following_id)
        )
      )
      .execute();

    if (existingFollow.length > 0) {
      throw new Error('Follow relationship already exists');
    }

    // Create the follow relationship
    const result = await db.insert(followsTable)
      .values({
        follower_id: input.follower_id,
        following_id: input.following_id
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Follow creation failed:', error);
    throw error;
  }
}

export async function removeFollow(followerId: number, followingId: number): Promise<boolean> {
  try {
    // Delete the follow relationship
    const result = await db.delete(followsTable)
      .where(
        and(
          eq(followsTable.follower_id, followerId),
          eq(followsTable.following_id, followingId)
        )
      )
      .returning()
      .execute();

    // Return true if a relationship was deleted, false if none existed
    return result.length > 0;
  } catch (error) {
    console.error('Follow removal failed:', error);
    throw error;
  }
}