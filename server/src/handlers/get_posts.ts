import { db } from '../db';
import { postsTable, usersTable, followsTable } from '../db/schema';
import { type Post } from '../schema';
import { eq, desc, inArray } from 'drizzle-orm';

export async function getPosts(): Promise<Post[]> {
  try {
    const results = await db.select()
      .from(postsTable)
      .orderBy(desc(postsTable.created_at))
      .execute();

    return results.map(post => ({
      ...post,
      image_urls: post.image_urls ? JSON.parse(post.image_urls) : null
    }));
  } catch (error) {
    console.error('Failed to fetch posts:', error);
    throw error;
  }
}

export async function getPostById(id: number): Promise<Post | null> {
  try {
    const results = await db.select()
      .from(postsTable)
      .where(eq(postsTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const post = results[0];
    return {
      ...post,
      image_urls: post.image_urls ? JSON.parse(post.image_urls) : null
    };
  } catch (error) {
    console.error('Failed to fetch post by ID:', error);
    throw error;
  }
}

export async function getPostsByUserId(userId: number): Promise<Post[]> {
  try {
    const results = await db.select()
      .from(postsTable)
      .where(eq(postsTable.user_id, userId))
      .orderBy(desc(postsTable.created_at))
      .execute();

    return results.map(post => ({
      ...post,
      image_urls: post.image_urls ? JSON.parse(post.image_urls) : null
    }));
  } catch (error) {
    console.error('Failed to fetch posts by user ID:', error);
    throw error;
  }
}

export async function getFeedForUser(userId: number): Promise<Post[]> {
  try {
    // First, get all user IDs that the given user follows
    const followedUsers = await db.select({ following_id: followsTable.following_id })
      .from(followsTable)
      .where(eq(followsTable.follower_id, userId))
      .execute();

    // If user doesn't follow anyone, return empty array
    if (followedUsers.length === 0) {
      return [];
    }

    const followedUserIds = followedUsers.map(follow => follow.following_id);

    // Get posts from followed users
    const results = await db.select()
      .from(postsTable)
      .where(inArray(postsTable.user_id, followedUserIds))
      .orderBy(desc(postsTable.created_at))
      .execute();

    return results.map(post => ({
      ...post,
      image_urls: post.image_urls ? JSON.parse(post.image_urls) : null
    }));
  } catch (error) {
    console.error('Failed to fetch feed for user:', error);
    throw error;
  }
}