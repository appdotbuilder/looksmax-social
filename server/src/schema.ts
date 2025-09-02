import { z } from 'zod';

// User schema
export const userSchema = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string().email(),
  profile_picture_url: z.string().nullable(),
  bio: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type User = z.infer<typeof userSchema>;

// Input schema for creating users
export const createUserInputSchema = z.object({
  username: z.string().min(3).max(30),
  email: z.string().email(),
  profile_picture_url: z.string().url().nullable(),
  bio: z.string().max(500).nullable(),
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

// Input schema for updating users
export const updateUserInputSchema = z.object({
  id: z.number(),
  username: z.string().min(3).max(30).optional(),
  profile_picture_url: z.string().url().nullable().optional(),
  bio: z.string().max(500).nullable().optional(),
});

export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;

// Post schema
export const postSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  content: z.string(),
  image_urls: z.array(z.string()).nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type Post = z.infer<typeof postSchema>;

// Input schema for creating posts
export const createPostInputSchema = z.object({
  user_id: z.number(),
  content: z.string().max(2000),
  image_urls: z.array(z.string().url()).nullable(),
});

export type CreatePostInput = z.infer<typeof createPostInputSchema>;

// Comment schema
export const commentSchema = z.object({
  id: z.number(),
  post_id: z.number(),
  user_id: z.number(),
  content: z.string(),
  created_at: z.coerce.date(),
});

export type Comment = z.infer<typeof commentSchema>;

// Input schema for creating comments
export const createCommentInputSchema = z.object({
  post_id: z.number(),
  user_id: z.number(),
  content: z.string().max(1000),
});

export type CreateCommentInput = z.infer<typeof createCommentInputSchema>;

// Like schema
export const likeSchema = z.object({
  id: z.number(),
  post_id: z.number(),
  user_id: z.number(),
  created_at: z.coerce.date(),
});

export type Like = z.infer<typeof likeSchema>;

// Input schema for creating likes
export const createLikeInputSchema = z.object({
  post_id: z.number(),
  user_id: z.number(),
});

export type CreateLikeInput = z.infer<typeof createLikeInputSchema>;

// Follow schema
export const followSchema = z.object({
  id: z.number(),
  follower_id: z.number(),
  following_id: z.number(),
  created_at: z.coerce.date(),
});

export type Follow = z.infer<typeof followSchema>;

// Input schema for creating follows
export const createFollowInputSchema = z.object({
  follower_id: z.number(),
  following_id: z.number(),
});

export type CreateFollowInput = z.infer<typeof createFollowInputSchema>;

// Transformation schema for before/after photos
export const transformationSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  before_image_url: z.string(),
  after_image_url: z.string(),
  transformation_date: z.coerce.date().nullable(),
  created_at: z.coerce.date(),
});

export type Transformation = z.infer<typeof transformationSchema>;

// Input schema for creating transformations
export const createTransformationInputSchema = z.object({
  user_id: z.number(),
  title: z.string().max(200),
  description: z.string().max(1000).nullable(),
  before_image_url: z.string().url(),
  after_image_url: z.string().url(),
  transformation_date: z.coerce.date().nullable(),
});

export type CreateTransformationInput = z.infer<typeof createTransformationInputSchema>;

// Progress Log schema for tracking activities
export const progressLogSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  activity_type: z.enum(['workout', 'skincare', 'diet', 'other']),
  title: z.string(),
  description: z.string().nullable(),
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
});

export type ProgressLog = z.infer<typeof progressLogSchema>;

// Input schema for creating progress logs
export const createProgressLogInputSchema = z.object({
  user_id: z.number(),
  activity_type: z.enum(['workout', 'skincare', 'diet', 'other']),
  title: z.string().max(200),
  description: z.string().max(1000).nullable(),
  notes: z.string().max(2000).nullable(),
});

export type CreateProgressLogInput = z.infer<typeof createProgressLogInputSchema>;

// Routine schema for sharing routines
export const routineSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  routine_type: z.enum(['skincare', 'workout', 'diet', 'lifestyle']),
  title: z.string(),
  description: z.string().nullable(),
  steps: z.array(z.string()),
  tags: z.array(z.string()).nullable(),
  is_public: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date(),
});

export type Routine = z.infer<typeof routineSchema>;

// Input schema for creating routines
export const createRoutineInputSchema = z.object({
  user_id: z.number(),
  routine_type: z.enum(['skincare', 'workout', 'diet', 'lifestyle']),
  title: z.string().max(200),
  description: z.string().max(1000).nullable(),
  steps: z.array(z.string().max(500)).min(1),
  tags: z.array(z.string().max(50)).nullable(),
  is_public: z.boolean().default(true),
});

export type CreateRoutineInput = z.infer<typeof createRoutineInputSchema>;

// Input schema for updating routines
export const updateRoutineInputSchema = z.object({
  id: z.number(),
  title: z.string().max(200).optional(),
  description: z.string().max(1000).nullable().optional(),
  steps: z.array(z.string().max(500)).min(1).optional(),
  tags: z.array(z.string().max(50)).nullable().optional(),
  is_public: z.boolean().optional(),
});

export type UpdateRoutineInput = z.infer<typeof updateRoutineInputSchema>;