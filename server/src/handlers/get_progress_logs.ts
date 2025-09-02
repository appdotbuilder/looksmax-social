import { db } from '../db';
import { progressLogsTable } from '../db/schema';
import { type ProgressLog } from '../schema';
import { eq, and, desc } from 'drizzle-orm';

export async function getProgressLogs(): Promise<ProgressLog[]> {
  try {
    const results = await db.select()
      .from(progressLogsTable)
      .orderBy(desc(progressLogsTable.created_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch progress logs:', error);
    throw error;
  }
}

export async function getProgressLogsByUserId(userId: number): Promise<ProgressLog[]> {
  try {
    const results = await db.select()
      .from(progressLogsTable)
      .where(eq(progressLogsTable.user_id, userId))
      .orderBy(desc(progressLogsTable.created_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch progress logs by user ID:', error);
    throw error;
  }
}

export async function getProgressLogsByUserIdAndType(
  userId: number, 
  activityType: 'workout' | 'skincare' | 'diet' | 'other'
): Promise<ProgressLog[]> {
  try {
    const results = await db.select()
      .from(progressLogsTable)
      .where(and(
        eq(progressLogsTable.user_id, userId),
        eq(progressLogsTable.activity_type, activityType)
      ))
      .orderBy(desc(progressLogsTable.created_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch progress logs by user ID and type:', error);
    throw error;
  }
}