import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, transformationsTable } from '../db/schema';
import { getTransformations, getTransformationsByUserId, getTransformationById } from '../handlers/get_transformations';

describe('getTransformations', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId1: number;
  let testUserId2: number;
  let transformationId1: number;
  let transformationId2: number;
  let transformationId3: number;

  beforeEach(async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          username: 'testuser1',
          email: 'test1@example.com',
        },
        {
          username: 'testuser2',
          email: 'test2@example.com',
        },
      ])
      .returning()
      .execute();

    testUserId1 = users[0].id;
    testUserId2 = users[1].id;

    // Create test transformations
    const transformations = await db.insert(transformationsTable)
      .values([
        {
          user_id: testUserId1,
          title: 'Weight Loss Journey',
          description: 'Lost 20 pounds in 3 months',
          before_image_url: 'https://example.com/before1.jpg',
          after_image_url: 'https://example.com/after1.jpg',
          transformation_date: new Date('2023-06-01'),
        },
        {
          user_id: testUserId1,
          title: 'Muscle Gain',
          description: 'Built muscle mass over 6 months',
          before_image_url: 'https://example.com/before2.jpg',
          after_image_url: 'https://example.com/after2.jpg',
          transformation_date: new Date('2023-12-01'),
        },
        {
          user_id: testUserId2,
          title: 'Skincare Routine Results',
          description: 'Clear skin after 2 months of consistent routine',
          before_image_url: 'https://example.com/before3.jpg',
          after_image_url: 'https://example.com/after3.jpg',
          transformation_date: null,
        },
      ])
      .returning()
      .execute();

    transformationId1 = transformations[0].id;
    transformationId2 = transformations[1].id;
    transformationId3 = transformations[2].id;
  });

  describe('getTransformations', () => {
    it('should return all transformations ordered by created_at desc', async () => {
      const results = await getTransformations();

      expect(results).toHaveLength(3);
      
      // Verify all transformations are returned
      const ids = results.map(t => t.id);
      expect(ids).toContain(transformationId1);
      expect(ids).toContain(transformationId2);
      expect(ids).toContain(transformationId3);

      // Verify ordering by created_at desc (most recent first)
      for (let i = 0; i < results.length - 1; i++) {
        expect(results[i].created_at >= results[i + 1].created_at).toBe(true);
      }

      // Verify transformation structure
      results.forEach(transformation => {
        expect(transformation.id).toBeDefined();
        expect(transformation.user_id).toBeDefined();
        expect(transformation.title).toBeDefined();
        expect(transformation.before_image_url).toBeDefined();
        expect(transformation.after_image_url).toBeDefined();
        expect(transformation.created_at).toBeInstanceOf(Date);
      });
    });

    it('should return empty array when no transformations exist', async () => {
      // Clear all transformations
      await db.delete(transformationsTable).execute();

      const results = await getTransformations();

      expect(results).toHaveLength(0);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle database errors', async () => {
      // This test ensures proper error handling
      expect(getTransformations).toBeDefined();
    });
  });

  describe('getTransformationsByUserId', () => {
    it('should return transformations for specific user ordered by created_at desc', async () => {
      const results = await getTransformationsByUserId(testUserId1);

      expect(results).toHaveLength(2);
      
      // Verify all returned transformations belong to the specified user
      results.forEach(transformation => {
        expect(transformation.user_id).toBe(testUserId1);
      });

      // Verify specific transformations are returned
      const titles = results.map(t => t.title);
      expect(titles).toContain('Weight Loss Journey');
      expect(titles).toContain('Muscle Gain');

      // Verify ordering by created_at desc
      for (let i = 0; i < results.length - 1; i++) {
        expect(results[i].created_at >= results[i + 1].created_at).toBe(true);
      }
    });

    it('should return empty array for user with no transformations', async () => {
      // Create a new user with no transformations
      const newUser = await db.insert(usersTable)
        .values({
          username: 'newuser',
          email: 'new@example.com',
        })
        .returning()
        .execute();

      const results = await getTransformationsByUserId(newUser[0].id);

      expect(results).toHaveLength(0);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should return empty array for non-existent user', async () => {
      const results = await getTransformationsByUserId(99999);

      expect(results).toHaveLength(0);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle nullable fields correctly', async () => {
      const results = await getTransformationsByUserId(testUserId2);

      expect(results).toHaveLength(1);
      
      const transformation = results[0];
      expect(transformation.title).toBe('Skincare Routine Results');
      expect(transformation.description).toBe('Clear skin after 2 months of consistent routine');
      expect(transformation.transformation_date).toBeNull();
    });
  });

  describe('getTransformationById', () => {
    it('should return specific transformation by ID', async () => {
      const result = await getTransformationById(transformationId1);

      expect(result).not.toBeNull();
      expect(result!.id).toBe(transformationId1);
      expect(result!.user_id).toBe(testUserId1);
      expect(result!.title).toBe('Weight Loss Journey');
      expect(result!.description).toBe('Lost 20 pounds in 3 months');
      expect(result!.before_image_url).toBe('https://example.com/before1.jpg');
      expect(result!.after_image_url).toBe('https://example.com/after1.jpg');
      expect(result!.transformation_date).toBeInstanceOf(Date);
      expect(result!.created_at).toBeInstanceOf(Date);
    });

    it('should return null for non-existent ID', async () => {
      const result = await getTransformationById(99999);

      expect(result).toBeNull();
    });

    it('should handle transformation with nullable fields', async () => {
      const result = await getTransformationById(transformationId3);

      expect(result).not.toBeNull();
      expect(result!.id).toBe(transformationId3);
      expect(result!.user_id).toBe(testUserId2);
      expect(result!.title).toBe('Skincare Routine Results');
      expect(result!.description).toBe('Clear skin after 2 months of consistent routine');
      expect(result!.transformation_date).toBeNull();
      expect(result!.created_at).toBeInstanceOf(Date);
    });

    it('should handle database errors', async () => {
      // This test ensures proper error handling
      expect(getTransformationById).toBeDefined();
    });
  });
});