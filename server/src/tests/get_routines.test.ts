import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { routinesTable, usersTable } from '../db/schema';
import { type CreateUserInput, type CreateRoutineInput } from '../schema';
import { getRoutines, getRoutinesByUserId, getPublicRoutinesByType, getRoutineById } from '../handlers/get_routines';
import { eq } from 'drizzle-orm';

// Test user input
const testUser: CreateUserInput = {
  username: 'testuser',
  email: 'test@example.com',
  profile_picture_url: null,
  bio: null,
};

const testUser2: CreateUserInput = {
  username: 'user2',
  email: 'user2@example.com',
  profile_picture_url: null,
  bio: null,
};

// Test routine inputs
const testRoutine1: CreateRoutineInput = {
  user_id: 1,
  routine_type: 'skincare',
  title: 'Morning Skincare',
  description: 'My daily morning routine',
  steps: ['Cleanse', 'Toner', 'Moisturizer', 'Sunscreen'],
  tags: ['morning', 'daily'],
  is_public: true,
};

const testRoutine2: CreateRoutineInput = {
  user_id: 1,
  routine_type: 'workout',
  title: 'Upper Body Workout',
  description: 'Strength training for upper body',
  steps: ['Warm-up', 'Push-ups', 'Pull-ups', 'Cool down'],
  tags: ['strength', 'upper-body'],
  is_public: false, // Private routine
};

const testRoutine3: CreateRoutineInput = {
  user_id: 2,
  routine_type: 'skincare',
  title: 'Evening Skincare',
  description: 'Nighttime routine',
  steps: ['Remove makeup', 'Cleanse', 'Serum', 'Night cream'],
  tags: ['evening', 'hydrating'],
  is_public: true,
};

const testRoutineNoTags: CreateRoutineInput = {
  user_id: 1,
  routine_type: 'diet',
  title: 'Healthy Eating',
  description: 'Basic nutrition plan',
  steps: ['Breakfast', 'Lunch', 'Dinner'],
  tags: null, // No tags
  is_public: true,
};

describe('getRoutines', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no routines exist', async () => {
    const result = await getRoutines();
    expect(result).toEqual([]);
  });

  it('should fetch all public routines', async () => {
    // Create test users
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(usersTable).values(testUser2).execute();

    // Create test routines
    await db.insert(routinesTable).values({
      ...testRoutine1,
      steps: JSON.stringify(testRoutine1.steps),
      tags: JSON.stringify(testRoutine1.tags),
    }).execute();

    await db.insert(routinesTable).values({
      ...testRoutine2,
      steps: JSON.stringify(testRoutine2.steps),
      tags: JSON.stringify(testRoutine2.tags),
    }).execute();

    await db.insert(routinesTable).values({
      ...testRoutine3,
      steps: JSON.stringify(testRoutine3.steps),
      tags: JSON.stringify(testRoutine3.tags),
    }).execute();

    const result = await getRoutines();

    // Should only return public routines (2 routines)
    expect(result).toHaveLength(2);
    
    // Check that all returned routines are public
    result.forEach(routine => {
      expect(routine.is_public).toBe(true);
    });

    // Check that steps and tags are properly parsed
    const skincare1 = result.find(r => r.title === 'Morning Skincare');
    const skincare2 = result.find(r => r.title === 'Evening Skincare');
    
    expect(skincare1).toBeDefined();
    expect(skincare1!.steps).toEqual(['Cleanse', 'Toner', 'Moisturizer', 'Sunscreen']);
    expect(skincare1!.tags).toEqual(['morning', 'daily']);
    
    expect(skincare2).toBeDefined();
    expect(skincare2!.steps).toEqual(['Remove makeup', 'Cleanse', 'Serum', 'Night cream']);
    expect(skincare2!.tags).toEqual(['evening', 'hydrating']);
  });

  it('should handle routines with null tags correctly', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    // Create routine with null tags
    await db.insert(routinesTable).values({
      ...testRoutineNoTags,
      steps: JSON.stringify(testRoutineNoTags.steps),
      tags: null,
    }).execute();

    const result = await getRoutines();

    expect(result).toHaveLength(1);
    expect(result[0].tags).toBeNull();
    expect(result[0].steps).toEqual(['Breakfast', 'Lunch', 'Dinner']);
  });
});

