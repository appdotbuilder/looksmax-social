import { db } from '../db';
import { transformationsTable } from '../db/schema';
import { type Transformation } from '../schema';
import { eq, desc } from 'drizzle-orm';

export async function getTransformations(): Promise<Transformation[]> {
  try {
    const results = await db.select()
      .from(transformationsTable)
      .orderBy(desc(transformationsTable.created_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch transformations:', error);
    throw error;
  }
}

export async function getTransformationsByUserId(userId: number): Promise<Transformation[]> {
  try {
    const results = await db.select()
      .from(transformationsTable)
      .where(eq(transformationsTable.user_id, userId))
      .orderBy(desc(transformationsTable.created_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch transformations by user ID:', error);
    throw error;
  }
}

export async function getTransformationById(id: number): Promise<Transformation | null> {
  try {
    const results = await db.select()
      .from(transformationsTable)
      .where(eq(transformationsTable.id, id))
      .execute();

    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error('Failed to fetch transformation by ID:', error);
    throw error;
  }
}