import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, routinesTable } from '../db/schema';
import { type UpdateRoutineInput, type CreateUserInput, type CreateRoutineInput } from '../schema';
import { updateRoutine } from '../handlers/update_routine';
import { eq } from 'drizzle-orm';

// Test data
const testUser: CreateUserInput = {
  username: 'testuser',
  email: 'test@example.com',
  profile_picture_url: null,
  bio: null,
};

const testRoutine: CreateRoutineInput = {
  user_id: 1,
  routine_type: 'skincare',
  title: 'Morning Skincare',
  description: 'My daily morning routine',
  steps: ['Cleanser', 'Toner', 'Moisturizer'],
  tags: ['morning', 'basic'],
  is_public: true,
};

describe('updateRoutine', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a routine successfully', async () => {
    // Create user first
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    // Create routine
    const routineResult = await db.insert(routinesTable)
      .values({
        ...testRoutine,
        steps: JSON.stringify(testRoutine.steps),
        tags: JSON.stringify(testRoutine.tags),
      })
      .returning()
      .execute();

    const routineId = routineResult[0].id;

    // Update routine
    const updateInput: UpdateRoutineInput = {
      id: routineId,
      title: 'Updated Morning Skincare',
      description: 'Updated description',
      steps: ['New Cleanser', 'New Toner', 'New Moisturizer', 'Sunscreen'],
      tags: ['morning', 'updated', 'comprehensive'],
      is_public: false,
    };

    const result = await updateRoutine(updateInput);

    // Verify result
    expect(result).not.toBeNull();
    expect(result!.id).toBe(routineId);
    expect(result!.title).toBe('Updated Morning Skincare');
    expect(result!.description).toBe('Updated description');
    expect(result!.steps).toEqual(['New Cleanser', 'New Toner', 'New Moisturizer', 'Sunscreen']);
    expect(result!.tags).toEqual(['morning', 'updated', 'comprehensive']);
    expect(result!.is_public).toBe(false);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should update only provided fields', async () => {
    // Create user first
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    // Create routine
    const routineResult = await db.insert(routinesTable)
      .values({
        ...testRoutine,
        steps: JSON.stringify(testRoutine.steps),
        tags: JSON.stringify(testRoutine.tags),
      })
      .returning()
      .execute();

    const routineId = routineResult[0].id;

    // Update only title and is_public
    const updateInput: UpdateRoutineInput = {
      id: routineId,
      title: 'Partially Updated Routine',
      is_public: false,
    };

    const result = await updateRoutine(updateInput);

    // Verify only specified fields were updated
    expect(result).not.toBeNull();
    expect(result!.title).toBe('Partially Updated Routine');
    expect(result!.description).toBe(testRoutine.description); // Should remain unchanged
    expect(result!.steps).toEqual(testRoutine.steps); // Should remain unchanged
    expect(result!.tags).toEqual(testRoutine.tags); // Should remain unchanged
    expect(result!.is_public).toBe(false); // Should be updated
  });

  it('should handle null tags correctly', async () => {
    // Create user first
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    // Create routine with tags
    const routineResult = await db.insert(routinesTable)
      .values({
        ...testRoutine,
        steps: JSON.stringify(testRoutine.steps),
        tags: JSON.stringify(testRoutine.tags),
      })
      .returning()
      .execute();

    const routineId = routineResult[0].id;

    // Update tags to null
    const updateInput: UpdateRoutineInput = {
      id: routineId,
      tags: null,
    };

    const result = await updateRoutine(updateInput);

    // Verify tags are null
    expect(result).not.toBeNull();
    expect(result!.tags).toBeNull();
  });

  it('should return null for non-existent routine', async () => {
    const updateInput: UpdateRoutineInput = {
      id: 999,
      title: 'Non-existent Routine',
    };

    const result = await updateRoutine(updateInput);

    expect(result).toBeNull();
  });

  it('should save updated routine to database', async () => {
    // Create user first
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    // Create routine
    const routineResult = await db.insert(routinesTable)
      .values({
        ...testRoutine,
        steps: JSON.stringify(testRoutine.steps),
        tags: JSON.stringify(testRoutine.tags),
      })
      .returning()
      .execute();

    const routineId = routineResult[0].id;

    // Update routine
    const updateInput: UpdateRoutineInput = {
      id: routineId,
      title: 'Database Test Routine',
      steps: ['Step 1', 'Step 2'],
    };

    const result = await updateRoutine(updateInput);

    // Verify in database
    const routinesFromDb = await db.select()
      .from(routinesTable)
      .where(eq(routinesTable.id, routineId))
      .execute();

    expect(routinesFromDb).toHaveLength(1);
    expect(routinesFromDb[0].title).toBe('Database Test Routine');
    expect(JSON.parse(routinesFromDb[0].steps)).toEqual(['Step 1', 'Step 2']);
    expect(routinesFromDb[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle updating description to null', async () => {
    // Create user first
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    // Create routine
    const routineResult = await db.insert(routinesTable)
      .values({
        ...testRoutine,
        steps: JSON.stringify(testRoutine.steps),
        tags: JSON.stringify(testRoutine.tags),
      })
      .returning()
      .execute();

    const routineId = routineResult[0].id;

    // Update description to null
    const updateInput: UpdateRoutineInput = {
      id: routineId,
      description: null,
    };

    const result = await updateRoutine(updateInput);

    // Verify description is null
    expect(result).not.toBeNull();
    expect(result!.description).toBeNull();
  });

  it('should update updated_at timestamp', async () => {
    // Create user first
    await db.insert(usersTable)
      .values(testUser)
      .execute();

    // Create routine
    const routineResult = await db.insert(routinesTable)
      .values({
        ...testRoutine,
        steps: JSON.stringify(testRoutine.steps),
        tags: JSON.stringify(testRoutine.tags),
      })
      .returning()
      .execute();

    const routineId = routineResult[0].id;
    const originalUpdatedAt = routineResult[0].updated_at;

    // Wait a moment to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    // Update routine
    const updateInput: UpdateRoutineInput = {
      id: routineId,
      title: 'Timestamp Test',
    };

    const result = await updateRoutine(updateInput);

    // Verify updated_at changed
    expect(result).not.toBeNull();
    expect(result!.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });
});