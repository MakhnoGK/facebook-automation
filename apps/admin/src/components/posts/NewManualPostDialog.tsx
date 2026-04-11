import { useEffect, useState } from 'react';
import { Loader2Icon, SparklesIcon } from 'lucide-react';
import { useCreateManualPostMutation } from '@/hooks/usePostMutation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface NewManualPostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewManualPostDialog({
  open,
  onOpenChange,
}: NewManualPostDialogProps) {
  const [rawContext, setRawContext] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const createManualPostMutation = useCreateManualPostMutation();

  useEffect(() => {
    if (!open) {
      setRawContext('');
      setSourceUrl('');
    }
  }, [open]);

  const trimmedRawContext = rawContext.trim();
  const trimmedSourceUrl = sourceUrl.trim();
  const isRawContextValid =
    trimmedRawContext.length >= 10 && trimmedRawContext.length <= 1000;
  const isSubmitting = createManualPostMutation.isPending;

  async function handleSubmit(): Promise<void> {
    await createManualPostMutation.mutateAsync({
      rawContext: trimmedRawContext,
      sourceUrl: trimmedSourceUrl !== '' ? trimmedSourceUrl : undefined,
    });

    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader className="space-y-2">
          <DialogTitle>Новий пост</DialogTitle>
          <DialogDescription>
            Додай короткий контекст, а Claude дослідить тему, згенерує текст і
            відправить результат у ревью.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="manual-post-context"
              className="text-sm font-medium text-foreground"
            >
              Контекст / факти *
            </label>
            <Textarea
              id="manual-post-context"
              autoFocus
              value={rawContext}
              onChange={(event) => setRawContext(event.target.value)}
              maxLength={1000}
              rows={8}
              placeholder="Коротко опиши тему, факти, кут подачі, бажаний акцент або питання до аудиторії."
            />
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>Мінімум 10, максимум 1000 символів</span>
              <span>{trimmedRawContext.length}/1000</span>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="manual-post-source-url"
              className="text-sm font-medium text-foreground"
            >
              Джерело (опціонально)
            </label>
            <Input
              id="manual-post-source-url"
              type="url"
              value={sourceUrl}
              onChange={(event) => setSourceUrl(event.target.value)}
              placeholder="https://..."
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Скасувати
          </Button>
          <Button
            type="button"
            disabled={!isRawContextValid || isSubmitting}
            onClick={() => void handleSubmit()}
          >
            {isSubmitting ? (
              <>
                <Loader2Icon className="animate-spin" />
                Генеруємо
              </>
            ) : (
              <>
                <SparklesIcon />
                Генерувати
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
