import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { SearchIcon } from '@/components/admin/AdminIcons';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { SkillRequest, SkillResponse } from '@/types/foundation';
import { extractApiErrors } from '@/utils/validation';

const LIMIT = 50;

function AliasCell({
  skill,
  adding,
  onAdd,
  onRemove,
}: {
  skill: SkillResponse;
  adding: boolean;
  onAdd: (alias: string) => Promise<unknown>;
  onRemove: (aliasId: number) => void;
}) {
  const [value, setValue] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const alias = value.trim();
    if (!alias) return;
    void onAdd(alias).then(() => setValue(''));
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {skill.aliases.map((alias) => (
        <span
          key={alias.id}
          className="inline-flex items-center gap-1 rounded-full bg-surface-muted py-0.5 pr-1 pl-2.5 text-xs font-medium text-ink"
        >
          {alias.alias}
          <button
            type="button"
            aria-label={`Xóa tên gọi ${alias.alias}`}
            onClick={() => onRemove(alias.id)}
            className="flex size-4 items-center justify-center rounded-full text-muted hover:bg-danger-soft hover:text-danger"
          >
            ×
          </button>
        </span>
      ))}
      <form onSubmit={submit} className="inline-flex">
        <input
          value={value}
          maxLength={150}
          disabled={adding}
          onChange={(event) => setValue(event.target.value)}
          placeholder="+ Thêm tên gọi"
          aria-label={`Thêm tên gọi khác cho ${skill.name}`}
          className="h-6 w-28 rounded-full border border-dashed border-line bg-transparent px-2.5 text-xs text-ink outline-none placeholder:text-muted focus:w-40 focus:border-primary focus:border-solid"
        />
      </form>
    </div>
  );
}

