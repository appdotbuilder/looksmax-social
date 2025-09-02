import { db } from '../db';
import { progressLogsTable } from '../db/schema';
import { type CreateProgressLogInput, type ProgressLog } from '../schema';

export const createProgressLog = async (input: CreateProgressLogInput): Promise<ProgressLog> => {
  try {
    // Insert progress log record
    const result = await db.insert(progressLogsTable)
      .values({
        user_id: input.user_id,
        activity_type: input.activity_type,
        title: input.title,
        description: input.description,
        notes: input.notes
      })
      .returning()
      .execute();

    const progressLog = result[0];
    return progressLog;
  } catch (error) {
    console.error('Progress log creation failed:', error);
    throw error;
  }
};