describe('getRoutinesByUserId', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when user has no routines', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    const result = await getRoutinesByUserId(1);
    expect(result).toEqual([]);
  });

  it('should fetch all routines by specific user including private ones', async () => {
    // Create test users
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(usersTable).values(testUser2).execute();

    // Create test routines
    await db.insert(routinesTable).values({
      ...testRoutine1,
      steps: JSON.stringify(testRoutine1.steps),
      tags: JSON.stringify(testRoutine1.tags),
    }).execute();

    await db.insert(routinesTable).values({
      ...testRoutine2,
      steps: JSON.stringify(testRoutine2.steps),
      tags: JSON.stringify(testRoutine2.tags),
    }).execute();

    await db.insert(routinesTable).values({
      ...testRoutine3,
      steps: JSON.stringify(testRoutine3.steps),
      tags: JSON.stringify(testRoutine3.tags),
    }).execute();

    // Get routines for user 1 (should include both public and private)
    const user1Routines = await getRoutinesByUserId(1);
    expect(user1Routines).toHaveLength(2);
    
    const titles = user1Routines.map(r => r.title);
    expect(titles).toContain('Morning Skincare');
    expect(titles).toContain('Upper Body Workout');

    // Get routines for user 2
    const user2Routines = await getRoutinesByUserId(2);
    expect(user2Routines).toHaveLength(1);
    expect(user2Routines[0].title).toBe('Evening Skincare');
  });

  it('should return empty array for non-existent user', async () => {
    const result = await getRoutinesByUserId(999);
    expect(result).toEqual([]);
  });
});

describe('getPublicRoutinesByType', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no routines of specified type exist', async () => {
    const result = await getPublicRoutinesByType('lifestyle');
    expect(result).toEqual([]);
  });

  it('should fetch only public routines of specified type', async () => {
    // Create test users
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(usersTable).values(testUser2).execute();

    // Create test routines
    await db.insert(routinesTable).values({
      ...testRoutine1,
      steps: JSON.stringify(testRoutine1.steps),
      tags: JSON.stringify(testRoutine1.tags),
    }).execute();

    await db.insert(routinesTable).values({
      ...testRoutine2,
      steps: JSON.stringify(testRoutine2.steps),
      tags: JSON.stringify(testRoutine2.tags),
    }).execute();

    await db.insert(routinesTable).values({
      ...testRoutine3,
      steps: JSON.stringify(testRoutine3.steps),
      tags: JSON.stringify(testRoutine3.tags),
    }).execute();

    // Get skincare routines - should only return public ones
    const skincareRoutines = await getPublicRoutinesByType('skincare');
    expect(skincareRoutines).toHaveLength(2);
    
    const titles = skincareRoutines.map(r => r.title);
    expect(titles).toContain('Morning Skincare');
    expect(titles).toContain('Evening Skincare');
    
    // All should be public and skincare type
    skincareRoutines.forEach(routine => {
      expect(routine.is_public).toBe(true);
      expect(routine.routine_type).toBe('skincare');
    });

    // Get workout routines - should be empty since the workout routine is private
    const workoutRoutines = await getPublicRoutinesByType('workout');
    expect(workoutRoutines).toEqual([]);
  });

  it('should filter correctly by all routine types', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    // Create routines of different types
    const workoutRoutine: CreateRoutineInput = {
      user_id: 1,
      routine_type: 'workout',
      title: 'Full Body Workout',
      description: 'Complete workout',
      steps: ['Warm-up', 'Exercise', 'Cool-down'],
      tags: ['fitness'],
      is_public: true,
    };

    const dietRoutine: CreateRoutineInput = {
      user_id: 1,
      routine_type: 'diet',
      title: 'Keto Diet',
      description: 'Low carb diet plan',
      steps: ['Plan meals', 'Track macros'],
      tags: ['keto', 'low-carb'],
      is_public: true,
    };

    const lifestyleRoutine: CreateRoutineInput = {
      user_id: 1,
      routine_type: 'lifestyle',
      title: 'Morning Routine',
      description: 'Daily morning habits',
      steps: ['Wake up', 'Meditate', 'Exercise'],
      tags: ['morning', 'habits'],
      is_public: true,
    };

    await db.insert(routinesTable).values({
      ...workoutRoutine,
      steps: JSON.stringify(workoutRoutine.steps),
      tags: JSON.stringify(workoutRoutine.tags),
    }).execute();

    await db.insert(routinesTable).values({
      ...dietRoutine,
      steps: JSON.stringify(dietRoutine.steps),
      tags: JSON.stringify(dietRoutine.tags),
    }).execute();

    await db.insert(routinesTable).values({
      ...lifestyleRoutine,
      steps: JSON.stringify(lifestyleRoutine.steps),
      tags: JSON.stringify(lifestyleRoutine.tags),
    }).execute();

    // Test each type
    const workout = await getPublicRoutinesByType('workout');
    expect(workout).toHaveLength(1);
    expect(workout[0].routine_type).toBe('workout');

    const diet = await getPublicRoutinesByType('diet');
    expect(diet).toHaveLength(1);
    expect(diet[0].routine_type).toBe('diet');

    const lifestyle = await getPublicRoutinesByType('lifestyle');
    expect(lifestyle).toHaveLength(1);
    expect(lifestyle[0].routine_type).toBe('lifestyle');
  });
});

