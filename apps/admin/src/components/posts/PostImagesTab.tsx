import { useMemo, useRef, useState } from 'react';
import { CheckCircle2Icon, ImagePlusIcon, Loader2Icon, RefreshCwIcon, Trash2Icon, UploadCloudIcon } from 'lucide-react';
import {
  useActivateImageMutation,
  useDeleteImageMutation,
  useRegeneratePostMutation,
  useUploadImageMutation,
} from '@/hooks/usePostVersioning';
import { usePostImagesQuery } from '@/hooks/usePosts';
import type { PostImage } from '@/types/post.types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface PostImagesTabProps {
  postId: number;
  sourceTitle: string;
}

function resolveImageUrl(url: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }

  return `${import.meta.env.VITE_API_URL ?? ''}${url}`;
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function LoadingImages() {
  return (
    <div className="space-y-4">
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="w-56 shrink-0 rounded-xl border p-3">
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="mt-3 h-4 w-32" />
            <Skeleton className="mt-2 h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PostImagesTab({ postId, sourceTitle }: PostImagesTabProps) {
  const imagesQuery = usePostImagesQuery(postId);
  const activateImageMutation = useActivateImageMutation();
  const deleteImageMutation = useDeleteImageMutation();
  const regenerateMutation = useRegeneratePostMutation();
  const uploadImageMutation = useUploadImageMutation();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [imageToDelete, setImageToDelete] = useState<PostImage | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const images = imagesQuery.data ?? [];
  const activeImageId = useMemo(
    () => images.find((image) => image.isActive)?.id ?? null,
    [images],
  );

  async function handleFileSelect(fileList: FileList | null) {
    const file = fileList?.item(0);

    if (!file) {
      return;
    }

    await uploadImageMutation.mutateAsync({ postId, file });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  if (imagesQuery.isLoading) {
    return <LoadingImages />;
  }

  if (imagesQuery.isError) {
    return (
      <Card className="border-destructive/30 bg-destructive/5">
        <CardContent className="py-4 text-sm text-destructive">
          Не вдалося завантажити зображення.
        </CardContent>
      </Card>
    );
  }

  const isRegeneratePending =
    regenerateMutation.isPending &&
    regenerateMutation.variables?.postId === postId &&
    regenerateMutation.variables?.improvementHint === undefined;

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-xl border border-dashed p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Керування зображеннями</p>
              <p className="text-sm text-muted-foreground">
                Завантажуйте власні зображення або запускайте регенерацію через n8n.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={isRegeneratePending}
              onClick={() => void regenerateMutation.mutateAsync({ postId })}
            >
              <RefreshCwIcon className={cn('size-4', isRegeneratePending && 'animate-spin')} />
              {isRegeneratePending ? 'Запускаємо...' : 'Регенерувати'}
            </Button>
          </div>

          <div
            role="button"
            tabIndex={0}
            className={cn(
              'rounded-xl border border-dashed p-5 text-center transition-colors',
              isDragActive ? 'border-primary bg-primary/5' : 'border-border',
            )}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragActive(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setIsDragActive(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragActive(false);
              void handleFileSelect(event.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(event) => {
                void handleFileSelect(event.target.files);
              }}
            />
            <div className="flex flex-col items-center gap-2">
              {uploadImageMutation.isPending ? (
                <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
              ) : (
                <UploadCloudIcon className="size-5 text-muted-foreground" />
              )}
              <p className="text-sm font-medium text-foreground">
                {uploadImageMutation.isPending
                  ? 'Завантажуємо зображення...'
                  : 'Перетягніть файл сюди або натисніть для вибору'}
              </p>
              <p className="text-xs text-muted-foreground">PNG або JPEG, до 10MB</p>
            </div>
          </div>
        </div>

        {images.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-8 text-sm text-muted-foreground">
              Для цього поста ще немає зображень.
            </CardContent>
          </Card>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {images.map((image) => {
              const isActivatePending =
                activateImageMutation.isPending &&
                activateImageMutation.variables?.imageId === image.id;
              const isDeletePending =
                deleteImageMutation.isPending &&
                deleteImageMutation.variables?.imageId === image.id;

              return (
                <div
                  key={image.id}
                  className={cn(
                    'w-64 shrink-0 rounded-xl border p-3',
                    image.isActive && 'border-primary bg-primary/5',
                  )}
                >
                  <div className="overflow-hidden rounded-lg border bg-muted">
                    <img
                      src={resolveImageUrl(image.url)}
                      alt={sourceTitle}
                      className="h-28 w-full object-cover"
                    />
                  </div>

                  <div className="mt-3 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{image.source}</Badge>
                      {image.isActive ? (
                        <Badge className="gap-1">
                          <CheckCircle2Icon className="size-3.5" />
                          Активне
                        </Badge>
                      ) : null}
                    </div>

                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(image.createdAt)}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {!image.isActive ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isActivatePending || activeImageId === image.id}
                          onClick={() =>
                            void activateImageMutation.mutateAsync({
                              postId,
                              imageId: image.id,
                            })
                          }
                        >
                          <ImagePlusIcon className="size-4" />
                          {isActivatePending ? 'Оновлюємо...' : 'Зробити активним'}
                        </Button>
                      ) : null}

                      {!image.isActive ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          disabled={isDeletePending}
                          onClick={() => {
                            setImageToDelete(image);
                            setIsDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2Icon className="size-4" />
                          {isDeletePending ? 'Видаляємо...' : 'Видалити'}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Видалити зображення?</DialogTitle>
            <DialogDescription>
              Цю дію не можна скасувати. Активне зображення видаляти не можна.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsDeleteDialogOpen(false);
                setImageToDelete(null);
              }}
            >
              Скасувати
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!imageToDelete || deleteImageMutation.isPending}
              onClick={() => {
                if (!imageToDelete) {
                  return;
                }

                void deleteImageMutation
                  .mutateAsync({
                    postId,
                    imageId: imageToDelete.id,
                  })
                  .then(() => {
                    setIsDeleteDialogOpen(false);
                    setImageToDelete(null);
                  });
              }}
            >
              {deleteImageMutation.isPending ? 'Видаляємо...' : 'Підтвердити'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
