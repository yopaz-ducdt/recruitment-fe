import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type {
  CategoryRequest,
  CategoryResponse,
  CategoryTreeNode,
} from '@/types/foundation';
import { extractApiErrors } from '@/utils/validation';

interface FlatCategory extends CategoryResponse {
  depth: number;
}

interface CategoryEditorProps {
  current: CategoryResponse | null;
  roots: CategoryTreeNode[];
  isPending: boolean;
  error?: string;
  onCancel: () => void;
  onSubmit: (payload: CategoryRequest) => void;
}

function flattenCategories(nodes: CategoryTreeNode[]): FlatCategory[] {
  return nodes.flatMap(({ id, name, slug, children }) => [
    { id, parentId: null, name, slug, depth: 0 },
    ...children.map((child) => ({
      id: child.id,
      parentId: id,
      name: child.name,
      slug: child.slug,
      depth: 1,
    })),
  ]);
}

function CategoryEditor({
  current,
  roots,
  isPending,
  error,
  onCancel,
  onSubmit,
}: CategoryEditorProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const parentId = String(formData.get('parentId') ?? '');
    onSubmit({
      name: String(formData.get('name') ?? '').trim(),
      parentId: parentId ? Number(parentId) : null,
    });
  };

  return (
    <Card>
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-ink">
          {current ? 'Sửa danh mục' : 'Thêm danh mục'}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Slug được backend tự sinh từ tên danh mục.
        </p>
      </div>
      {error && <Alert type="error" message={error} className="mb-4" />}
      <form className="space-y-4" onSubmit={handleSubmit}>
        <Input
          name="name"
          label="Tên danh mục"
          required
          maxLength={120}
          defaultValue={current?.name ?? ''}
          placeholder="e.g. Product Design"
        />
        <label className="grid gap-1.5 text-sm font-medium text-ink">
          Danh mục cha
          {/* A disabled control is not submitted, so the current parent is carried by a hidden field. */}
          {current && <input type="hidden" name="parentId" value={current.parentId ?? ''} />}
          <select
            name={current ? undefined : 'parentId'}
            defaultValue={current?.parentId ? String(current.parentId) : ''}
            disabled={Boolean(current)}
            className="h-11 w-full rounded-control border border-line bg-surface px-3.5 text-sm text-ink shadow-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted"
          >
            <option value="">Danh mục gốc</option>
            {roots
              .filter((root) => root.id !== current?.id)
              .map((root) => (
                <option key={root.id} value={root.id}>
                  {root.name}
                </option>
              ))}
          </select>
        </label>
        <div className="flex gap-2">
          <Button type="submit" isLoading={isPending}>
            {current ? 'Lưu thay đổi' : 'Tạo danh mục'}
          </Button>
          {current && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Huỷ
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

export function Categories() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<CategoryResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const categoriesQuery = useQuery({
    queryKey: foundationKeys.categories(),
    queryFn: foundationApi.getCategories,
  });
  const saveCategory = useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: CategoryRequest }) =>
      id
        ? foundationApi.updateCategory(id, payload)
        : foundationApi.createCategory(payload),
    onSuccess: async () => {
      setSelected(null);
      setActionError(null);
      setNotice('Đã lưu danh mục.');
      await queryClient.invalidateQueries({ queryKey: foundationKeys.categories() });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });
  const deleteCategory = useMutation({
    mutationFn: (id: number) => foundationApi.deleteCategory(id),
    onSuccess: async () => {
      setSelected(null);
      setActionError(null);
      setNotice('Đã xóa danh mục.');
      await queryClient.invalidateQueries({ queryKey: foundationKeys.categories() });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  if (categoriesQuery.isPending) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-muted">
        <Spinner />
        Đang tải danh mục...
      </div>
    );
  }

  if (categoriesQuery.error) {
    return <Alert type="error" message={categoriesQuery.error.message} />;
  }

  const roots = categoriesQuery.data;
  const categories = flattenCategories(roots);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Dữ liệu nền
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Danh mục nghề</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Quản lý cây danh mục dùng để phân loại tin tuyển dụng (tối đa 2 cấp).
        </p>
      </header>

      {actionError && <Alert type="error" message={actionError} />}
      {notice && <Alert type="success" message={notice} />}
      <p className="text-xs text-muted">
        Chỉ xóa được danh mục không có danh mục con và chưa được tin tuyển dụng nào sử dụng.
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card padding="none" className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="font-semibold text-ink">Cây danh mục</h2>
              <p className="mt-1 text-xs text-muted">{categories.length} danh mục</p>
            </div>
            <Button size="sm" onClick={() => setSelected(null)}>
              Thêm danh mục
            </Button>
          </div>
          {categories.length === 0 ? (
            <p className="p-6 text-sm text-muted">Chưa có danh mục nào.</p>
          ) : (
            <ul className="divide-y divide-line">
              {categories.map((category) => (
                <li
                  key={category.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0" style={{ paddingLeft: category.depth * 20 }}>
                    <p className="font-medium text-ink">{category.name}</p>
                    <p className="mt-1 text-xs text-muted">{category.slug}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelected(category)}
                    >
                      Sửa
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteCategory.mutate(category.id)}
                      isLoading={
                        deleteCategory.isPending && deleteCategory.variables === category.id
                      }
                    >
                      Xóa
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <CategoryEditor
          key={selected?.id ?? 'new'}
          current={selected}
          roots={roots}
          isPending={saveCategory.isPending}
          error={saveCategory.error ? extractApiErrors(saveCategory.error).generalError ?? undefined : undefined}
          onCancel={() => setSelected(null)}
          onSubmit={(payload) =>
            saveCategory.mutate({ id: selected?.id, payload })
          }
        />
      </div>
    </div>
  );
}
