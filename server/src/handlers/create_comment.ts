import { type CreateCommentInput, type Comment } from '../schema';

export async function createComment(input: CreateCommentInput): Promise<Comment> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is creating a new comment on a post.
    return Promise.resolve({
        id: 0, // Placeholder ID
        post_id: input.post_id,
        user_id: input.user_id,
        content: input.content,
        created_at: new Date()
    } as Comment);
}