import { useState } from 'react';
import { SendIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  useNotificationPreferencesQuery,
  useSendTestNotificationMutation,
  useUpdateNotificationPreferenceMutation,
} from '@/hooks/useNotifications';
import type {
  NotificationLevel,
  NotificationPreference,
} from '@/types/notifications.types';

const LEVEL_CLASS: Record<NotificationLevel, string> = {
  info: 'bg-blue-100 text-blue-800 border-blue-200',
  warning: 'bg-amber-100 text-amber-800 border-amber-200',
  error: 'bg-red-100 text-red-800 border-red-200',
};

function parseQuietHour(value: string): number | null {
  if (value.trim() === '') {
    return null;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  const clamped = Math.max(0, Math.min(23, Math.floor(parsed)));
  return clamped;
}

function quietHourDisplay(hour: number | null): string {
  return hour === null ? '' : String(hour);
}

function PreferenceRow({
  preference,
}: {
  preference: NotificationPreference;
}): JSX.Element {
  const mutation = useUpdateNotificationPreferenceMutation();
  const [from, setFrom] = useState(quietHourDisplay(preference.quietHoursFrom));
  const [to, setTo] = useState(quietHourDisplay(preference.quietHoursTo));

  function toggleEnabled(next: boolean): void {
    mutation.mutate({
      eventKey: preference.eventKey,
      patch: { enabled: next },
    });
  }

  function commitQuietHours(): void {
    const patchFrom = parseQuietHour(from);
    const patchTo = parseQuietHour(to);
    if (
      patchFrom === preference.quietHoursFrom &&
      patchTo === preference.quietHoursTo
    ) {
      return;
    }
    mutation.mutate({
      eventKey: preference.eventKey,
      patch: { quietHoursFrom: patchFrom, quietHoursTo: patchTo },
    });
  }

  return (
    <div className="flex flex-col gap-3 border-b py-4 last:border-b-0 sm:flex-row sm:items-center">
      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">{preference.label}</p>
          <Badge
            variant="outline"
            className={LEVEL_CLASS[preference.severity]}
          >
            {preference.severity}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {preference.description}
        </p>
        <code className="text-[10px] text-muted-foreground/80">
          {preference.eventKey}
        </code>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Quiet:</span>
          <Input
            type="number"
            min={0}
            max={23}
            placeholder="—"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            onBlur={commitQuietHours}
            className="h-8 w-16"
            disabled={!preference.enabled || mutation.isPending}
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="number"
            min={0}
            max={23}
            placeholder="—"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            onBlur={commitQuietHours}
            className="h-8 w-16"
            disabled={!preference.enabled || mutation.isPending}
          />
        </div>

        <Switch
          checked={preference.enabled}
          onCheckedChange={toggleEnabled}
          disabled={mutation.isPending}
        />
      </div>
    </div>
  );
}

const LEVEL_OPTIONS: { value: NotificationLevel; label: string }[] = [
  { value: 'info', label: 'Info' },
  { value: 'warning', label: 'Warning' },
  { value: 'error', label: 'Error' },
];

function TestNotificationCard(): JSX.Element {
  const mutation = useSendTestNotificationMutation();
  const [level, setLevel] = useState<NotificationLevel>('info');
  const [message, setMessage] = useState(
    'Test notification from admin settings.',
  );

  return (
    <Card className="border bg-background">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Test delivery</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Sends a single notification using the system.test_notification event.
          Throttling is bypassed.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Select
            value={level}
            onValueChange={(value) => setLevel(value as NotificationLevel)}
          >
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEVEL_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
            className="flex-1"
          />
        </div>
        <div className="flex justify-end">
          <Button
            type="button"
            disabled={mutation.isPending || message.trim() === ''}
            onClick={() => mutation.mutate({ level, message: message.trim() })}
          >
            <SendIcon className="size-3.5" />
            Send test
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function NotificationsSettingsPage(): JSX.Element {
  const { data, isLoading, isError } = useNotificationPreferencesQuery();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">
          Notification preferences
        </p>
        <p className="text-sm text-muted-foreground">
          Control which events trigger Telegram alerts. Quiet hours use the
          server timezone (0–23).
        </p>
      </div>

      <TestNotificationCard />

      {isLoading ? (
        <Card className="border bg-background">
          <CardContent className="space-y-3 py-6">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && isError ? (
        <Card className="border border-red-200 bg-red-50">
          <CardContent className="py-4 text-sm text-red-800">
            Failed to load notification preferences.
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !isError && data
        ? data.categories.map((category) => (
            <Card key={category.key} className="border bg-background">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">
                  {category.label}
                </CardTitle>
              </CardHeader>
              <CardContent className="py-0">
                {category.preferences.map((preference) => (
                  <PreferenceRow
                    key={preference.eventKey}
                    preference={preference}
                  />
                ))}
              </CardContent>
            </Card>
          ))
        : null}
    </div>
  );
}
