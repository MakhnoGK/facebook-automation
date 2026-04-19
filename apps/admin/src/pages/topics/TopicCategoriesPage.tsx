import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  BookOpenTextIcon,
  Loader2Icon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  RefreshCcwIcon,
  RotateCcwIcon,
  Trash2Icon,
} from 'lucide-react';
import { toast } from 'sonner';
import type {
  CreateTopicCategoryPayload,
  TopicCategory,
  UpdateTopicCategoryPayload,
} from '@/api/topic-categories';
import { topicCategoriesApi } from '@/api/topic-categories';
import {
  topicCategoryKeys,
  useCreateTopicCategory,
  useSoftDeleteTopicCategory,
  useTopicCategoriesList,
  useUpdateTopicCategory,
  useRestoreTopicCategory,
} from '@/hooks/useTopicCategories';
import { getApiErrorMessage } from '@/lib/api';
import { queryClient } from '@/lib/queryClient';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';

type TopicCategoryFormValues = {
  slug: string;
  nameUk: string;
  description: string;
  promptHints: string;
  enabled: boolean;
  suggestionsPerRun: string;
};

type TopicCategoryFormErrors = Partial<
  Record<keyof TopicCategoryFormValues | 'form', string>
>;

const TOPIC_CATEGORY_SLUG_PATTERN = /^[a-z][a-z0-9_-]{1,48}[a-z0-9]$/u;

const EXAMPLE_CATEGORIES: CreateTopicCategoryPayload[] = [
  {
    slug: 'astronomy',
    nameUk: 'Астрономія',
    description:
      'Space exploration, astrophysics, planetary science, cosmology',
    enabled: true,
    suggestionsPerRun: 4,
  },
  {
    slug: 'medicine',
    nameUk: 'Медицина',
    description:
      'Medical research, clinical trials, biotech, public health',
    enabled: true,
    suggestionsPerRun: 4,
  },
  {
    slug: 'ai',
    nameUk: 'Штучний інтелект',
    description:
      'AI research, ML breakthroughs, LLM developments, AI applications',
    enabled: true,
    suggestionsPerRun: 4,
  },
];

function getTopicCategoryMutationErrorMessage(error: unknown): string {
  const message = getApiErrorMessage(error);

  if (message === 'Something went wrong while talking to the API.') {
    return 'Сталася помилка';
  }

  return message;
}

function truncateDescription(value: string | null): string {
  if (!value) {
    return '—';
  }

  if (value.length <= 90) {
    return value;
  }

  return `${value.slice(0, 87)}...`;
}

function buildInitialFormValues(category?: TopicCategory | null): TopicCategoryFormValues {
  return {
    slug: category?.slug ?? '',
    nameUk: category?.nameUk ?? '',
    description: category?.description ?? '',
    promptHints: category?.promptHints ?? '',
    enabled: category?.enabled ?? true,
    suggestionsPerRun: String(category?.suggestionsPerRun ?? 4),
  };
}

function validateTopicCategoryForm(
  values: TopicCategoryFormValues,
  mode: 'create' | 'edit',
): TopicCategoryFormErrors {
  const errors: TopicCategoryFormErrors = {};
  const slug = values.slug.trim();
  const nameUk = values.nameUk.trim();
  const suggestionsPerRun = Number(values.suggestionsPerRun);

  if (mode === 'create') {
    if (slug === '') {
      errors.slug = 'Вкажіть слаг категорії';
    } else if (!TOPIC_CATEGORY_SLUG_PATTERN.test(slug)) {
      errors.slug =
        'Слаг має починатися з літери та містити лише a-z, цифри, _ або -';
    }
  }

  if (nameUk === '') {
    errors.nameUk = 'Вкажіть назву категорії';
  } else if (nameUk.length > 100) {
    errors.nameUk = 'Назва не може бути довшою за 100 символів';
  }

  if (!Number.isInteger(suggestionsPerRun)) {
    errors.suggestionsPerRun = 'Вкажіть ціле число від 1 до 10';
  } else if (suggestionsPerRun < 1 || suggestionsPerRun > 10) {
    errors.suggestionsPerRun = 'Кількість тем за запуск має бути від 1 до 10';
  }

  return errors;
}

function buildPayload(
  values: TopicCategoryFormValues,
  mode: 'create' | 'edit',
): CreateTopicCategoryPayload | UpdateTopicCategoryPayload {
  const payload = {
    nameUk: values.nameUk.trim(),
    description: values.description.trim() === '' ? null : values.description.trim(),
    promptHints:
      values.promptHints.trim() === '' ? null : values.promptHints.trim(),
    enabled: values.enabled,
    suggestionsPerRun: Number(values.suggestionsPerRun),
  };

  if (mode === 'edit') {
    return payload;
  }

  return {
    slug: values.slug.trim(),
    ...payload,
  };
}