export function Skills() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<SkillResponse | 'new' | null>(null);
  const [deleting, setDeleting] = useState<SkillResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const skillsQuery = useQuery({
    queryKey: foundationKeys.skillSearch(search),
    queryFn: () => foundationApi.getSkills(search, LIMIT),
    placeholderData: (previous) => previous,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: foundationKeys.skills() });
  const fail = (error: unknown) => setActionError(extractApiErrors(error).generalError ?? 'Thao tác không thành công.');

  const saveSkill = useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: SkillRequest }) =>
      id ? foundationApi.updateSkill(id, payload) : foundationApi.createSkill(payload),
    onSuccess: async (skill) => {
      setEditing(null);
      setActionError(null);
      setNotice(`Đã lưu kỹ năng "${skill.name}".`);
      await invalidate();
    },
    onError: fail,
  });

  const deleteSkill = useMutation({
    mutationFn: (id: number) => foundationApi.deleteSkill(id),
    onSuccess: async () => {
      setNotice(`Đã xóa kỹ năng "${deleting?.name ?? ''}".`);
      setDeleting(null);
      setActionError(null);
      await invalidate();
    },
    onError: (error) => {
      setDeleting(null);
      fail(error);
    },
  });

  const addAlias = useMutation({
    mutationFn: ({ id, alias }: { id: number; alias: string }) => foundationApi.addSkillAlias(id, { alias }),
    onSuccess: async () => {
      setActionError(null);
      await invalidate();
    },
    onError: fail,
  });

  const deleteAlias = useMutation({
    mutationFn: ({ skillId, aliasId }: { skillId: number; aliasId: number }) =>
      foundationApi.deleteSkillAlias(skillId, aliasId),
    onSuccess: async () => {
      setActionError(null);
      await invalidate();
    },
    onError: fail,
  });

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    saveSkill.mutate({
      id: editing && editing !== 'new' ? editing.id : undefined,
      payload: {
        name: String(formData.get('name') ?? '').trim(),
        category: String(formData.get('category') ?? '').trim(),
      },
    });
  };

  const columns: DataTableColumn<SkillResponse>[] = [
    {
      key: 'name',
      header: 'Kỹ năng',
      className: 'whitespace-nowrap font-semibold text-ink-strong',
      cell: (skill) => skill.name,
    },
    {
      key: 'category',
      header: 'Nhóm',
      className: 'whitespace-nowrap text-muted',
      cell: (skill) => skill.category || '—',
    },
    {
      key: 'aliases',
      header: 'Tên gọi khác',
      className: 'min-w-72',
      cell: (skill) => (
        <AliasCell
          skill={skill}
          adding={addAlias.isPending && addAlias.variables?.id === skill.id}
          onAdd={(alias) => addAlias.mutateAsync({ id: skill.id, alias })}
          onRemove={(aliasId) => deleteAlias.mutate({ skillId: skill.id, aliasId })}
        />
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Hành động</span>,
      className: 'text-right',
      cell: (skill) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing(skill)}>
            Sửa
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="hover:bg-danger-soft hover:text-danger"
            onClick={() => setDeleting(skill)}
          >
            Xóa
          </Button>
        </div>
      ),
    },
  ];

  const skills = skillsQuery.data ?? [];
  const current = editing && editing !== 'new' ? editing : null;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Từ điển kỹ năng"
        description="Tên kỹ năng và tên gọi khác giúp AI nhận ra kỹ năng trong CV và tin tuyển dụng, ví dụ “ReactJS” được hiểu là “React”."
        actions={
          <Button
            onClick={() => {
              setActionError(null);
              setEditing('new');
            }}
          >
            + Thêm kỹ năng
          </Button>
        }
      />

      {actionError && <Alert type="error" message={actionError} />}
      {notice && <Alert type="success" message={notice} />}

      <DataTable
        columns={columns}
        rows={skills}
        rowKey={(skill) => skill.id}
        loading={skillsQuery.isPending}
        error={skillsQuery.error?.message ?? null}
        onRetry={() => void skillsQuery.refetch()}
        emptyTitle="Không tìm thấy kỹ năng"
        emptyDescription="Thử từ khóa khác hoặc thêm kỹ năng mới."
        toolbar={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="relative block w-full max-w-sm">
              <span className="sr-only">Tìm kỹ năng</span>
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                placeholder="Tìm theo tên, tên gọi khác hoặc nhóm"
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                className="h-9 w-full rounded-control border border-line bg-surface pr-3 pl-9 text-sm text-ink outline-none placeholder:text-muted-light focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </label>
            <p className="text-xs text-muted">
              Hiện tối đa {LIMIT} kỹ năng{skills.length >= LIMIT ? ', nhập từ khóa để thu hẹp' : ''}.
            </p>
          </div>
        }
      />

      <Modal
        open={editing !== null}
        onClose={() => !saveSkill.isPending && setEditing(null)}
        title={current ? 'Sửa kỹ năng' : 'Thêm kỹ năng'}
        description="Tên kỹ năng không phân biệt hoa thường và không được trùng."
      >
        <form key={current?.id ?? 'new'} id="skill-form" onSubmit={handleSave} className="space-y-4">
          <Input
            name="name"
            label="Tên kỹ năng"
            required
            maxLength={120}
            defaultValue={current?.name ?? ''}
            placeholder="VD: Spring Boot"
          />
          <Input
            name="category"
            label="Nhóm"
            maxLength={80}
            defaultValue={current?.category ?? ''}
            placeholder="VD: Backend"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setEditing(null)} disabled={saveSkill.isPending}>
              Hủy
            </Button>
            <Button type="submit" isLoading={saveSkill.isPending}>
              {current ? 'Lưu thay đổi' : 'Tạo kỹ năng'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => !deleteSkill.isPending && setDeleting(null)}
        title="Xóa kỹ năng"
        description={deleting ? `Xóa "${deleting.name}" khỏi từ điển?` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={deleteSkill.isPending}>
              Hủy
            </Button>
            <Button
              variant="danger"
              isLoading={deleteSkill.isPending}
              onClick={() => deleting && deleteSkill.mutate(deleting.id)}
            >
              Xóa
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          Kỹ năng đang được tin tuyển dụng hoặc CV dùng sẽ không xóa được.
        </p>
      </Modal>
    </div>
  );
}
