import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { progressLogsTable, usersTable } from '../db/schema';
import { type CreateProgressLogInput } from '../schema';
import { createProgressLog } from '../handlers/create_progress_log';
import { eq } from 'drizzle-orm';

describe('createProgressLog', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;

  beforeEach(async () => {
    // Create a test user for progress logs
    const users = await db.insert(usersTable)
      .values({
        username: 'testuser',
        email: 'test@example.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();
    
    testUserId = users[0].id;
  });

  it('should create a workout progress log', async () => {
    const testInput: CreateProgressLogInput = {
      user_id: testUserId,
      activity_type: 'workout',
      title: 'Morning Gym Session',
      description: 'Full body workout focusing on strength training',
      notes: 'Increased bench press weight by 5lbs'
    };

    const result = await createProgressLog(testInput);

    // Basic field validation
    expect(result.user_id).toEqual(testUserId);
    expect(result.activity_type).toEqual('workout');
    expect(result.title).toEqual('Morning Gym Session');
    expect(result.description).toEqual('Full body workout focusing on strength training');
    expect(result.notes).toEqual('Increased bench press weight by 5lbs');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a skincare progress log', async () => {
    const testInput: CreateProgressLogInput = {
      user_id: testUserId,
      activity_type: 'skincare',
      title: 'Evening Skincare Routine',
      description: 'Applied retinol and moisturizer',
      notes: 'Skin looking smoother after 2 weeks'
    };

    const result = await createProgressLog(testInput);

    expect(result.user_id).toEqual(testUserId);
    expect(result.activity_type).toEqual('skincare');
    expect(result.title).toEqual('Evening Skincare Routine');
    expect(result.description).toEqual('Applied retinol and moisturizer');
    expect(result.notes).toEqual('Skin looking smoother after 2 weeks');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a diet progress log', async () => {
    const testInput: CreateProgressLogInput = {
      user_id: testUserId,
      activity_type: 'diet',
      title: 'Healthy Meal Prep',
      description: 'Prepared meals for the week with lean proteins',
      notes: 'Feeling more energetic with new meal plan'
    };

    const result = await createProgressLog(testInput);

    expect(result.user_id).toEqual(testUserId);
    expect(result.activity_type).toEqual('diet');
    expect(result.title).toEqual('Healthy Meal Prep');
    expect(result.description).toEqual('Prepared meals for the week with lean proteins');
    expect(result.notes).toEqual('Feeling more energetic with new meal plan');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create progress log with null description and notes', async () => {
    const testInput: CreateProgressLogInput = {
      user_id: testUserId,
      activity_type: 'other',
      title: 'General Progress Check',
      description: null,
      notes: null
    };

    const result = await createProgressLog(testInput);

    expect(result.user_id).toEqual(testUserId);
    expect(result.activity_type).toEqual('other');
    expect(result.title).toEqual('General Progress Check');
    expect(result.description).toBeNull();
    expect(result.notes).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save progress log to database', async () => {
    const testInput: CreateProgressLogInput = {
      user_id: testUserId,
      activity_type: 'workout',
      title: 'Test Progress Log',
      description: 'Testing database persistence',
      notes: 'This should be saved to the database'
    };

    const result = await createProgressLog(testInput);

    // Query database to verify the progress log was saved
    const progressLogs = await db.select()
      .from(progressLogsTable)
      .where(eq(progressLogsTable.id, result.id))
      .execute();

    expect(progressLogs).toHaveLength(1);
    expect(progressLogs[0].user_id).toEqual(testUserId);
    expect(progressLogs[0].activity_type).toEqual('workout');
    expect(progressLogs[0].title).toEqual('Test Progress Log');
    expect(progressLogs[0].description).toEqual('Testing database persistence');
    expect(progressLogs[0].notes).toEqual('This should be saved to the database');
    expect(progressLogs[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle foreign key constraint violation gracefully', async () => {
    const testInput: CreateProgressLogInput = {
      user_id: 99999, // Non-existent user ID
      activity_type: 'workout',
      title: 'Invalid User Progress Log',
      description: 'This should fail due to invalid user_id',
      notes: 'Foreign key constraint violation expected'
    };

    await expect(createProgressLog(testInput)).rejects.toThrow(/violates foreign key constraint/i);
  });

  it('should create multiple progress logs for the same user', async () => {
    const testInputs: CreateProgressLogInput[] = [
      {
        user_id: testUserId,
        activity_type: 'workout',
        title: 'Morning Workout',
        description: 'Cardio session',
        notes: '30 minutes on treadmill'
      },
      {
        user_id: testUserId,
        activity_type: 'skincare',
        title: 'Evening Routine',
        description: 'Cleanse and moisturize',
        notes: 'Added new serum to routine'
      },
      {
        user_id: testUserId,
        activity_type: 'diet',
        title: 'Meal Tracking',
        description: 'Logged all meals',
        notes: 'Hit protein goals for the day'
      }
    ];

    const results = await Promise.all(testInputs.map(input => createProgressLog(input)));

    expect(results).toHaveLength(3);
    results.forEach((result, index) => {
      expect(result.user_id).toEqual(testUserId);
      expect(result.activity_type).toEqual(testInputs[index].activity_type);
      expect(result.title).toEqual(testInputs[index].title);
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
    });

    // Verify all progress logs are in the database
    const allProgressLogs = await db.select()
      .from(progressLogsTable)
      .where(eq(progressLogsTable.user_id, testUserId))
      .execute();

    expect(allProgressLogs).toHaveLength(3);
  });
});