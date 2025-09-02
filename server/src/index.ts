import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Import schemas
import {
  createUserInputSchema,
  updateUserInputSchema,
  createPostInputSchema,
  createCommentInputSchema,
  createLikeInputSchema,
  createFollowInputSchema,
  createTransformationInputSchema,
  createProgressLogInputSchema,
  createRoutineInputSchema,
  updateRoutineInputSchema
} from './schema';

// Import handlers
import { createUser } from './handlers/create_user';
import { getUsers, getUserById, getUserByUsername } from './handlers/get_users';
import { updateUser } from './handlers/update_user';
import { createPost } from './handlers/create_post';
import { getPosts, getPostById, getPostsByUserId, getFeedForUser } from './handlers/get_posts';
import { createComment } from './handlers/create_comment';
import { getCommentsByPostId } from './handlers/get_comments';
import { createLike, removeLike } from './handlers/create_like';
import { getLikesByPostId, getLikeCount } from './handlers/get_likes';
import { createFollow, removeFollow } from './handlers/create_follow';
import { getFollowers, getFollowing, getFollowerCount, getFollowingCount } from './handlers/get_follows';
import { createTransformation } from './handlers/create_transformation';
import { getTransformations, getTransformationsByUserId, getTransformationById } from './handlers/get_transformations';
import { createProgressLog } from './handlers/create_progress_log';
import { getProgressLogs, getProgressLogsByUserId, getProgressLogsByUserIdAndType } from './handlers/get_progress_logs';
import { createRoutine } from './handlers/create_routine';
import { getRoutines, getRoutinesByUserId, getPublicRoutinesByType, getRoutineById } from './handlers/get_routines';
import { updateRoutine } from './handlers/update_routine';
import { z } from 'zod';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User routes
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),
  
  getUsers: publicProcedure
    .query(() => getUsers()),
  
  getUserById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getUserById(input.id)),
  
  getUserByUsername: publicProcedure
    .input(z.object({ username: z.string() }))
    .query(({ input }) => getUserByUsername(input.username)),
  
  updateUser: publicProcedure
    .input(updateUserInputSchema)
    .mutation(({ input }) => updateUser(input)),

  // Post routes
  createPost: publicProcedure
    .input(createPostInputSchema)
    .mutation(({ input }) => createPost(input)),
  
  getPosts: publicProcedure
    .query(() => getPosts()),
  
  getPostById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getPostById(input.id)),
  
  getPostsByUserId: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getPostsByUserId(input.userId)),
  
  getFeedForUser: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getFeedForUser(input.userId)),

  // Comment routes
  createComment: publicProcedure
    .input(createCommentInputSchema)
    .mutation(({ input }) => createComment(input)),
  
  getCommentsByPostId: publicProcedure
    .input(z.object({ postId: z.number() }))
    .query(({ input }) => getCommentsByPostId(input.postId)),

  // Like routes
  createLike: publicProcedure
    .input(createLikeInputSchema)
    .mutation(({ input }) => createLike(input)),
  
  removeLike: publicProcedure
    .input(z.object({ postId: z.number(), userId: z.number() }))
    .mutation(({ input }) => removeLike(input.postId, input.userId)),
  
  getLikesByPostId: publicProcedure
    .input(z.object({ postId: z.number() }))
    .query(({ input }) => getLikesByPostId(input.postId)),
  
  getLikeCount: publicProcedure
    .input(z.object({ postId: z.number() }))
    .query(({ input }) => getLikeCount(input.postId)),

  // Follow routes
  createFollow: publicProcedure
    .input(createFollowInputSchema)
    .mutation(({ input }) => createFollow(input)),
  
  removeFollow: publicProcedure
    .input(z.object({ followerId: z.number(), followingId: z.number() }))
    .mutation(({ input }) => removeFollow(input.followerId, input.followingId)),
  
  getFollowers: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getFollowers(input.userId)),
  
  getFollowing: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getFollowing(input.userId)),
  
  getFollowerCount: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getFollowerCount(input.userId)),
  
  getFollowingCount: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getFollowingCount(input.userId)),

  // Transformation routes
  createTransformation: publicProcedure
    .input(createTransformationInputSchema)
    .mutation(({ input }) => createTransformation(input)),
  
  getTransformations: publicProcedure
    .query(() => getTransformations()),
  
  getTransformationsByUserId: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getTransformationsByUserId(input.userId)),
  
  getTransformationById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getTransformationById(input.id)),

  // Progress Log routes
  createProgressLog: publicProcedure
    .input(createProgressLogInputSchema)
    .mutation(({ input }) => createProgressLog(input)),
  
  getProgressLogs: publicProcedure
    .query(() => getProgressLogs()),
  
  getProgressLogsByUserId: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getProgressLogsByUserId(input.userId)),
  
  getProgressLogsByUserIdAndType: publicProcedure
    .input(z.object({ 
      userId: z.number(), 
      activityType: z.enum(['workout', 'skincare', 'diet', 'other'])
    }))
    .query(({ input }) => getProgressLogsByUserIdAndType(input.userId, input.activityType)),

  // Routine routes
  createRoutine: publicProcedure
    .input(createRoutineInputSchema)
    .mutation(({ input }) => createRoutine(input)),
  
  getRoutines: publicProcedure
    .query(() => getRoutines()),
  
  getRoutinesByUserId: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getRoutinesByUserId(input.userId)),
  
  getPublicRoutinesByType: publicProcedure
    .input(z.object({ 
      routineType: z.enum(['skincare', 'workout', 'diet', 'lifestyle'])
    }))
    .query(({ input }) => getPublicRoutinesByType(input.routineType)),
  
  getRoutineById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getRoutineById(input.id)),
  
  updateRoutine: publicProcedure
    .input(updateRoutineInputSchema)
    .mutation(({ input }) => updateRoutine(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();