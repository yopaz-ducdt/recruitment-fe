import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { EmptyState } from '@/components/admin/EmptyState';
import { ChevronRightIcon } from '@/components/jobs/icons';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { CategoryRequest, CategoryTreeNode } from '@/types/foundation';
import { extractApiErrors } from '@/utils/validation';

interface EditorState {
  id?: number;
  name: string;
  parentId: number | null;
}

interface CategoryRowProps {
  node: Pick<CategoryTreeNode, 'id' | 'name' | 'slug'>;
  depth: 0 | 1;
  childCount?: number;
  open?: boolean;
  onToggle?: () => void;
  onAddChild?: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function CategoryRow({ node, depth, childCount = 0, open, onToggle, onAddChild, onEdit, onDelete }: CategoryRowProps) {
  return (
    <div
      className={`group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-muted/50 ${
        depth === 1 ? 'pl-12' : ''
      }`}
    >
      {depth === 0 ? (
        <button
          type="button"
          onClick={onToggle}
          disabled={childCount === 0}
          aria-label={open ? `Thu gọn ${node.name}` : `Mở rộng ${node.name}`}
          aria-expanded={open}
          className="flex size-6 shrink-0 items-center justify-center rounded-control text-muted hover:bg-surface-muted disabled:invisible"
        >
          <ChevronRightIcon className={`size-4 transition-transform ${open ? 'rotate-90' : ''}`} />
        </button>
      ) : (
        <span aria-hidden="true" className="h-px w-3 shrink-0 bg-line" />
      )}
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm ${depth === 0 ? 'font-semibold text-ink-strong' : 'text-ink'}`}>
          {node.name}
          {depth === 0 && childCount > 0 && (
            <span className="ml-2 text-xs font-normal text-muted tabular-nums">{childCount} danh mục con</span>
          )}
        </p>
        <p className="truncate font-mono text-[11px] text-muted-light">{node.slug}</p>
      </div>
      <div className="flex shrink-0 gap-1 opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
        {onAddChild && (
          <Button size="sm" variant="ghost" onClick={onAddChild}>
            + Con
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onEdit}>
          Sửa
        </Button>
        <Button size="sm" variant="ghost" className="hover:bg-danger-soft hover:text-danger" onClick={onDelete}>
          Xóa
        </Button>
      </div>
    </div>
  );
}

export function Categories() {
  const queryClient = useQueryClient();
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [deleting, setDeleting] = useState<{ id: number; name: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const categoriesQuery = useQuery({ queryKey: foundationKeys.categories(), queryFn: foundationApi.getCategories });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: foundationKeys.categories() });

  const saveCategory = useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: CategoryRequest }) =>
      id ? foundationApi.updateCategory(id, payload) : foundationApi.createCategory(payload),
    onSuccess: async (category) => {
      setEditor(null);
      setActionError(null);
      setNotice(`Đã lưu danh mục "${category.name}".`);
      await invalidate();
    },
  });

  const deleteCategory = useMutation({
    mutationFn: (id: number) => foundationApi.deleteCategory(id),
    onSuccess: async () => {
      setNotice(`Đã xóa danh mục "${deleting?.name ?? ''}".`);
      setDeleting(null);
      setActionError(null);
      await invalidate();
    },
    onError: (error) => {
      setDeleting(null);
      setActionError(extractApiErrors(error).generalError ?? 'Không xóa được danh mục.');
    },
  });

  const roots = categoriesQuery.data ?? [];
  const total = roots.reduce((sum, root) => sum + 1 + root.children.length, 0);
  const parentName = editor?.parentId ? roots.find((root) => root.id === editor.parentId)?.name : null;
  const saveError = saveCategory.error ? extractApiErrors(saveCategory.error).generalError : null;

  const openEditor = (state: EditorState) => {
    saveCategory.reset();
    setActionError(null);
    setEditor(state);
  };

  const toggle = (id: number) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor) return;
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim();
    saveCategory.mutate({ id: editor.id, payload: { name, parentId: editor.parentId } });
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Danh mục nghề"
        description="Cây danh mục tối đa 2 cấp, dùng để phân loại tin tuyển dụng và thống kê ngành trên trang chủ."
        actions={<Button onClick={() => openEditor({ name: '', parentId: null })}>+ Thêm danh mục gốc</Button>}
      />

      {actionError && <Alert type="error" message={actionError} />}
      {notice && <Alert type="success" message={notice} />}

      <section className="overflow-hidden rounded-panel border border-line bg-surface shadow-panel">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <p className="text-sm text-muted">
            <span className="font-semibold text-ink tabular-nums">{roots.length}</span> danh mục gốc ·{' '}
            <span className="font-semibold text-ink tabular-nums">{total}</span> danh mục
          </p>
          {roots.length > 0 && (
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => setCollapsed(new Set())}>
                Mở tất cả
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setCollapsed(new Set(roots.map((root) => root.id)))}>
                Thu gọn tất cả
              </Button>
            </div>
          )}
        </header>

        {categoriesQuery.isPending ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : categoriesQuery.error ? (
          <Alert type="error" message={categoriesQuery.error.message} className="m-4" />
        ) : roots.length === 0 ? (
          <EmptyState title="Chưa có danh mục nào" description="Thêm danh mục gốc đầu tiên để bắt đầu." />
        ) : (
          <ul className="divide-y divide-line">
            {roots.map((root) => {
              const open = !collapsed.has(root.id);
              return (
                <li key={root.id}>
                  <CategoryRow
                    node={root}
                    depth={0}
                    childCount={root.children.length}
                    open={open}
                    onToggle={() => toggle(root.id)}
                    onAddChild={() => openEditor({ name: '', parentId: root.id })}
                    onEdit={() => openEditor({ id: root.id, name: root.name, parentId: null })}
                    onDelete={() => setDeleting({ id: root.id, name: root.name })}
                  />
                  {open && root.children.length > 0 && (
                    <ul className="border-t border-line bg-surface-muted/20">
                      {root.children.map((child) => (
                        <li key={child.id}>
                          <CategoryRow
                            node={child}
                            depth={1}
                            onEdit={() => openEditor({ id: child.id, name: child.name, parentId: root.id })}
                            onDelete={() => setDeleting({ id: child.id, name: child.name })}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Modal
        open={editor !== null}
        onClose={() => !saveCategory.isPending && setEditor(null)}
        title={editor?.id ? 'Sửa danh mục' : editor?.parentId ? 'Thêm danh mục con' : 'Thêm danh mục gốc'}
        description={parentName ? `Thuộc danh mục "${parentName}". Slug được tạo tự động từ tên.` : 'Slug được tạo tự động từ tên.'}
      >
        <form key={editor?.id ?? `new-${editor?.parentId ?? 'root'}`} onSubmit={handleSave} className="space-y-4">
          {saveError && <Alert type="error" message={saveError} />}
          <Input
            name="name"
            label="Tên danh mục"
            required
            maxLength={120}
            defaultValue={editor?.name ?? ''}
            placeholder="VD: Công nghệ thông tin"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setEditor(null)} disabled={saveCategory.isPending}>
              Hủy
            </Button>
            <Button type="submit" isLoading={saveCategory.isPending}>
              {editor?.id ? 'Lưu thay đổi' : 'Tạo danh mục'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => !deleteCategory.isPending && setDeleting(null)}
        title="Xóa danh mục"
        description={deleting ? `Xóa "${deleting.name}"?` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={deleteCategory.isPending}>
              Hủy
            </Button>
            <Button
              variant="danger"
              isLoading={deleteCategory.isPending}
              onClick={() => deleting && deleteCategory.mutate(deleting.id)}
            >
              Xóa
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          Chỉ xóa được danh mục không có danh mục con và chưa có tin tuyển dụng nào dùng.
        </p>
      </Modal>
    </div>
  );
}
