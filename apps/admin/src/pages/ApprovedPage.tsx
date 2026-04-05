import { PostStatus } from '@/types/post.types';
import { PostsQueue } from '@/components/posts/PostsQueue';

export function ApprovedPage() {
  return (
    <PostsQueue
      title="Approved posts"
      description="Posts that already passed moderation and are ready for scheduling or publishing."
      status={PostStatus.APPROVED}
    />
  );
}
