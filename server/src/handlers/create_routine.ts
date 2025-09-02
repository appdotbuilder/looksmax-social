import { db } from '../db';
import { routinesTable, usersTable } from '../db/schema';
import { type CreateRoutineInput, type Routine } from '../schema';
import { eq } from 'drizzle-orm';

export const createRoutine = async (input: CreateRoutineInput): Promise<Routine> => {
  try {
    // Verify the user exists to prevent foreign key constraint violations
    const userExists = await db.select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .execute();

    if (userExists.length === 0) {
      throw new Error(`User with id ${input.user_id} does not exist`);
    }

    // Insert routine record
    const result = await db.insert(routinesTable)
      .values({
        user_id: input.user_id,
        routine_type: input.routine_type,
        title: input.title,
        description: input.description,
        steps: JSON.stringify(input.steps), // Convert array to JSON string
        tags: input.tags ? JSON.stringify(input.tags) : null, // Handle nullable tags
        is_public: input.is_public
      })
      .returning()
      .execute();

    // Convert JSON strings back to arrays before returning
    const routine = result[0];
    return {
      ...routine,
      steps: JSON.parse(routine.steps), // Convert JSON string back to array
      tags: routine.tags ? JSON.parse(routine.tags) : null // Handle nullable tags
    };
  } catch (error) {
    console.error('Routine creation failed:', error);
    throw error;
  }
};