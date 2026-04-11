import { useEffect, useState } from 'react';
import { Loader2Icon, LightbulbIcon } from 'lucide-react';
import { useUpdatePostMutation } from '@/hooks/usePostMutation';
import type { Post } from '@/types/post.types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { PostImagesTab } from './PostImagesTab';
import { PostVersionsTab } from './PostVersionsTab';

interface PostEditorProps {
  post: Post;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PostEditor({ post, open, onOpenChange }: PostEditorProps) {
  const [generatedText, setGeneratedText] = useState(post.generatedText ?? '');
  const [activeTab, setActiveTab] = useState('content');
  const updateMutation = useUpdatePostMutation();

  useEffect(() => {
    if (!open) {
      return;
    }

    setGeneratedText(post.generatedText ?? '');
    setActiveTab('content');
  }, [open, post.generatedText]);

  const generatedTextCount = generatedText.length;
  const isPending = updateMutation.isPending;
  const hasChanges = generatedText !== (post.generatedText ?? '');

  async function handleSave() {
    await updateMutation.mutateAsync({
      post,
      payload: {
        generatedText,
      },
    });

    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl">
        <DialogHeader className="space-y-2">
          <DialogTitle>Edit post</DialogTitle>
          <DialogDescription>
            {post.sourceTitle}
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex w-full flex-col space-y-4"
        >
          <TabsList className="inline-flex w-fit max-w-full shrink-0 justify-start self-start overflow-x-auto bg-muted p-1">
            <TabsTrigger className="flex-none" value="content">Контент</TabsTrigger>
            <TabsTrigger className="flex-none" value="versions">Версії тексту</TabsTrigger>
            <TabsTrigger className="flex-none" value="images">Зображення</TabsTrigger>
          </TabsList>

          <TabsContent value="content" className="mt-0 space-y-3">
            <div className="space-y-3">
              <Textarea
                id="generatedText"
                value={generatedText}
                onChange={(event) => setGeneratedText(event.target.value)}
                rows={8}
                className="min-h-48 resize-none text-sm leading-relaxed"
              />
              <div className="flex items-center justify-between gap-4">
                <div className="min-h-5 flex-1">
                  {post.scorerImprovement ? (
                    <div className="inline-flex items-center gap-2 rounded-md border bg-muted px-3 py-2 text-xs text-muted-foreground">
                      <LightbulbIcon className="size-3.5" />
                      <span>{post.scorerImprovement}</span>
                    </div>
                  ) : null}
                </div>
                <span
                  className={cn(
                    'text-xs text-muted-foreground',
                    generatedTextCount > 1800 && 'text-destructive',
                  )}
                >
                  {generatedTextCount}/2000
                </span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="versions" className="mt-0">
            <PostVersionsTab
              postId={post.id}
              fallbackImprovementHint={post.scorerImprovement}
            />
          </TabsContent>

          <TabsContent value="images" className="mt-0">
            <PostImagesTab postId={post.id} sourceTitle={post.sourceTitle} />
          </TabsContent>
        </Tabs>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            variant="outline"
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          {activeTab === 'content' ? (
            <Button
              type="button"
              onClick={() => void handleSave()}
              disabled={!hasChanges || isPending}
            >
              {isPending ? (
                <>
                  <Loader2Icon className="animate-spin" />
                  Saving changes
                </>
              ) : (
                'Save changes'
              )}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
