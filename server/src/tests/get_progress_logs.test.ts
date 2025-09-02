import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, progressLogsTable } from '../db/schema';
import { type CreateUserInput, type CreateProgressLogInput } from '../schema';
import { 
  getProgressLogs, 
  getProgressLogsByUserId, 
  getProgressLogsByUserIdAndType 
} from '../handlers/get_progress_logs';

// Test data setup
const testUser1: CreateUserInput = {
  username: 'fitnessguru',
  email: 'fitness@example.com',
  profile_picture_url: 'https://example.com/profile1.jpg',
  bio: 'Fitness enthusiast',
};

const testUser2: CreateUserInput = {
  username: 'skincarepro',
  email: 'skincare@example.com',
  profile_picture_url: 'https://example.com/profile2.jpg',
  bio: 'Skincare expert',
};

const workoutLog: CreateProgressLogInput = {
  user_id: 1,
  activity_type: 'workout',
  title: 'Morning Cardio Session',
  description: 'Completed 30 minutes of cardio',
  notes: 'Felt great, increased intensity',
};

const skincareLog: CreateProgressLogInput = {
  user_id: 1,
  activity_type: 'skincare',
  title: 'Evening Skincare Routine',
  description: 'Applied new serum',
  notes: 'Skin feels smoother',
};

const dietLog: CreateProgressLogInput = {
  user_id: 2,
  activity_type: 'diet',
  title: 'Healthy Meal Prep',
  description: 'Prepared meals for the week',
  notes: 'Focused on protein and vegetables',
};

const otherLog: CreateProgressLogInput = {
  user_id: 2,
  activity_type: 'other',
  title: 'Meditation Session',
  description: '20 minutes of mindfulness',
  notes: 'Felt more centered',
};

describe('getProgressLogs', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no progress logs exist', async () => {
    const result = await getProgressLogs();
    expect(result).toEqual([]);
  });

  it('should return all progress logs ordered by created_at desc', async () => {
    // Create test users
    await db.insert(usersTable).values([testUser1, testUser2]).execute();

    // Create progress logs with slight delay to ensure different timestamps
    await db.insert(progressLogsTable).values(workoutLog).execute();
    await new Promise(resolve => setTimeout(resolve, 10));
    await db.insert(progressLogsTable).values(skincareLog).execute();
    await new Promise(resolve => setTimeout(resolve, 10));
    await db.insert(progressLogsTable).values(dietLog).execute();

    const result = await getProgressLogs();

    expect(result).toHaveLength(3);
    expect(result[0].title).toEqual('Healthy Meal Prep'); // Most recent
    expect(result[1].title).toEqual('Evening Skincare Routine');
    expect(result[2].title).toEqual('Morning Cardio Session'); // Oldest

    // Verify all fields are present
    result.forEach(log => {
      expect(log.id).toBeDefined();
      expect(log.user_id).toBeDefined();
      expect(log.activity_type).toBeDefined();
      expect(log.title).toBeDefined();
      expect(log.created_at).toBeInstanceOf(Date);
    });
  });

  it('should return progress logs with all activity types', async () => {
    // Create test users
    await db.insert(usersTable).values([testUser1, testUser2]).execute();

    // Create one log of each activity type
    await db.insert(progressLogsTable).values([workoutLog, skincareLog, dietLog, otherLog]).execute();

    const result = await getProgressLogs();

    expect(result).toHaveLength(4);
    
    const activityTypes = result.map(log => log.activity_type);
    expect(activityTypes).toContain('workout');
    expect(activityTypes).toContain('skincare');
    expect(activityTypes).toContain('diet');
    expect(activityTypes).toContain('other');
  });
});

describe('getProgressLogsByUserId', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array for user with no progress logs', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser1).execute();

    const result = await getProgressLogsByUserId(1);
    expect(result).toEqual([]);
  });

  it('should return only progress logs for specified user', async () => {
    // Create test users
    await db.insert(usersTable).values([testUser1, testUser2]).execute();

    // Create progress logs for both users
    await db.insert(progressLogsTable).values([workoutLog, skincareLog, dietLog, otherLog]).execute();

    // Get logs for user 1
    const user1Logs = await getProgressLogsByUserId(1);
    expect(user1Logs).toHaveLength(2);
    expect(user1Logs.every(log => log.user_id === 1)).toBe(true);
    
    const user1Titles = user1Logs.map(log => log.title);
    expect(user1Titles).toContain('Morning Cardio Session');
    expect(user1Titles).toContain('Evening Skincare Routine');

    // Get logs for user 2
    const user2Logs = await getProgressLogsByUserId(2);
    expect(user2Logs).toHaveLength(2);
    expect(user2Logs.every(log => log.user_id === 2)).toBe(true);

    const user2Titles = user2Logs.map(log => log.title);
    expect(user2Titles).toContain('Healthy Meal Prep');
    expect(user2Titles).toContain('Meditation Session');
  });

  it('should return progress logs ordered by created_at desc', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser1).execute();

    // Create multiple logs for same user with delays
    await db.insert(progressLogsTable).values(workoutLog).execute();
    await new Promise(resolve => setTimeout(resolve, 10));
    await db.insert(progressLogsTable).values(skincareLog).execute();

    const result = await getProgressLogsByUserId(1);

    expect(result).toHaveLength(2);
    expect(result[0].title).toEqual('Evening Skincare Routine'); // Most recent
    expect(result[1].title).toEqual('Morning Cardio Session'); // Oldest
  });

  it('should return empty array for non-existent user', async () => {
    const result = await getProgressLogsByUserId(999);
    expect(result).toEqual([]);
  });
});

