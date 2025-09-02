import { db } from '../db';
import { followsTable, usersTable } from '../db/schema';
import { eq, count } from 'drizzle-orm';
import { type User } from '../schema';

export async function getFollowers(userId: number): Promise<User[]> {
  try {
    // Get all users who follow the specified user
    // Join follows table with users table where follows.following_id = userId
    const results = await db
      .select({
        id: usersTable.id,
        username: usersTable.username,
        email: usersTable.email,
        profile_picture_url: usersTable.profile_picture_url,
        bio: usersTable.bio,
        created_at: usersTable.created_at,
        updated_at: usersTable.updated_at,
      })
      .from(followsTable)
      .innerJoin(usersTable, eq(followsTable.follower_id, usersTable.id))
      .where(eq(followsTable.following_id, userId))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get followers:', error);
    throw error;
  }
}

export async function getFollowing(userId: number): Promise<User[]> {
  try {
    // Get all users that the specified user follows
    // Join follows table with users table where follows.follower_id = userId
    const results = await db
      .select({
        id: usersTable.id,
        username: usersTable.username,
        email: usersTable.email,
        profile_picture_url: usersTable.profile_picture_url,
        bio: usersTable.bio,
        created_at: usersTable.created_at,
        updated_at: usersTable.updated_at,
      })
      .from(followsTable)
      .innerJoin(usersTable, eq(followsTable.following_id, usersTable.id))
      .where(eq(followsTable.follower_id, userId))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get following:', error);
    throw error;
  }
}

export async function getFollowerCount(userId: number): Promise<number> {
  try {
    // Count all users who follow the specified user
    const result = await db
      .select({ count: count() })
      .from(followsTable)
      .where(eq(followsTable.following_id, userId))
      .execute();

    return result[0]?.count || 0;
  } catch (error) {
    console.error('Failed to get follower count:', error);
    throw error;
  }
}

export async function getFollowingCount(userId: number): Promise<number> {
  try {
    // Count all users that the specified user follows
    const result = await db
      .select({ count: count() })
      .from(followsTable)
      .where(eq(followsTable.follower_id, userId))
      .execute();

    return result[0]?.count || 0;
  } catch (error) {
    console.error('Failed to get following count:', error);
    throw error;
  }
}