function LoadingRows(): JSX.Element {
  return (
    <Card className="border bg-background">
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Слаг</TableHead>
              <TableHead>Назва</TableHead>
              <TableHead>Опис</TableHead>
              <TableHead>Активна</TableHead>
              <TableHead>Тем / запуск</TableHead>
              <TableHead className="text-right">Дії</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 4 }, (_, index) => (
              <TableRow key={index}>
                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                <TableCell><Skeleton className="h-4 w-56" /></TableCell>
                <TableCell><Skeleton className="h-5 w-12 rounded-full" /></TableCell>
                <TableCell><Skeleton className="h-4 w-10" /></TableCell>
                <TableCell className="text-right">
                  <Skeleton className="ml-auto h-8 w-8 rounded-lg" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

interface TopicCategoryDialogProps {
  category?: TopicCategory | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function TopicCategoryDialog({
  category,
  open,
  onOpenChange,
}: TopicCategoryDialogProps): JSX.Element {
  const mode = category ? 'edit' : 'create';
  const createMutation = useCreateTopicCategory();
  const updateMutation = useUpdateTopicCategory();
  const [values, setValues] = useState<TopicCategoryFormValues>(
    buildInitialFormValues(category),
  );
  const [errors, setErrors] = useState<TopicCategoryFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValues(buildInitialFormValues(category));
      setErrors({});
      setSubmitError(null);
    }
  }, [category, open]);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  function updateValue<Key extends keyof TopicCategoryFormValues>(
    key: Key,
    value: TopicCategoryFormValues[Key],
  ): void {
    setValues((current) => ({
      ...current,
      [key]: value,
    }));
    setErrors((current) => ({
      ...current,
      [key]: undefined,
      form: undefined,
    }));
    setSubmitError(null);
  }

  async function handleSubmit(): Promise<void> {
    const nextErrors = validateTopicCategoryForm(values, mode);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      if (mode === 'create') {
        await createMutation.mutateAsync(
          buildPayload(values, mode) as CreateTopicCategoryPayload,
        );
      } else if (category) {
        await updateMutation.mutateAsync({
          id: category.id,
          payload: buildPayload(values, mode) as UpdateTopicCategoryPayload,
        });
      }

      onOpenChange(false);
    } catch (error) {
      setSubmitError(getTopicCategoryMutationErrorMessage(error));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader className="space-y-2">
          <DialogTitle>
            {mode === 'create' ? 'Нова категорія' : 'Редагувати категорію'}
          </DialogTitle>
          <DialogDescription>
            Налаштуйте категорію для автоматичного огляду новин і підказок для AI.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="topic-category-slug" className="text-sm font-medium">
              Слаг *
            </label>
            <Input
              id="topic-category-slug"
              autoFocus={mode === 'create'}
              disabled={mode === 'edit'}
              value={values.slug}
              onChange={(event) => updateValue('slug', event.target.value)}
              placeholder="astronomy"
              aria-invalid={errors.slug ? 'true' : 'false'}
            />
            <p className="text-xs text-muted-foreground">
              Формат: `^[a-z][a-z0-9_-]` + 1-48 символів + `[a-z0-9]$`
            </p>
            {errors.slug ? (
              <p className="text-sm text-destructive">{errors.slug}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="topic-category-name" className="text-sm font-medium">
              Назва *
            </label>
            <Input
              id="topic-category-name"
              value={values.nameUk}
              onChange={(event) => updateValue('nameUk', event.target.value)}
              maxLength={100}
              aria-invalid={errors.nameUk ? 'true' : 'false'}
            />
            {errors.nameUk ? (
              <p className="text-sm text-destructive">{errors.nameUk}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="topic-category-description"
              className="text-sm font-medium"
            >
              Опис
            </label>
            <Textarea
              id="topic-category-description"
              rows={3}
              value={values.description}
              onChange={(event) => updateValue('description', event.target.value)}
              placeholder="Напрямки, фокус тем і приклади новин для цієї категорії."
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="topic-category-prompt-hints"
              className="text-sm font-medium"
            >
              Підказки для AI
            </label>
            <Textarea
              id="topic-category-prompt-hints"
              rows={4}
              value={values.promptHints}
              onChange={(event) => updateValue('promptHints', event.target.value)}
              placeholder="Наголоси, яких варто дотримуватись під час AI-огляду."
            />
            <p className="text-xs text-muted-foreground">
              Додаткові інструкції для AI при огляді цієї категорії (необов'язково)
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <div className="flex items-center justify-between rounded-xl border bg-muted/30 px-3 py-2">
              <div>
                <p className="text-sm font-medium">Активна категорія</p>
                <p className="text-xs text-muted-foreground">
                  Увімкнені категорії доступні для AI-огляду
                </p>
              </div>
              <Switch
                checked={values.enabled}
                onCheckedChange={(checked) => updateValue('enabled', checked)}
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="topic-category-suggestions-per-run"
                className="text-sm font-medium"
              >
                Тем за запуск
              </label>
              <Input
                id="topic-category-suggestions-per-run"
                type="number"
                min={1}
                max={10}
                value={values.suggestionsPerRun}
                onChange={(event) =>
                  updateValue('suggestionsPerRun', event.target.value)
                }
                aria-invalid={errors.suggestionsPerRun ? 'true' : 'false'}
              />
              {errors.suggestionsPerRun ? (
                <p className="text-sm text-destructive">
                  {errors.suggestionsPerRun}
                </p>
              ) : null}
            </div>
          </div>

          {submitError ? (
            <Alert variant="destructive">
              <AlertTitle>Не вдалося зберегти категорію</AlertTitle>
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          ) : null}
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
          <Button type="button" disabled={isSubmitting} onClick={() => void handleSubmit()}>
            {isSubmitting ? (
              <>
                <Loader2Icon className="animate-spin" />
                Зберігаємо
              </>
            ) : (
              <>
                {mode === 'create' ? <PlusIcon /> : <PencilIcon />}
                {mode === 'create' ? 'Створити' : 'Зберегти'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TopicCategoriesPage(): JSX.Element {
  const [showDeleted, setShowDeleted] = useState(false);
  const [onlyEnabled, setOnlyEnabled] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<TopicCategory | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<TopicCategory | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);

  const filters = useMemo(
    () =>
      showDeleted
        ? { includeDeleted: true }
        : onlyEnabled
          ? { enabled: true }
          : {},
    [onlyEnabled, showDeleted],
  );
  const categoriesQuery = useTopicCategoriesList(filters);
  const allCategoriesQuery = useTopicCategoriesList({ includeDeleted: true });
  const updateMutation = useUpdateTopicCategory();
  const deleteMutation = useSoftDeleteTopicCategory();
  const restoreMutation = useRestoreTopicCategory();

  const categories = categoriesQuery.data ?? [];
  const allCategories = allCategoriesQuery.data ?? [];
  const allExampleCategoriesExist = EXAMPLE_CATEGORIES.every((exampleCategory) =>
    allCategories.some((category) => category.slug === exampleCategory.slug),
  );

  async function handleSeedExamples(): Promise<void> {
    setIsSeeding(true);

    try {
      for (const exampleCategory of EXAMPLE_CATEGORIES) {
        try {
          await topicCategoriesApi.create(exampleCategory);
        } catch (error) {
          if (
            axios.isAxiosError(error) &&
            error.response?.status === 409
          ) {
            continue;
          }

          throw error;
        }
      }

      await queryClient.invalidateQueries({ queryKey: topicCategoryKeys.all });
      toast.success('Приклади категорій додано');
    } catch (error) {
      toast.error(getTopicCategoryMutationErrorMessage(error));
    } finally {
      setIsSeeding(false);
    }
  }

  function handleCreateOpen(): void {
    setEditingCategory(null);
    setIsDialogOpen(true);
  }

  function handleEditOpen(category: TopicCategory): void {
    setEditingCategory(category);
    setIsDialogOpen(true);
  }

  function handleToggleEnabled(category: TopicCategory, enabled: boolean): void {
    updateMutation.mutate({
      id: category.id,
      payload: { enabled },
      currentCategory: category,
    });
  }

  function handleDeleteConfirm(): void {
    if (!categoryToDelete) {
      return;
    }

    deleteMutation.mutate(categoryToDelete.id, {
      onSuccess: () => {
        setCategoryToDelete(null);
      },
    });
  }

  function handleRestore(category: TopicCategory): void {
    restoreMutation.mutate(category.id);
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">Категорії тем</p>
            <p className="text-sm text-muted-foreground">
              Керуйте категоріями для автоматичного огляду новин.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={isSeeding || allExampleCategoriesExist}
              onClick={() => void handleSeedExamples()}
            >
              {isSeeding ? (
                <>
                  <Loader2Icon className="animate-spin" />
                  Заповнюємо
                </>
              ) : (
                <>
                  <BookOpenTextIcon />
                  Заповнити прикладами
                </>
              )}
            </Button>
            <Button type="button" onClick={handleCreateOpen}>
              <PlusIcon />
              Нова категорія
            </Button>
          </div>
        </div>

        <Card className="border bg-background">
          <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="flex items-center gap-3 text-sm">
                <Switch
                  checked={showDeleted}
                  onCheckedChange={(checked) => {
                    setShowDeleted(checked);
                    if (checked) {
                      setOnlyEnabled(false);
                    }
                  }}
                />
                <span>Показувати видалені</span>
              </label>
              <label className="flex items-center gap-3 text-sm">
                <Switch
                  checked={onlyEnabled}
                  onCheckedChange={(checked) => {
                    setOnlyEnabled(checked);
                    if (checked) {
                      setShowDeleted(false);
                    }
                  }}
                />
                <span>Лише активні</span>
              </label>
            </div>

            <div className="text-sm text-muted-foreground">
              {categories.length} категорій
            </div>
          </CardContent>
        </Card>

        {categoriesQuery.isLoading ? <LoadingRows /> : null}

        {!categoriesQuery.isLoading && categoriesQuery.isError ? (
          <Alert variant="destructive">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <AlertTitle>Не вдалося завантажити категорії</AlertTitle>
                <AlertDescription>
                  Спробуйте оновити список ще раз.
                </AlertDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void categoriesQuery.refetch()}
              >
                <RefreshCcwIcon />
                Повторити
              </Button>
            </div>
          </Alert>
        ) : null}

        {!categoriesQuery.isLoading &&
        !categoriesQuery.isError &&
        categories.length === 0 ? (
          <Card className="border border-dashed bg-background">
            <CardContent className="flex min-h-[260px] flex-col items-center justify-center gap-4 text-center">
              <div className="rounded-full bg-muted p-4 text-muted-foreground">
                <BookOpenTextIcon className="size-6" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">
                  Немає категорій. Створіть першу, щоб почати.
                </h2>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {!categoriesQuery.isLoading &&
        !categoriesQuery.isError &&
        categories.length > 0 ? (
          <Card className="border bg-background">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Slug</TableHead>
                    <TableHead>Назва</TableHead>
                    <TableHead>Опис</TableHead>
                    <TableHead>Активна</TableHead>
                    <TableHead>Тем / запуск</TableHead>
                    <TableHead className="text-right">Дії</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((category) => {
                    const isUpdatingThisCategory =
                      updateMutation.isPending &&
                      updateMutation.variables?.id === category.id;
                    const isDeletingThisCategory =
                      deleteMutation.isPending && categoryToDelete?.id === category.id;
                    const isRestoringThisCategory =
                      restoreMutation.isPending &&
                      restoreMutation.variables === category.id;

                    return (
                      <TableRow
                        key={category.id}
                        className={category.deletedAt ? 'opacity-50' : undefined}
                      >
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {category.slug}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{category.nameUk}</span>
                            {category.deletedAt ? (
                              <Badge variant="outline">Видалено</Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[20rem]">
                          <div className="truncate text-muted-foreground">
                            {truncateDescription(category.description)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={category.enabled}
                              disabled={Boolean(category.deletedAt) || isUpdatingThisCategory}
                              onCheckedChange={(checked) =>
                                handleToggleEnabled(category, checked)
                              }
                            />
                            {isUpdatingThisCategory ? (
                              <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>{category.suggestionsPerRun}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon-sm">
                                <MoreHorizontalIcon />
                                <span className="sr-only">Дії</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                disabled={Boolean(category.deletedAt)}
                                onSelect={() => handleEditOpen(category)}
                              >
                                <PencilIcon />
                                Редагувати
                              </DropdownMenuItem>
                              {category.deletedAt ? (
                                <DropdownMenuItem
                                  disabled={isRestoringThisCategory}
                                  onSelect={() => handleRestore(category)}
                                >
                                  <RotateCcwIcon />
                                  Відновити
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  variant="destructive"
                                  disabled={isDeletingThisCategory}
                                  onSelect={() => setCategoryToDelete(category)}
                                >
                                  <Trash2Icon />
                                  Видалити
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <TopicCategoryDialog
        category={editingCategory}
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);

          if (!open) {
            setEditingCategory(null);
          }
        }}
      />

      <AlertDialog
        open={categoryToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCategoryToDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Видалити категорію «{categoryToDelete?.nameUk}»?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Категорію буде переміщено в корзину. Її можна відновити пізніше.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Скасувати
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => handleDeleteConfirm()}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2Icon className="animate-spin" />
                  Видаляємо
                </>
              ) : (
                'Видалити'
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
