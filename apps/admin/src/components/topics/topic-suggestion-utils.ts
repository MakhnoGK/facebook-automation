import type {
  TopicSuggestion,
  TopicSuggestionStatus,
} from '@/api/topic-suggestions';

export type SuggestionSortOption = 'newest' | 'oldest' | 'expiring';

const ABSOLUTE_DATE_FORMATTER = new Intl.DateTimeFormat('uk-UA', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const STATUS_LABELS: Record<TopicSuggestionStatus, string> = {
  pending_approval: 'На розгляді',
  approved: 'Схвалено',
  generated: 'Згенеровано',
  rejected: 'Відхилено',
  expired: 'Прострочено',
};

const STATUS_BADGE_CLASSNAMES: Record<TopicSuggestionStatus, string> = {
  pending_approval: 'border-amber-200 bg-amber-50 text-amber-800',
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  generated: 'border-sky-200 bg-sky-50 text-sky-800',
  rejected: 'border-red-200 bg-red-50 text-red-800',
  expired: 'border-slate-200 bg-slate-50 text-slate-700',
};

export const TOPIC_SUGGESTION_STATUS_OPTIONS: Array<{
  value: TopicSuggestionStatus;
  label: string;
}> = [
  { value: 'pending_approval', label: 'На розгляді' },
  { value: 'approved', label: 'Схвалено' },
  { value: 'generated', label: 'Згенеровано' },
  { value: 'rejected', label: 'Відхилено' },
  { value: 'expired', label: 'Прострочено' },
];

export function getTopicSuggestionStatusLabel(
  status: TopicSuggestionStatus,
): string {
  return STATUS_LABELS[status];
}

export function getTopicSuggestionStatusBadgeClassName(
  status: TopicSuggestionStatus,
): string {
  return STATUS_BADGE_CLASSNAMES[status];
}

export function formatTopicSuggestionAbsoluteDate(value: string | null): string {
  if (!value) {
    return '—';
  }

  return ABSOLUTE_DATE_FORMATTER.format(new Date(value));
}

export function formatTopicSuggestionRelativeDate(
  value: string | null,
  nowMs: number,
): string {
  if (!value) {
    return '—';
  }

  const diffMs = nowMs - new Date(value).getTime();
  const diffMinutes = Math.round(diffMs / 60_000);

  if (diffMinutes < 1) {
    return 'щойно';
  }

  if (diffMinutes < 60) {
    return `${diffMinutes} хв тому`;
  }

  const diffHours = Math.round(diffMinutes / 60);

  if (diffHours < 24) {
    return `${diffHours} г тому`;
  }

  if (diffHours < 48) {
    return 'вчора';
  }

  const diffDays = Math.round(diffHours / 24);

  return `${diffDays} д тому`;
}

export function getTopicSuggestionMetaText(
  suggestion: TopicSuggestion,
  nowMs: number,
): string {
  if (suggestion.status === 'pending_approval') {
    return getTopicSuggestionCountdown(suggestion.expiresAt, nowMs).label;
  }

  if (suggestion.status === 'approved') {
    return `Схвалено ${formatTopicSuggestionRelativeDate(
      suggestion.approvedAt,
      nowMs,
    )}`;
  }

  if (suggestion.status === 'rejected') {
    return `Відхилено ${formatTopicSuggestionRelativeDate(
      suggestion.rejectedAt,
      nowMs,
    )}`;
  }

  if (suggestion.status === 'generated') {
    return `Згенеровано ${formatTopicSuggestionRelativeDate(
      suggestion.updatedAt,
      nowMs,
    )}`;
  }

  return `Прострочено ${formatTopicSuggestionRelativeDate(
    suggestion.updatedAt,
    nowMs,
  )}`;
}

export function getTopicSuggestionCountdown(
  expiresAt: string,
  nowMs: number,
): {
  label: string;
  className: string;
} {
  const diffMs = new Date(expiresAt).getTime() - nowMs;

  if (diffMs <= 0) {
    return {
      label: 'Термін уже сплив',
      className: 'text-red-700',
    };
  }

  const diffMinutes = Math.ceil(diffMs / 60_000);

  if (diffMinutes < 60) {
    return {
      label: 'Спливає менш ніж за 1г',
      className: 'text-red-700',
    };
  }

  const diffHours = Math.ceil(diffMinutes / 60);

  if (diffHours < 24) {
    return {
      label: `Спливає через ${diffHours}г`,
      className: diffHours < 6 ? 'text-red-700' : diffHours < 12 ? 'text-amber-700' : 'text-muted-foreground',
    };
  }

  const diffDays = Math.ceil(diffHours / 24);

  return {
    label: `Спливає через ${diffDays} д`,
    className: 'text-muted-foreground',
  };
}

export function mapSortOptionToFilters(
  option: SuggestionSortOption,
): {
  sortBy: 'createdAt' | 'expiresAt';
  sortOrder: 'asc' | 'desc';
} {
  if (option === 'oldest') {
    return {
      sortBy: 'createdAt',
      sortOrder: 'asc',
    };
  }

  if (option === 'expiring') {
    return {
      sortBy: 'expiresAt',
      sortOrder: 'asc',
    };
  }

  return {
    sortBy: 'createdAt',
    sortOrder: 'desc',
  };
}
