import { useMemo, useState } from 'react';
import {
  AlertTriangleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ExternalLinkIcon,
  Loader2Icon,
  RefreshCwIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { TopicSuggestion } from '@/api/topic-suggestions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import {
  formatTopicSuggestionAbsoluteDate,
  getTopicSuggestionStatusBadgeClassName,
  getTopicSuggestionStatusLabel,
} from './topic-suggestion-utils';

interface TopicSuggestionDetailsSheetProps {
  isApproving: boolean;
  isRejecting: boolean;
  isRetrying: boolean;
  onApprove: (id: string) => void;
  onOpenReject: (suggestion: TopicSuggestion) => void;
  onOpenChange: (open: boolean) => void;
  onRetry: (id: string) => void;
  open: boolean;
  suggestion: TopicSuggestion | null;
}

export function TopicSuggestionDetailsSheet({
  isApproving,
  isRejecting,
  isRetrying,
  onApprove,
  onOpenReject,
  onOpenChange,
  onRetry,
  open,
  suggestion,
}: TopicSuggestionDetailsSheetProps): JSX.Element {
  const [isReasoningOpen, setIsReasoningOpen] = useState(false);
  const metadataRows = useMemo(() => {
    if (!suggestion) {
      return [];
    }

    return [
      ['Створено', formatTopicSuggestionAbsoluteDate(suggestion.createdAt)],
      ['Спливає', formatTopicSuggestionAbsoluteDate(suggestion.expiresAt)],
      ['Схвалив', suggestion.approvedBy ?? '—'],
      ['Схвалено о', formatTopicSuggestionAbsoluteDate(suggestion.approvedAt)],
      ['Відхилив', suggestion.rejectedBy ?? '—'],
      ['Відхилено о', formatTopicSuggestionAbsoluteDate(suggestion.rejectedAt)],
    ].filter(([, value]) => value !== '—');
  }, [suggestion]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-2xl">
        {suggestion ? (
          <>
            <SheetHeader className="flex flex-col gap-3 border-b">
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
              <div className="flex flex-col gap-2">
                <SheetTitle>{suggestion.titleUk}</SheetTitle>
                <SheetDescription>
                  Перегляньте джерела, пояснення AI та рішення модерації для цієї теми.
                </SheetDescription>
              </div>
            </SheetHeader>

            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
              <div className="grid gap-3 rounded-xl border bg-muted/20 p-4 sm:grid-cols-2">
                {metadataRows.map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-1">
                    <span className="text-xs text-muted-foreground">{label}</span>
                    <span className="text-sm font-medium text-foreground">{value}</span>
                  </div>
                ))}
              </div>

              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-foreground">Короткий опис</h3>
                <p className="text-sm leading-6 text-muted-foreground">
                  {suggestion.summaryUk}
                </p>
              </section>

              {suggestion.aiReasoning ? (
                <Collapsible open={isReasoningOpen} onOpenChange={setIsReasoningOpen}>
                  <section className="flex flex-col gap-3 rounded-xl border bg-background p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold text-foreground">
                        Чому AI вибрав цю тему
                      </h3>
                      <CollapsibleTrigger asChild>
                        <Button type="button" variant="ghost" size="sm">
                          {isReasoningOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
                          {isReasoningOpen ? 'Згорнути' : 'Показати'}
                        </Button>
                      </CollapsibleTrigger>
                    </div>
                    <CollapsibleContent>
                      <p className="text-sm leading-6 text-muted-foreground">
                        {suggestion.aiReasoning}
                      </p>
                    </CollapsibleContent>
                  </section>
                </Collapsible>
              ) : null}

              <section className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-foreground">Джерела</h3>
                <div className="flex flex-col gap-3">
                  {suggestion.sources.map((source) => (
                    <div
                      key={`${source.url}-${source.title}`}
                      className="rounded-xl border bg-background p-4"
                    >
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start gap-2 text-sm font-medium text-foreground underline-offset-4 hover:underline"
                      >
                        <ExternalLinkIcon className="mt-0.5 size-4 shrink-0" />
                        <span>{source.title}</span>
                      </a>
                      <div className="mt-2 flex flex-col gap-1 text-xs text-muted-foreground">
                        <span>{source.url}</span>
                        {source.publishedAt ? (
                          <span>
                            Опубліковано: {formatTopicSuggestionAbsoluteDate(source.publishedAt)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {suggestion.rejectionReason ? (
                <section className="rounded-xl border border-red-200 bg-red-50 p-4">
                  <h3 className="text-sm font-semibold text-red-800">
                    Причина відхилення
                  </h3>
                  <p className="mt-2 text-sm text-red-800">
                    {suggestion.rejectionReason}
                  </p>
                </section>
              ) : null}

              {suggestion.status === 'approved' ||
              suggestion.status === 'generated' ||
              suggestion.generationAttemptCount > 0 ? (
                <section className="flex flex-col gap-3 rounded-xl border bg-background p-4">
                  <h3 className="text-sm font-semibold text-foreground">
                    Генерація
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-muted-foreground">Статус</span>
                      <span className="text-sm font-medium text-foreground">
                        {suggestion.status === 'generated'
                          ? 'Згенеровано'
                          : suggestion.lastGenerationError
                            ? 'Помилка'
                            : 'Очікує генерації'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-muted-foreground">Спроб</span>
                      <span className="text-sm font-medium text-foreground">
                        {suggestion.generationAttemptCount}
                      </span>
                    </div>
                  </div>
                  {suggestion.lastGenerationError ? (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                      <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
                      <div className="flex-1">
                        <div className="font-medium">Остання помилка</div>
                        <div className="text-xs">{suggestion.lastGenerationError}</div>
                      </div>
                    </div>
                  ) : null}
                  {suggestion.generatedPostId !== null ? (
                    <Link
                      to={`/posts/${suggestion.generatedPostId}`}
                      className="inline-flex items-center gap-2 text-sm text-foreground underline-offset-4 hover:underline"
                    >
                      <ExternalLinkIcon className="size-4" />
                      Перейти до посту #{suggestion.generatedPostId}
                    </Link>
                  ) : null}
                </section>
              ) : null}
            </div>

            <SheetFooter className="border-t">
              {suggestion.status === 'pending_approval' ? (
                <div className="flex flex-wrap gap-2">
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
                </div>
              ) : suggestion.status === 'approved' &&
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
              ) : suggestion.status === 'approved' ? (
                <Badge variant="secondary">Очікує генерації</Badge>
              ) : null}
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