describe('getProgressLogsByUserIdAndType', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no matching logs exist', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser1).execute();

    const result = await getProgressLogsByUserIdAndType(1, 'workout');
    expect(result).toEqual([]);
  });

  it('should return only logs matching user and activity type', async () => {
    // Create test users
    await db.insert(usersTable).values([testUser1, testUser2]).execute();

    // Create various progress logs
    await db.insert(progressLogsTable).values([workoutLog, skincareLog, dietLog, otherLog]).execute();

    // Test workout logs for user 1
    const workoutLogs = await getProgressLogsByUserIdAndType(1, 'workout');
    expect(workoutLogs).toHaveLength(1);
    expect(workoutLogs[0].user_id).toEqual(1);
    expect(workoutLogs[0].activity_type).toEqual('workout');
    expect(workoutLogs[0].title).toEqual('Morning Cardio Session');

    // Test skincare logs for user 1
    const skincareLogs = await getProgressLogsByUserIdAndType(1, 'skincare');
    expect(skincareLogs).toHaveLength(1);
    expect(skincareLogs[0].user_id).toEqual(1);
    expect(skincareLogs[0].activity_type).toEqual('skincare');
    expect(skincareLogs[0].title).toEqual('Evening Skincare Routine');

    // Test diet logs for user 2
    const dietLogs = await getProgressLogsByUserIdAndType(2, 'diet');
    expect(dietLogs).toHaveLength(1);
    expect(dietLogs[0].user_id).toEqual(2);
    expect(dietLogs[0].activity_type).toEqual('diet');
    expect(dietLogs[0].title).toEqual('Healthy Meal Prep');

    // Test other logs for user 2
    const otherLogs = await getProgressLogsByUserIdAndType(2, 'other');
    expect(otherLogs).toHaveLength(1);
    expect(otherLogs[0].user_id).toEqual(2);
    expect(otherLogs[0].activity_type).toEqual('other');
    expect(otherLogs[0].title).toEqual('Meditation Session');
  });

  it('should return empty array for wrong user with correct activity type', async () => {
    // Create test users
    await db.insert(usersTable).values([testUser1, testUser2]).execute();

    // Create workout log for user 1
    await db.insert(progressLogsTable).values(workoutLog).execute();

    // Try to get workout logs for user 2 (should be empty)
    const result = await getProgressLogsByUserIdAndType(2, 'workout');
    expect(result).toEqual([]);
  });

  it('should return empty array for correct user with wrong activity type', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser1).execute();

    // Create workout log for user 1
    await db.insert(progressLogsTable).values(workoutLog).execute();

    // Try to get diet logs for user 1 (should be empty)
    const result = await getProgressLogsByUserIdAndType(1, 'diet');
    expect(result).toEqual([]);
  });

  it('should handle multiple logs of same type for same user', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser1).execute();

    // Create multiple workout logs for same user
    const workoutLog2: CreateProgressLogInput = {
      user_id: 1,
      activity_type: 'workout',
      title: 'Evening Strength Training',
      description: 'Weight lifting session',
      notes: 'Increased weights',
    };

    await db.insert(progressLogsTable).values(workoutLog).execute();
    await new Promise(resolve => setTimeout(resolve, 10));
    await db.insert(progressLogsTable).values(workoutLog2).execute();

    const result = await getProgressLogsByUserIdAndType(1, 'workout');

    expect(result).toHaveLength(2);
    expect(result.every(log => log.user_id === 1 && log.activity_type === 'workout')).toBe(true);
    
    // Should be ordered by created_at desc
    expect(result[0].title).toEqual('Evening Strength Training'); // Most recent
    expect(result[1].title).toEqual('Morning Cardio Session'); // Oldest
  });

  it('should return logs ordered by created_at desc', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser1).execute();

    // Create multiple skincare logs with delays
    const skincareLog2: CreateProgressLogInput = {
      user_id: 1,
      activity_type: 'skincare',
      title: 'Morning Skincare Routine',
      description: 'Applied moisturizer and sunscreen',
      notes: 'Skin looks brighter',
    };

    await db.insert(progressLogsTable).values(skincareLog).execute();
    await new Promise(resolve => setTimeout(resolve, 10));
    await db.insert(progressLogsTable).values(skincareLog2).execute();

    const result = await getProgressLogsByUserIdAndType(1, 'skincare');

    expect(result).toHaveLength(2);
    expect(result[0].title).toEqual('Morning Skincare Routine'); // Most recent
    expect(result[1].title).toEqual('Evening Skincare Routine'); // Oldest
  });
});