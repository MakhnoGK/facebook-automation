import { PostStatus } from '@/types/post.types';
import { PostsQueue } from '@/components/posts/PostsQueue';

export function RejectedPage() {
  return (
    <PostsQueue
      title="Rejected posts"
      description="Posts removed from the queue after moderation review."
      status={PostStatus.REJECTED}
    />
  );
}
