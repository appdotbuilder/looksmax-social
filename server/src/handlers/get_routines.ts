import { db } from '../db';
import { routinesTable, usersTable } from '../db/schema';
import { type Routine } from '../schema';
import { eq, and, desc } from 'drizzle-orm';

export async function getRoutines(): Promise<Routine[]> {
  try {
    // Fetch all public routines ordered by most recent
    const results = await db.select()
      .from(routinesTable)
      .where(eq(routinesTable.is_public, true))
      .orderBy(desc(routinesTable.created_at))
      .execute();

    return results.map(routine => ({
      ...routine,
      steps: JSON.parse(routine.steps), // Convert JSON string to array
      tags: routine.tags ? JSON.parse(routine.tags) : null, // Convert JSON string to array or null
    }));
  } catch (error) {
    console.error('Failed to fetch routines:', error);
    throw error;
  }
}

export async function getRoutinesByUserId(userId: number): Promise<Routine[]> {
  try {
    // Fetch all routines created by a specific user (both public and private)
    const results = await db.select()
      .from(routinesTable)
      .where(eq(routinesTable.user_id, userId))
      .orderBy(desc(routinesTable.created_at))
      .execute();

    return results.map(routine => ({
      ...routine,
      steps: JSON.parse(routine.steps), // Convert JSON string to array
      tags: routine.tags ? JSON.parse(routine.tags) : null, // Convert JSON string to array or null
    }));
  } catch (error) {
    console.error('Failed to fetch routines by user ID:', error);
    throw error;
  }
}

export async function getPublicRoutinesByType(routineType: 'skincare' | 'workout' | 'diet' | 'lifestyle'): Promise<Routine[]> {
  try {
    // Fetch public routines filtered by type
    const results = await db.select()
      .from(routinesTable)
      .where(
        and(
          eq(routinesTable.is_public, true),
          eq(routinesTable.routine_type, routineType)
        )
      )
      .orderBy(desc(routinesTable.created_at))
      .execute();

    return results.map(routine => ({
      ...routine,
      steps: JSON.parse(routine.steps), // Convert JSON string to array
      tags: routine.tags ? JSON.parse(routine.tags) : null, // Convert JSON string to array or null
    }));
  } catch (error) {
    console.error('Failed to fetch routines by type:', error);
    throw error;
  }
}

export async function getRoutineById(id: number): Promise<Routine | null> {
  try {
    // Fetch a specific routine by ID
    const results = await db.select()
      .from(routinesTable)
      .where(eq(routinesTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const routine = results[0];
    return {
      ...routine,
      steps: JSON.parse(routine.steps), // Convert JSON string to array
      tags: routine.tags ? JSON.parse(routine.tags) : null, // Convert JSON string to array or null
    };
  } catch (error) {
    console.error('Failed to fetch routine by ID:', error);
    throw error;
  }
}