import { useEffect, useState } from 'react';
import { Loader2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

interface RejectSuggestionDialogProps {
  count: number;
  isPending: boolean;
  open: boolean;
  suggestionTitle?: string;
  onOpenChange: (open: boolean) => void;
  onSubmit: (reason?: string) => Promise<void>;
}

const MAX_REASON_LENGTH = 500;

export function RejectSuggestionDialog({
  count,
  isPending,
  open,
  suggestionTitle,
  onOpenChange,
  onSubmit,
}: RejectSuggestionDialogProps): JSX.Element {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
    }
  }, [open]);

  async function handleSubmit(): Promise<void> {
    await onSubmit(reason.trim() === '' ? undefined : reason.trim());
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="flex flex-col gap-2">
          <DialogTitle>
            {count > 1 ? `Відхилити ${count} тем?` : 'Відхилити тему'}
          </DialogTitle>
          <DialogDescription>
            {count > 1
              ? 'Додайте спільну причину за потреби. Її буде збережено для всіх відхилених тем.'
              : 'Причину можна залишити порожньою, якщо вона не потрібна.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          {count === 1 && suggestionTitle ? (
            <div className="rounded-xl border bg-muted/30 px-3 py-2 text-sm">
              <p className="text-xs text-muted-foreground">Тема</p>
              <p className="font-medium text-foreground">{suggestionTitle}</p>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <label
              htmlFor="reject-topic-reason"
              className="text-sm font-medium text-foreground"
            >
              Причина відхилення (необов&apos;язково)
            </label>
            <Textarea
              id="reject-topic-reason"
              rows={4}
              maxLength={MAX_REASON_LENGTH}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Наприклад: тема надто вузька або не підходить для сторінки."
            />
            <p className="text-right text-xs text-muted-foreground">
              {reason.length}/{MAX_REASON_LENGTH}
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Скасувати
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={() => void handleSubmit()}
          >
            {isPending ? (
              <>
                <Loader2Icon className="animate-spin" />
                Відхиляємо
              </>
            ) : (
              'Відхилити'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
