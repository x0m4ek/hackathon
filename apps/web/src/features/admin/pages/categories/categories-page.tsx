'use client';

import {
  CATEGORY_ICONS,
  type Category,
  type CategoryIcon,
  type CreateCategoryInput,
  EventSchema,
  type LocalizedText,
} from '@eventloop/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Link2, Pencil, Plus, Shapes, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { z } from 'zod';
import { useLocalize } from '@/i18n/use-localize';
import { CATEGORY_ICON } from '@/lib/category-icon';
import { LocalizedField, emptyText } from '../../localized-field';
import { useConfirm } from '../../ui/confirm';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { Button, ErrorNote, Field, TextInput } from '../../ui/primitives';
import { SidePanel } from '../../ui/side-panel';
import { Skeleton } from '../../ui/skeleton';
import { Badge, DataTable, IconButton, IconTile, MediaCell, Stat } from '../../ui/table';
import { useToast } from '../../ui/toast';
import { useAdminApi } from '../../use-admin-api';
import { useCategories } from './use-categories';

export function CategoriesPage() {
  const adminApi = useAdminApi();
  const localize = useLocalize();
  const confirm = useConfirm();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);

  const categories = useCategories();
  // Same query as the events home, so counting is free once either page has loaded.
  const events = useQuery({
    queryKey: ['admin', 'events'],
    queryFn: () => adminApi('/admin/events', { schema: z.array(EventSchema) }),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] });

  const save = useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CreateCategoryInput }) =>
      adminApi(id ? `/admin/categories/${id}` : '/admin/categories', {
        method: id ? 'PATCH' : 'POST',
        body: input,
      }),
    onSuccess: (_, { id }) => {
      void refresh();
      setEditing(null);
      toast.success(id ? 'Category updated' : 'Category added');
    },
  });
  const remove = useMutation({
    mutationFn: (category: Category) =>
      adminApi(`/admin/categories/${category.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void refresh();
      toast.success('Category deleted');
    },
    onError: (error) => toast.error(error),
  });

  const newButton = (
    <Button variant="primary" onClick={() => setEditing('new')}>
      <Plus className="size-4" aria-hidden /> New category
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Categories"
        description="Groups for the public events directory, shared by every event. Attendees filter by them."
        actions={newButton}
      />
      <ErrorNote error={categories.error} />
      {categories.isPending ? (
        <Skeleton className="h-48 rounded-md" />
      ) : categories.data?.length === 0 ? (
        <EmptyState
          icon={Shapes}
          title="No categories yet"
          body="Add hackathons, conferences or meetups, then pick one in each event's settings."
          action={newButton}
        />
      ) : (
        <DataTable
          label="Categories"
          rows={categories.data ?? []}
          rowKey={(c) => c.id}
          onRowClick={(c) => setEditing(c)}
          footer={`${categories.data?.length ?? 0} categories`}
          columns={[
            {
              key: 'name',
              header: 'Name',
              icon: Shapes,
              cell: (c) => (
                <MediaCell
                  media={<IconTile icon={CATEGORY_ICON[c.icon]} />}
                  title={localize(c.name)}
                  subtitle={c.name.sk && c.name.sk !== c.name.en ? `SK: ${c.name.sk}` : undefined}
                />
              ),
            },
            {
              key: 'slug',
              header: 'Slug',
              icon: Link2,
              cell: (c) => <span className="font-mono text-ink-2">{c.slug}</span>,
            },
            {
              key: 'events',
              header: 'Events',
              align: 'right',
              cell: (c) => (
                <Stat icon={CalendarDays}>
                  {events.data?.filter((e) => e.categoryId === c.id).length ?? '—'}
                </Stat>
              ),
            },
            {
              key: 'order',
              header: 'Order',
              align: 'right',
              cell: (c) => <Badge tone="muted">#{c.sortOrder}</Badge>,
            },
          ]}
          actions={(category) => {
            const count = events.data?.filter((e) => e.categoryId === category.id).length;
            return (
              <>
                <IconButton label="Edit" onClick={() => setEditing(category)}>
                  <Pencil className="size-4" aria-hidden />
                </IconButton>
                <IconButton
                  label="Delete"
                  tone="danger"
                  onClick={async () => {
                    const ok = await confirm({
                      title: `Delete ${localize(category.name)}?`,
                      body: count
                        ? `${count} event(s) use it; they will have no category.`
                        : 'This cannot be undone.',
                      confirmLabel: 'Delete category',
                      tone: 'danger',
                    });
                    if (ok) remove.mutate(category);
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </IconButton>
              </>
            );
          }}
        />
      )}
      <SidePanel
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New category' : 'Edit category'}
      >
        {/* Keyed so the form resets when switching between categories. */}
        <CategoryForm
          key={editing === 'new' ? 'new' : editing?.id}
          category={editing === 'new' ? undefined : (editing ?? undefined)}
          nextOrder={(categories.data?.at(-1)?.sortOrder ?? -10) + 10}
          pending={save.isPending}
          error={save.error}
          onSubmit={(input) =>
            save.mutate({ id: editing === 'new' ? undefined : editing?.id, input })
          }
        />
      </SidePanel>
    </>
  );
}

function CategoryForm({
  category,
  nextOrder,
  pending,
  error,
  onSubmit,
}: {
  category?: Category;
  nextOrder: number;
  pending: boolean;
  error: unknown;
  onSubmit: (input: CreateCategoryInput) => void;
}) {
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [name, setName] = useState<LocalizedText>(category?.name ?? emptyText());
  const [icon, setIcon] = useState<CategoryIcon>(category?.icon ?? 'sparkles');
  const [sortOrder, setSortOrder] = useState(String(category?.sortOrder ?? nextOrder));
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ slug, name, icon, sortOrder: Number(sortOrder) });
      }}
    >
      <LocalizedField
        label="Name"
        tip="Category name in the events directory filters."
        required
        value={name}
        onChange={setName}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="URL slug"
          tip="Used in the link /events?category=<slug>."
          hint="Used in /events?category=<slug>"
        >
          {(id) => (
            <TextInput
              id={id}
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          )}
        </Field>
        <Field
          label="Order"
          tip="Position in the filter list. Lower numbers come first."
          hint="Lower comes first"
        >
          {(id) => (
            <TextInput
              id={id}
              type="number"
              min={0}
              max={10000}
              required
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          )}
        </Field>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold text-ink">Icon</legend>
        <div className="grid grid-cols-6 gap-2">
          {CATEGORY_ICONS.map((name) => {
            const Icon = CATEGORY_ICON[name];
            const selected = name === icon;
            return (
              <label
                key={name}
                title={name}
                className={`grid aspect-square cursor-pointer place-items-center rounded-sm border-[1.5px] transition-colors duration-[120ms] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${
                  selected
                    ? 'border-accent bg-accent-soft text-ink'
                    : 'border-line text-ink-2 hover:border-field hover:text-ink'
                }`}
              >
                <input
                  type="radio"
                  name="category-icon"
                  value={name}
                  checked={selected}
                  onChange={() => setIcon(name)}
                  className="sr-only"
                  aria-label={name}
                />
                <Icon className="size-5" aria-hidden />
              </label>
            );
          })}
        </div>
      </fieldset>
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" loading={pending}>
        Save category
      </Button>
    </form>
  );
}
