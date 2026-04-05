import { PostStatus } from '@/types/post.types';
import { PostsQueue } from '@/components/posts/PostsQueue';

export function QueuePage() {
  return (
    <PostsQueue
      title="Moderation queue"
      description="Review pending posts, refine copy, and decide what gets published next."
      status={PostStatus.PENDING_REVIEW}
    />
  );
}