describe('getRoutineById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return null when routine does not exist', async () => {
    const result = await getRoutineById(999);
    expect(result).toBeNull();
  });

  it('should fetch specific routine by ID', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    // Create test routine
    const insertResult = await db.insert(routinesTable).values({
      ...testRoutine1,
      steps: JSON.stringify(testRoutine1.steps),
      tags: JSON.stringify(testRoutine1.tags),
    }).returning().execute();

    const routineId = insertResult[0].id;

    const result = await getRoutineById(routineId);

    expect(result).not.toBeNull();
    expect(result!.id).toBe(routineId);
    expect(result!.title).toBe('Morning Skincare');
    expect(result!.description).toBe('My daily morning routine');
    expect(result!.routine_type).toBe('skincare');
    expect(result!.user_id).toBe(1);
    expect(result!.is_public).toBe(true);
    expect(result!.steps).toEqual(['Cleanse', 'Toner', 'Moisturizer', 'Sunscreen']);
    expect(result!.tags).toEqual(['morning', 'daily']);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should handle routine with null tags correctly', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    // Create routine with null tags
    const insertResult = await db.insert(routinesTable).values({
      ...testRoutineNoTags,
      steps: JSON.stringify(testRoutineNoTags.steps),
      tags: null,
    }).returning().execute();

    const routineId = insertResult[0].id;

    const result = await getRoutineById(routineId);

    expect(result).not.toBeNull();
    expect(result!.tags).toBeNull();
    expect(result!.steps).toEqual(['Breakfast', 'Lunch', 'Dinner']);
  });

  it('should return both public and private routines by ID', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    // Create private routine
    const privateResult = await db.insert(routinesTable).values({
      ...testRoutine2,
      steps: JSON.stringify(testRoutine2.steps),
      tags: JSON.stringify(testRoutine2.tags),
    }).returning().execute();

    const privateRoutineId = privateResult[0].id;

    const result = await getRoutineById(privateRoutineId);

    expect(result).not.toBeNull();
    expect(result!.is_public).toBe(false);
    expect(result!.title).toBe('Upper Body Workout');
  });
});