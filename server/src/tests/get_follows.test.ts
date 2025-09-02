import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, followsTable } from '../db/schema';
import { getFollowers, getFollowing, getFollowerCount, getFollowingCount } from '../handlers/get_follows';
import { eq } from 'drizzle-orm';

// Test users data
const testUsers = [
  {
    username: 'alice',
    email: 'alice@example.com',
    profile_picture_url: 'https://example.com/alice.jpg',
    bio: 'Alice bio',
  },
  {
    username: 'bob',
    email: 'bob@example.com',
    profile_picture_url: 'https://example.com/bob.jpg',
    bio: 'Bob bio',
  },
  {
    username: 'charlie',
    email: 'charlie@example.com',
    profile_picture_url: null,
    bio: null,
  },
  {
    username: 'diana',
    email: 'diana@example.com',
    profile_picture_url: 'https://example.com/diana.jpg',
    bio: 'Diana bio',
  }
];

describe('get_follows handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should get followers for a user', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice, bob, charlie, diana] = users;

    // Create follow relationships where alice is followed by bob and charlie
    await db.insert(followsTable)
      .values([
        { follower_id: bob.id, following_id: alice.id },
        { follower_id: charlie.id, following_id: alice.id },
      ])
      .execute();

    const followers = await getFollowers(alice.id);

    expect(followers).toHaveLength(2);
    
    // Check that bob and charlie are in the followers list
    const followerUsernames = followers.map(f => f.username).sort();
    expect(followerUsernames).toEqual(['bob', 'charlie']);

    // Verify complete user data is returned
    const bobFollower = followers.find(f => f.username === 'bob');
    expect(bobFollower).toBeDefined();
    expect(bobFollower!.email).toBe('bob@example.com');
    expect(bobFollower!.profile_picture_url).toBe('https://example.com/bob.jpg');
    expect(bobFollower!.bio).toBe('Bob bio');
    expect(bobFollower!.created_at).toBeInstanceOf(Date);
    expect(bobFollower!.updated_at).toBeInstanceOf(Date);
  });

  it('should get following for a user', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice, bob, charlie, diana] = users;

    // Create follow relationships where alice follows bob and diana
    await db.insert(followsTable)
      .values([
        { follower_id: alice.id, following_id: bob.id },
        { follower_id: alice.id, following_id: diana.id },
      ])
      .execute();

    const following = await getFollowing(alice.id);

    expect(following).toHaveLength(2);
    
    // Check that bob and diana are in the following list
    const followingUsernames = following.map(f => f.username).sort();
    expect(followingUsernames).toEqual(['bob', 'diana']);

    // Verify complete user data is returned
    const dianaFollowing = following.find(f => f.username === 'diana');
    expect(dianaFollowing).toBeDefined();
    expect(dianaFollowing!.email).toBe('diana@example.com');
    expect(dianaFollowing!.profile_picture_url).toBe('https://example.com/diana.jpg');
    expect(dianaFollowing!.bio).toBe('Diana bio');
    expect(dianaFollowing!.created_at).toBeInstanceOf(Date);
    expect(dianaFollowing!.updated_at).toBeInstanceOf(Date);
  });

  it('should handle users with null profile_picture_url and bio', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice, bob, charlie, diana] = users;

    // Charlie follows alice
    await db.insert(followsTable)
      .values([
        { follower_id: charlie.id, following_id: alice.id },
      ])
      .execute();

    const followers = await getFollowers(alice.id);

    expect(followers).toHaveLength(1);
    const charlieFollower = followers[0];
    expect(charlieFollower.username).toBe('charlie');
    expect(charlieFollower.profile_picture_url).toBe(null);
    expect(charlieFollower.bio).toBe(null);
  });

  it('should return empty array for user with no followers', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice] = users;

    const followers = await getFollowers(alice.id);

    expect(followers).toHaveLength(0);
    expect(followers).toEqual([]);
  });

  it('should return empty array for user following no one', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice] = users;

    const following = await getFollowing(alice.id);

    expect(following).toHaveLength(0);
    expect(following).toEqual([]);
  });

  it('should get correct follower count', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice, bob, charlie, diana] = users;

    // Create follow relationships where alice has 3 followers
    await db.insert(followsTable)
      .values([
        { follower_id: bob.id, following_id: alice.id },
        { follower_id: charlie.id, following_id: alice.id },
        { follower_id: diana.id, following_id: alice.id },
      ])
      .execute();

    const followerCount = await getFollowerCount(alice.id);

    expect(followerCount).toBe(3);
  });

  it('should get correct following count', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice, bob, charlie, diana] = users;

    // Create follow relationships where alice follows 2 users
    await db.insert(followsTable)
      .values([
        { follower_id: alice.id, following_id: bob.id },
        { follower_id: alice.id, following_id: charlie.id },
      ])
      .execute();

    const followingCount = await getFollowingCount(alice.id);

    expect(followingCount).toBe(2);
  });

  it('should return 0 count for user with no followers', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice] = users;

    const followerCount = await getFollowerCount(alice.id);

    expect(followerCount).toBe(0);
  });

  it('should return 0 count for user following no one', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice] = users;

    const followingCount = await getFollowingCount(alice.id);

    expect(followingCount).toBe(0);
  });

  it('should handle complex follow relationships correctly', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice, bob, charlie, diana] = users;

    // Create complex follow network:
    // - Alice follows Bob and Charlie
    // - Bob follows Alice and Diana  
    // - Charlie follows Alice
    // - Diana follows Bob and Charlie
    await db.insert(followsTable)
      .values([
        // Alice follows Bob and Charlie
        { follower_id: alice.id, following_id: bob.id },
        { follower_id: alice.id, following_id: charlie.id },
        // Bob follows Alice and Diana
        { follower_id: bob.id, following_id: alice.id },
        { follower_id: bob.id, following_id: diana.id },
        // Charlie follows Alice
        { follower_id: charlie.id, following_id: alice.id },
        // Diana follows Bob and Charlie
        { follower_id: diana.id, following_id: bob.id },
        { follower_id: diana.id, following_id: charlie.id },
      ])
      .execute();

    // Test Alice's followers (Bob and Charlie follow Alice)
    const aliceFollowers = await getFollowers(alice.id);
    expect(aliceFollowers).toHaveLength(2);
    expect(aliceFollowers.map(f => f.username).sort()).toEqual(['bob', 'charlie']);

    // Test Alice's following (Alice follows Bob and Charlie)
    const aliceFollowing = await getFollowing(alice.id);
    expect(aliceFollowing).toHaveLength(2);
    expect(aliceFollowing.map(f => f.username).sort()).toEqual(['bob', 'charlie']);

    // Test Bob's counts
    const bobFollowerCount = await getFollowerCount(bob.id);
    const bobFollowingCount = await getFollowingCount(bob.id);
    expect(bobFollowerCount).toBe(2); // Alice and Diana follow Bob
    expect(bobFollowingCount).toBe(2); // Bob follows Alice and Diana

    // Test Charlie's counts
    const charlieFollowerCount = await getFollowerCount(charlie.id);
    const charlieFollowingCount = await getFollowingCount(charlie.id);
    expect(charlieFollowerCount).toBe(2); // Alice and Diana follow Charlie
    expect(charlieFollowingCount).toBe(1); // Charlie follows Alice
  });

  it('should verify database consistency after operations', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();

    const [alice, bob] = users;

    // Create follow relationship
    await db.insert(followsTable)
      .values([
        { follower_id: bob.id, following_id: alice.id },
      ])
      .execute();

    // Verify the relationship exists in both directions
    const aliceFollowers = await getFollowers(alice.id);
    const bobFollowing = await getFollowing(bob.id);

    expect(aliceFollowers).toHaveLength(1);
    expect(bobFollowing).toHaveLength(1);
    expect(aliceFollowers[0].id).toBe(bob.id);
    expect(bobFollowing[0].id).toBe(alice.id);

    // Verify counts match
    const aliceFollowerCount = await getFollowerCount(alice.id);
    const bobFollowingCount = await getFollowingCount(bob.id);

    expect(aliceFollowerCount).toBe(aliceFollowers.length);
    expect(bobFollowingCount).toBe(bobFollowing.length);
  });
});