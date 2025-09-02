import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, transformationsTable } from '../db/schema';
import { type CreateTransformationInput } from '../schema';
import { createTransformation } from '../handlers/create_transformation';
import { eq } from 'drizzle-orm';

describe('createTransformation', () => {
  let testUserId: number;

  beforeEach(async () => {
    await createDB();
    
    // Create a test user first (required for foreign key)
    const userResult = await db.insert(usersTable)
      .values({
        username: 'testuser',
        email: 'test@example.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();
    
    testUserId = userResult[0].id;
  });

  afterEach(resetDB);

  it('should create a transformation with all fields', async () => {
    const testInput: CreateTransformationInput = {
      user_id: testUserId,
      title: 'My Weight Loss Journey',
      description: 'Lost 30 pounds through diet and exercise',
      before_image_url: 'https://example.com/before.jpg',
      after_image_url: 'https://example.com/after.jpg',
      transformation_date: new Date('2024-01-15')
    };

    const result = await createTransformation(testInput);

    // Basic field validation
    expect(result.id).toBeDefined();
    expect(result.user_id).toEqual(testUserId);
    expect(result.title).toEqual('My Weight Loss Journey');
    expect(result.description).toEqual('Lost 30 pounds through diet and exercise');
    expect(result.before_image_url).toEqual('https://example.com/before.jpg');
    expect(result.after_image_url).toEqual('https://example.com/after.jpg');
    expect(result.transformation_date).toBeInstanceOf(Date);
    expect(result.transformation_date?.toISOString()).toEqual('2024-01-15T00:00:00.000Z');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a transformation with minimal fields', async () => {
    const testInput: CreateTransformationInput = {
      user_id: testUserId,
      title: 'Skincare Progress',
      description: null,
      before_image_url: 'https://example.com/before2.jpg',
      after_image_url: 'https://example.com/after2.jpg',
      transformation_date: null
    };

    const result = await createTransformation(testInput);

    expect(result.user_id).toEqual(testUserId);
    expect(result.title).toEqual('Skincare Progress');
    expect(result.description).toBeNull();
    expect(result.before_image_url).toEqual('https://example.com/before2.jpg');
    expect(result.after_image_url).toEqual('https://example.com/after2.jpg');
    expect(result.transformation_date).toBeNull();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save transformation to database', async () => {
    const testInput: CreateTransformationInput = {
      user_id: testUserId,
      title: 'Fitness Transformation',
      description: 'Built muscle and lost fat',
      before_image_url: 'https://example.com/before3.jpg',
      after_image_url: 'https://example.com/after3.jpg',
      transformation_date: new Date('2024-02-20')
    };

    const result = await createTransformation(testInput);

    // Query database to verify the transformation was saved
    const transformations = await db.select()
      .from(transformationsTable)
      .where(eq(transformationsTable.id, result.id))
      .execute();

    expect(transformations).toHaveLength(1);
    const savedTransformation = transformations[0];
    expect(savedTransformation.user_id).toEqual(testUserId);
    expect(savedTransformation.title).toEqual('Fitness Transformation');
    expect(savedTransformation.description).toEqual('Built muscle and lost fat');
    expect(savedTransformation.before_image_url).toEqual('https://example.com/before3.jpg');
    expect(savedTransformation.after_image_url).toEqual('https://example.com/after3.jpg');
    expect(savedTransformation.transformation_date).toBeInstanceOf(Date);
    expect(savedTransformation.created_at).toBeInstanceOf(Date);
  });

  it('should handle foreign key constraint when user does not exist', async () => {
    const testInput: CreateTransformationInput = {
      user_id: 99999, // Non-existent user ID
      title: 'Invalid User Test',
      description: null,
      before_image_url: 'https://example.com/before4.jpg',
      after_image_url: 'https://example.com/after4.jpg',
      transformation_date: null
    };

    await expect(createTransformation(testInput)).rejects.toThrow(/foreign key constraint/i);
  });

  it('should create multiple transformations for the same user', async () => {
    const testInput1: CreateTransformationInput = {
      user_id: testUserId,
      title: 'First Transformation',
      description: 'Beginning of journey',
      before_image_url: 'https://example.com/before5.jpg',
      after_image_url: 'https://example.com/after5.jpg',
      transformation_date: new Date('2024-01-01')
    };

    const testInput2: CreateTransformationInput = {
      user_id: testUserId,
      title: 'Second Transformation',
      description: 'Continuing progress',
      before_image_url: 'https://example.com/before6.jpg',
      after_image_url: 'https://example.com/after6.jpg',
      transformation_date: new Date('2024-03-01')
    };

    const result1 = await createTransformation(testInput1);
    const result2 = await createTransformation(testInput2);

    expect(result1.id).not.toEqual(result2.id);
    expect(result1.user_id).toEqual(testUserId);
    expect(result2.user_id).toEqual(testUserId);
    expect(result1.title).toEqual('First Transformation');
    expect(result2.title).toEqual('Second Transformation');

    // Verify both are saved in database
    const allTransformations = await db.select()
      .from(transformationsTable)
      .where(eq(transformationsTable.user_id, testUserId))
      .execute();

    expect(allTransformations).toHaveLength(2);
  });
});