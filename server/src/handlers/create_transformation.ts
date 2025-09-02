import { db } from '../db';
import { transformationsTable } from '../db/schema';
import { type CreateTransformationInput, type Transformation } from '../schema';

export const createTransformation = async (input: CreateTransformationInput): Promise<Transformation> => {
  try {
    // Insert transformation record
    const result = await db.insert(transformationsTable)
      .values({
        user_id: input.user_id,
        title: input.title,
        description: input.description,
        before_image_url: input.before_image_url,
        after_image_url: input.after_image_url,
        transformation_date: input.transformation_date
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Transformation creation failed:', error);
    throw error;
  }
};