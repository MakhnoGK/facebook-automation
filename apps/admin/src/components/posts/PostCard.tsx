import { useState } from 'react';
import {
  CheckIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  LightbulbIcon,
  PencilIcon,
  XIcon,
} from 'lucide-react';
import {
  useApproveMutation,
  usePublishMutation,
  useRejectMutation,
} from '@/hooks/usePostMutation';
import { PostStatus, type Post } from '@/types/post.types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { PostEditor } from './PostEditor';
import { RejectDialog } from './RejectDialog';
import { ScoreDisplay } from './ScoreDisplay';

interface PostCardProps {
  post: Post;
}

function getSourceLabel(sourceName: Post['sourceName']): string {
  switch (sourceName) {
    case 'arxiv':
      return 'arXiv';
    case 'devto':
      return 'Dev.to';
    case 'nasa_apod':
      return 'NASA APOD';
    case 'reddit':
      return 'Reddit';
    case 'manual':
      return 'Manual';
    default:
      return sourceName;
  }
}

function getRecommendationVariant(post: Post): 'default' | 'secondary' | 'destructive' {
  if (post.scorerRecommendation === 'top' || (post.scorerScore ?? 0) >= 8.5) {
    return 'default';
  }

  if (post.scorerRecommendation === 'standard') {
    return 'secondary';
  }

  return 'destructive';
}

export function PostCard({ post }: PostCardProps) {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const approveMutation = useApproveMutation();
  const publishMutation = usePublishMutation();
  const rejectMutation = useRejectMutation();

  const isPendingReview = post.status === PostStatus.PENDING_REVIEW;
  const isApproved = post.status === PostStatus.APPROVED;
  const isApprovePending =
    approveMutation.isPending && approveMutation.variables?.id === post.id;
  const isPublishing =
    publishMutation.isPending && publishMutation.variables?.id === post.id;
  const isRejectPending =
    rejectMutation.isPending && rejectMutation.variables?.post.id === post.id;

  async function handleRejectConfirm(reason?: string) {
    await rejectMutation.mutateAsync({ post, reason });
  }

  return (
    <>
      <Card className="border bg-background shadow-sm">
        <CardHeader className="space-y-4 px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                {getSourceLabel(post.sourceName)}
              </Badge>

              {post.createdBy === 'manual_assisted' ? (
                <Badge variant="secondary">
                  Manual assisted
                </Badge>
              ) : null}

              {post.scorerRecommendation ? (
                <Badge variant={getRecommendationVariant(post)}>
                  {post.scorerRecommendation}
                </Badge>
              ) : null}

              {post.suggestedForGroups ? (
                <Badge variant="secondary">
                  For groups
                </Badge>
              ) : null}

              {(post.imagesCount ?? 0) > 1 ? (
                <Badge variant="outline">
                  🖼 {post.imagesCount}
                </Badge>
              ) : null}

              {(post.contentVersionsCount ?? 0) > 1 ? (
                <Badge variant="outline">
                  📝 v{post.contentVersionsCount}
                </Badge>
              ) : null}
            </div>

            <div className="shrink-0 text-right">
              <p className="text-xs text-muted-foreground">Score</p>
              <p className="text-2xl font-semibold text-foreground">
                {post.scorerScore !== null ? post.scorerScore.toFixed(1) : '--'}
              </p>
            </div>
          </div>

          <p className="truncate text-sm text-muted-foreground" title={post.sourceTitle}>
            {post.sourceTitle}
          </p>
        </CardHeader>

        <CardContent className="space-y-4 px-6 pb-5">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {post.generatedText ?? 'Generated copy is not available yet.'}
          </p>

          {post.imageUrl ? (
            (() => {
              const imageFullUrl = post.imageUrl.startsWith('http')
                ? post.imageUrl
                : `${import.meta.env.VITE_API_URL ?? ''}${post.imageUrl}`;
              return (
                <a
                  href={imageFullUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block overflow-hidden rounded-lg"
                >
                  <img
                    src={imageFullUrl}
                    alt={post.sourceTitle}
                    className="max-h-48 w-full rounded-lg object-cover cursor-pointer"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </a>
              );
            })()
          ) : null}

          <Collapsible defaultOpen className="rounded-lg border">
            <CollapsibleTrigger className="flex w-full items-center justify-between px-4 py-3 text-left text-xs text-muted-foreground hover:text-foreground">
              <span>AI Score Details</span>
              <ChevronDownIcon className="size-4" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <Separator />
              <div className="space-y-3 px-4 py-4">
                <ScoreDisplay dimensions={post.scorerDimensions} />

                {post.scorerReasoning ? (
                  <p className="text-xs italic text-muted-foreground">
                    <span className="font-medium not-italic text-foreground">AI: </span>
                    {post.scorerReasoning}
                  </p>
                ) : null}

                {post.scorerImprovement ? (
                  <div className="flex items-start gap-2 rounded-md border bg-muted px-3 py-2 text-xs text-muted-foreground">
                    <LightbulbIcon className="mt-0.5 size-3.5 shrink-0" />
                    <span>{post.scorerImprovement}</span>
                  </div>
                ) : null}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>

        <CardFooter className="justify-between gap-4 bg-background px-6 py-3">
          <Button variant="ghost" size="sm" asChild>
            <a
              href={post.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground"
            >
              View source
              <ExternalLinkIcon />
            </a>
          </Button>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsEditorOpen(true)}>
              <PencilIcon />
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-muted"
              disabled={post.status === PostStatus.PUBLISHED || isRejectPending}
              onClick={() => setIsRejectDialogOpen(true)}
            >
              <XIcon />
              {isRejectPending ? 'Rejecting...' : 'Reject'}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!isPendingReview || isApprovePending}
              title={
                !isPendingReview
                  ? 'Approve is available only for posts in pending_review status.'
                  : undefined
              }
              onClick={() => void approveMutation.mutateAsync(post)}
            >
              <CheckIcon />
              {isApprovePending ? 'Approving...' : 'Approve'}
            </Button>
            {isApproved ? (
              <Button
                type="button"
                size="sm"
                variant="default"
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => void publishMutation.mutateAsync(post)}
                disabled={isPublishing}
              >
                {isPublishing ? 'Publishing...' : 'Publish →'}
              </Button>
            ) : null}
          </div>
        </CardFooter>
      </Card>

      <PostEditor post={post} open={isEditorOpen} onOpenChange={setIsEditorOpen} />
      <RejectDialog
        open={isRejectDialogOpen}
        onOpenChange={setIsRejectDialogOpen}
        onConfirm={(reason) => void handleRejectConfirm(reason)}
      />
    </>
  );
}
