import { db } from '../db';
import { routinesTable } from '../db/schema';
import { type UpdateRoutineInput, type Routine } from '../schema';
import { eq } from 'drizzle-orm';

export const updateRoutine = async (input: UpdateRoutineInput): Promise<Routine | null> => {
  try {
    // Check if routine exists before updating
    const existingRoutine = await db.select()
      .from(routinesTable)
      .where(eq(routinesTable.id, input.id))
      .execute();

    if (existingRoutine.length === 0) {
      return null;
    }

    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.title !== undefined) {
      updateData.title = input.title;
    }

    if (input.description !== undefined) {
      updateData.description = input.description;
    }

    if (input.steps !== undefined) {
      updateData.steps = JSON.stringify(input.steps);
    }

    if (input.tags !== undefined) {
      updateData.tags = input.tags ? JSON.stringify(input.tags) : null;
    }

    if (input.is_public !== undefined) {
      updateData.is_public = input.is_public;
    }

    // Update routine
    const result = await db.update(routinesTable)
      .set(updateData)
      .where(eq(routinesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      return null;
    }

    // Parse JSON fields back to arrays for the return value
    const routine = result[0];
    return {
      ...routine,
      steps: JSON.parse(routine.steps),
      tags: routine.tags ? JSON.parse(routine.tags) : null
    };
  } catch (error) {
    console.error('Routine update failed:', error);
    throw error;
  }
};