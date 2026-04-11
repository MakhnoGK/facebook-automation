import { CheckCircle2Icon, SparklesIcon } from 'lucide-react';
import { useActivateVersionMutation, useRegeneratePostMutation } from '@/hooks/usePostVersioning';
import { usePostVersionsQuery } from '@/hooks/usePosts';
import type { PostContentVersion, PostVersionCreatedBy } from '@/types/post.types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface PostVersionsTabProps {
  postId: number;
  fallbackImprovementHint?: string | null;
}

function normalizeImprovementHint(value: string | null | undefined): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed !== '' ? trimmed : null;
}

function formatCreatedBy(createdBy: PostVersionCreatedBy): string {
  switch (createdBy) {
    case 'automated':
      return 'automated';
    case 'scorer_improvement':
      return 'scorer_improvement';
    case 'manual_regeneration':
      return 'manual_regeneration';
    default:
      return createdBy;
  }
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function buildScoreSummary(version: PostContentVersion): string | null {
  if (!version.score) {
    return null;
  }

  const parts: string[] = [];

  if (typeof version.score.value === 'number') {
    parts.push(version.score.value.toFixed(1));
  }

  if (typeof version.score.recommendation === 'string' && version.score.recommendation !== '') {
    parts.push(version.score.recommendation);
  }

  return parts.length > 0 ? parts.join(' • ') : 'Оцінено';
}

function LoadingVersions() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="rounded-xl border p-4">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
          <Skeleton className="mt-3 h-4 w-40" />
          <Skeleton className="mt-4 h-16 w-full" />
        </div>
      ))}
    </div>
  );
}

export function PostVersionsTab({
  postId,
  fallbackImprovementHint = null,
}: PostVersionsTabProps) {
  const versionsQuery = usePostVersionsQuery(postId);
  const activateVersionMutation = useActivateVersionMutation();
  const regenerateMutation = useRegeneratePostMutation();

  if (versionsQuery.isLoading) {
    return <LoadingVersions />;
  }

  if (versionsQuery.isError) {
    return (
      <Card className="border-destructive/30 bg-destructive/5">
        <CardContent className="py-4 text-sm text-destructive">
          Не вдалося завантажити версії тексту.
        </CardContent>
      </Card>
    );
  }

  const versions = versionsQuery.data ?? [];
  const activeVersion = versions.find((version) => version.isActive) ?? null;
  const activeImprovementHint = normalizeImprovementHint(
    activeVersion?.scorerSuggestions ?? fallbackImprovementHint,
  );
  const isTopLevelRegeneratePending =
    regenerateMutation.isPending &&
    regenerateMutation.variables?.postId === postId &&
    regenerateMutation.variables?.improvementHint === activeImprovementHint;

  if (versions.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-8 text-sm text-muted-foreground">
          Для цього поста ще немає версій тексту.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {activeImprovementHint ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                AI-пропозиція для покращення активної версії
              </p>
              <p className="text-sm text-muted-foreground">
                {activeImprovementHint}
              </p>
            </div>

            <Button
              type="button"
              size="sm"
              disabled={isTopLevelRegeneratePending}
              onClick={() =>
                void regenerateMutation.mutateAsync({
                  postId,
                  improvementHint: activeImprovementHint,
                })
              }
            >
              <SparklesIcon className="size-4" />
              {isTopLevelRegeneratePending ? 'Запускаємо...' : 'Покращити з AI'}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {versions.map((version) => {
        const scoreSummary = buildScoreSummary(version);
        const improvementHint = normalizeImprovementHint(
          version.scorerSuggestions ??
            (version.isActive ? fallbackImprovementHint : null),
        );
        const isActivatePending =
          activateVersionMutation.isPending &&
          activateVersionMutation.variables?.versionId === version.id;
        const isRegeneratePending =
          regenerateMutation.isPending &&
          regenerateMutation.variables?.postId === postId &&
          regenerateMutation.variables?.improvementHint === improvementHint;

        return (
          <div
            key={version.id}
            className={cn(
              'rounded-xl border p-4 transition-colors',
              version.isActive && 'border-primary bg-primary/5',
            )}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {formatDateTime(version.createdAt)}
                  </span>
                  <Badge variant="outline">{formatCreatedBy(version.createdBy)}</Badge>
                  {scoreSummary ? <Badge variant="secondary">{scoreSummary}</Badge> : null}
                  {version.isActive ? (
                    <Badge className="gap-1">
                      <CheckCircle2Icon className="size-3.5" />
                      Активна
                    </Badge>
                  ) : null}
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {version.textContent.length > 120
                    ? `${version.textContent.slice(0, 120)}...`
                    : version.textContent}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                {!version.isActive ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isActivatePending}
                    onClick={() =>
                      void activateVersionMutation.mutateAsync({
                        postId,
                        versionId: version.id,
                      })
                    }
                  >
                    {isActivatePending ? 'Відновлення...' : 'Відновити'}
                  </Button>
                ) : null}

                {version.isActive && improvementHint ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isRegeneratePending}
                    onClick={() =>
                      void regenerateMutation.mutateAsync({
                        postId,
                        improvementHint,
                      })
                    }
                  >
                    <SparklesIcon className="size-4" />
                    {isRegeneratePending ? 'Запускаємо...' : 'Покращити з AI'}
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
