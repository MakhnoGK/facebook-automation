import { useState } from 'react';
import { PlusIcon } from 'lucide-react';
import { PostStatus } from '@/types/post.types';
import { NewManualPostDialog } from '@/components/posts/NewManualPostDialog';
import { PostsQueue } from '@/components/posts/PostsQueue';
import { Button } from '@/components/ui/button';

export function QueuePage() {
  const [isManualPostDialogOpen, setIsManualPostDialogOpen] = useState(false);

  return (
    <>
      <PostsQueue
        title="Moderation queue"
        description="Review pending posts, refine copy, and decide what gets published next."
        status={PostStatus.PENDING_REVIEW}
        headerActions={(
          <Button
            type="button"
            onClick={() => setIsManualPostDialogOpen(true)}
          >
            <PlusIcon />
            Новий пост
          </Button>
        )}
      />
      <NewManualPostDialog
        open={isManualPostDialogOpen}
        onOpenChange={setIsManualPostDialogOpen}
      />
    </>
  );
}
