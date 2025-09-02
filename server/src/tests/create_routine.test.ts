import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { routinesTable, usersTable } from '../db/schema';
import { type CreateRoutineInput } from '../schema';
import { createRoutine } from '../handlers/create_routine';
import { eq } from 'drizzle-orm';

// Test user data
const testUser = {
  username: 'testuser',
  email: 'test@example.com',
  profile_picture_url: null,
  bio: null
};

// Complete test input with all fields
const testRoutineInput: CreateRoutineInput = {
  user_id: 1, // Will be set after user creation
  routine_type: 'skincare',
  title: 'Morning Skincare Routine',
  description: 'A simple morning skincare routine for glowing skin',
  steps: [
    'Cleanse with gentle cleanser',
    'Apply vitamin C serum',
    'Moisturize with lightweight cream',
    'Apply SPF 30+ sunscreen'
  ],
  tags: ['morning', 'skincare', 'vitamin-c', 'spf'],
  is_public: true
};

describe('createRoutine', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a routine with all fields', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    
    const routineInput = { ...testRoutineInput, user_id: userResult[0].id };
    const result = await createRoutine(routineInput);

    // Basic field validation
    expect(result.user_id).toEqual(userResult[0].id);
    expect(result.routine_type).toEqual('skincare');
    expect(result.title).toEqual('Morning Skincare Routine');
    expect(result.description).toEqual('A simple morning skincare routine for glowing skin');
    expect(result.steps).toEqual([
      'Cleanse with gentle cleanser',
      'Apply vitamin C serum',
      'Moisturize with lightweight cream',
      'Apply SPF 30+ sunscreen'
    ]);
    expect(result.tags).toEqual(['morning', 'skincare', 'vitamin-c', 'spf']);
    expect(result.is_public).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a routine with null tags', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const routineInput = { 
      ...testRoutineInput, 
      user_id: userResult[0].id,
      tags: null 
    };
    const result = await createRoutine(routineInput);

    expect(result.tags).toBeNull();
    expect(result.steps).toEqual(testRoutineInput.steps);
    expect(result.title).toEqual(testRoutineInput.title);
  });

  it('should create a private routine', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const routineInput = { 
      ...testRoutineInput, 
      user_id: userResult[0].id,
      is_public: false 
    };
    const result = await createRoutine(routineInput);

    expect(result.is_public).toEqual(false);
    expect(result.user_id).toEqual(userResult[0].id);
  });

  it('should save routine to database correctly', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const routineInput = { ...testRoutineInput, user_id: userResult[0].id };
    const result = await createRoutine(routineInput);

    // Query database to verify routine was saved
    const routines = await db.select()
      .from(routinesTable)
      .where(eq(routinesTable.id, result.id))
      .execute();

    expect(routines).toHaveLength(1);
    expect(routines[0].title).toEqual('Morning Skincare Routine');
    expect(routines[0].routine_type).toEqual('skincare');
    expect(routines[0].user_id).toEqual(userResult[0].id);
    expect(routines[0].is_public).toEqual(true);
    expect(routines[0].created_at).toBeInstanceOf(Date);
    expect(routines[0].updated_at).toBeInstanceOf(Date);
    
    // Verify JSON fields are stored correctly
    expect(JSON.parse(routines[0].steps)).toEqual(testRoutineInput.steps);
    expect(JSON.parse(routines[0].tags!)).toEqual(testRoutineInput.tags);
  });

  it('should handle different routine types', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const workoutInput = {
      user_id: userResult[0].id,
      routine_type: 'workout' as const,
      title: 'Full Body Workout',
      description: 'Strength training routine for all muscle groups',
      steps: ['Warm-up 10 minutes', 'Push-ups 3x12', 'Squats 3x15', 'Cool down'],
      tags: ['workout', 'strength', 'full-body'],
      is_public: true
    };

    const result = await createRoutine(workoutInput);

    expect(result.routine_type).toEqual('workout');
    expect(result.title).toEqual('Full Body Workout');
    expect(result.steps).toEqual(workoutInput.steps);
  });

  it('should throw error when user does not exist', async () => {
    const invalidInput = { ...testRoutineInput, user_id: 999 };

    await expect(createRoutine(invalidInput)).rejects.toThrow(/User with id 999 does not exist/i);
  });

  it('should handle null description', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const routineInput = { 
      ...testRoutineInput, 
      user_id: userResult[0].id,
      description: null 
    };
    const result = await createRoutine(routineInput);

    expect(result.description).toBeNull();
    expect(result.title).toEqual(testRoutineInput.title);
    expect(result.steps).toEqual(testRoutineInput.steps);
  });

  it('should handle empty tags array', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const routineInput = { 
      ...testRoutineInput, 
      user_id: userResult[0].id,
      tags: [] 
    };
    const result = await createRoutine(routineInput);

    expect(result.tags).toEqual([]);
    expect(Array.isArray(result.tags)).toBe(true);
  });
});