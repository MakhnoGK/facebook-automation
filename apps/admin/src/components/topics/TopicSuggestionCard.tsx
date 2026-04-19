import { useMemo, useState } from 'react';
import {
  AlertTriangleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  Loader2Icon,
  RefreshCwIcon,
} from 'lucide-react';
import type { TopicSuggestion } from '@/api/topic-suggestions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import {
  getTopicSuggestionCountdown,
  getTopicSuggestionMetaText,
  getTopicSuggestionStatusBadgeClassName,
  getTopicSuggestionStatusLabel,
} from './topic-suggestion-utils';

interface TopicSuggestionCardProps {
  isApproving: boolean;
  isRejecting: boolean;
  isRetrying: boolean;
  isSelected: boolean;
  nowMs: number;
  suggestion: TopicSuggestion;
  onApprove: (id: string) => void;
  onOpenDetails: (id: string) => void;
  onOpenReject: (suggestion: TopicSuggestion) => void;
  onRetry: (id: string) => void;
  onSelect: (id: string, checked: boolean) => void;
}

export function TopicSuggestionCard({
  isApproving,
  isRejecting,
  isRetrying,
  isSelected,
  nowMs,
  suggestion,
  onApprove,
  onOpenDetails,
  onOpenReject,
  onRetry,
  onSelect,
}: TopicSuggestionCardProps): JSX.Element {
  const [isSourcesOpen, setIsSourcesOpen] = useState(false);
  const countdown = useMemo(
    () => getTopicSuggestionCountdown(suggestion.expiresAt, nowMs),
    [nowMs, suggestion.expiresAt],
  );
  const metaText = useMemo(
    () => getTopicSuggestionMetaText(suggestion, nowMs),
    [nowMs, suggestion],
  );

  return (
    <Card
      tabIndex={0}
      className="h-full border bg-background outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring/50"
      onKeyDown={(event) => {
        if (event.currentTarget !== event.target) {
          return;
        }

        if (event.key === 'Enter') {
          event.preventDefault();
          onOpenDetails(suggestion.id);
        }
      }}
    >
      <CardHeader className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{suggestion.category.nameUk}</Badge>
            <Badge
              variant="outline"
              className={cn(
                'border-transparent',
                getTopicSuggestionStatusBadgeClassName(suggestion.status),
              )}
            >
              {getTopicSuggestionStatusLabel(suggestion.status)}
            </Badge>
          </div>

          {suggestion.status === 'pending_approval' ? (
            <label className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={isSelected}
                aria-label={`Обрати тему ${suggestion.titleUk}`}
                className="size-4 rounded border-input"
                onChange={(event) => onSelect(suggestion.id, event.target.checked)}
              />
            </label>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="line-clamp-2 text-base font-semibold text-foreground">
            {suggestion.titleUk}
          </h3>
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {suggestion.summaryUk}
          </p>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <Collapsible open={isSourcesOpen} onOpenChange={setIsSourcesOpen}>
            <div className="flex flex-col gap-3">
              <CollapsibleTrigger asChild>
                <Button type="button" variant="ghost" size="sm" className="-ml-2 w-fit">
                  {isSourcesOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
                  Джерел: {suggestion.sources.length}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="flex flex-col gap-2 rounded-xl border bg-muted/20 p-3">
                  {suggestion.sources.map((source) => (
                    <a
                      key={`${source.url}-${source.title}`}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-foreground underline-offset-4 hover:underline"
                    >
                      {source.title}
                    </a>
                  ))}
                </div>
              </CollapsibleContent>
            </div>
          </Collapsible>

          <span
            className={cn(
              'text-right text-xs',
              suggestion.status === 'pending_approval'
                ? countdown.className
                : 'text-muted-foreground',
            )}
          >
            {metaText}
          </span>
        </div>

        {suggestion.rejectionReason ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            Причина: {suggestion.rejectionReason}
          </div>
        ) : null}

        {suggestion.status === 'approved' && suggestion.lastGenerationError ? (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
            <div className="flex-1">
              <div className="font-medium">Генерація не вдалася</div>
              <div className="text-xs">{suggestion.lastGenerationError}</div>
            </div>
          </div>
        ) : null}
      </CardContent>

      <CardFooter className="mt-auto flex flex-wrap gap-2">
        {suggestion.status === 'pending_approval' ? (
          <>
            <Button
              type="button"
              disabled={isApproving}
              onClick={() => onApprove(suggestion.id)}
            >
              {isApproving ? (
                <>
                  <Loader2Icon className="animate-spin" />
                  Схвалюємо
                </>
              ) : (
                <>
                  <CheckIcon />
                  Схвалити
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isRejecting}
              onClick={() => onOpenReject(suggestion)}
            >
              {isRejecting ? (
                <>
                  <Loader2Icon className="animate-spin" />
                  Відхиляємо
                </>
              ) : (
                'Відхилити'
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenDetails(suggestion.id)}
            >
              Деталі
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenDetails(suggestion.id)}
            >
              Деталі
            </Button>
            {suggestion.status === 'approved' &&
            suggestion.lastGenerationError ? (
              <Button
                type="button"
                variant="outline"
                disabled={isRetrying}
                onClick={() => onRetry(suggestion.id)}
              >
                {isRetrying ? (
                  <>
                    <Loader2Icon className="animate-spin" />
                    Повторюємо
                  </>
                ) : (
                  <>
                    <RefreshCwIcon />
                    Повторити генерацію
                  </>
                )}
              </Button>
            ) : null}
            {suggestion.status === 'approved' &&
            !suggestion.lastGenerationError ? (
              <Badge variant="secondary">Очікує генерації</Badge>
            ) : null}
          </>
        )}
      </CardFooter>
    </Card>
  );
}
