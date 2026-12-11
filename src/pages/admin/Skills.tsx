import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { SkillRequest, SkillResponse } from '@/types/foundation';
import { extractApiErrors } from '@/utils/validation';

function SkillForm({
  current,
  isPending,
  onCancel,
  onSubmit,
}: {
  current: SkillResponse | null;
  isPending: boolean;
  onCancel: () => void;
  onSubmit: (payload: SkillRequest) => void;
}) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit({
      name: String(formData.get('name') ?? '').trim(),
      category: String(formData.get('category') ?? '').trim(),
    });
  };

  return (
    <Card>
      <h2 className="text-lg font-semibold text-ink">
        {current ? 'Sửa kỹ năng' : 'Thêm kỹ năng'}
      </h2>
      <p className="mt-1 text-sm text-muted">
        Tên kỹ năng được chuẩn hoá trên server nên không phân biệt hoa thường.
      </p>
      <form
        key={current?.id ?? 'new'}
        className="mt-5 space-y-4"
        onSubmit={handleSubmit}
      >
        <Input
          name="name"
          label="Tên kỹ năng"
          required
          maxLength={120}
          defaultValue={current?.name ?? ''}
          placeholder="e.g. Product Analytics"
        />
        <Input
          name="category"
          label="Nhóm kỹ năng"
          maxLength={80}
          defaultValue={current?.category ?? ''}
          placeholder="e.g. Data"
        />
        <div className="flex gap-2">
          <Button type="submit" isLoading={isPending}>
            {current ? 'Lưu thay đổi' : 'Tạo kỹ năng'}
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

export function Skills() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<SkillResponse | null>(null);
  const [aliasSkill, setAliasSkill] = useState<SkillResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const skillsQuery = useQuery({
    queryKey: foundationKeys.skillSearch(search),
    queryFn: () => foundationApi.getSkills(search, 50),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: foundationKeys.skills() });
  };

  const saveSkill = useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: SkillRequest }) =>
      id ? foundationApi.updateSkill(id, payload) : foundationApi.createSkill(payload),
    onSuccess: async () => {
      setSelected(null);
      setActionError(null);
      setNotice('Đã lưu kỹ năng.');
      await invalidate();
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const deleteSkill = useMutation({
    mutationFn: (id: number) => foundationApi.deleteSkill(id),
    onSuccess: async () => {
      setSelected(null);
      setActionError(null);
      setNotice('Đã xóa kỹ năng.');
      await invalidate();
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const addAlias = useMutation({
    mutationFn: ({ id, alias }: { id: number; alias: string }) =>
      foundationApi.addSkillAlias(id, { alias }),
    onSuccess: async () => {
      setAliasSkill(null);
      setActionError(null);
      setNotice('Đã thêm bí danh.');
      await invalidate();
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const deleteAlias = useMutation({
    mutationFn: ({ skillId, aliasId }: { skillId: number; aliasId: number }) =>
      foundationApi.deleteSkillAlias(skillId, aliasId),
    onSuccess: async () => {
      setActionError(null);
      setNotice('Đã xóa bí danh.');
      await invalidate();
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const skills = skillsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Dữ liệu nền</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Từ điển kỹ năng</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Giữ tên kỹ năng và bí danh nhất quán để tìm kiếm và matching chính xác.
        </p>
      </header>

      {actionError && <Alert type="error" message={actionError} />}
      {notice && <Alert type="success" message={notice} />}

      <div className="grid items-start gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <SkillForm
          current={selected}
          isPending={saveSkill.isPending}
          onCancel={() => setSelected(null)}
          onSubmit={(payload) => saveSkill.mutate({ id: selected?.id, payload })}
        />

        <Card padding="none" className="overflow-hidden">
          <div className="space-y-4 border-b border-line p-5">
            <div>
              <h2 className="font-semibold text-ink">Thư viện kỹ năng</h2>
              <p className="mt-1 text-xs text-muted">
                Tìm theo tên, bí danh hoặc nhóm. Hiển thị tối đa 50 kỹ năng; nhập từ khóa để thu
                hẹp kết quả.
              </p>
            </div>
            <Input
              label="Tìm kỹ năng"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Nhập tên kỹ năng"
            />
          </div>

          {skillsQuery.isPending ? (
            <div className="flex items-center justify-center gap-3 p-8 text-sm text-muted">
              <Spinner /> Đang tải...
            </div>
          ) : skillsQuery.error ? (
            <Alert type="error" message={skillsQuery.error.message} className="m-5" />
          ) : skills.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted">Không tìm thấy kỹ năng phù hợp.</p>
          ) : (
            <ul className="divide-y divide-line">
              {skills.map((skill) => (
                <li key={skill.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">{skill.name}</p>
                      <p className="mt-1 text-sm text-muted">{skill.category || '—'}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => setAliasSkill(skill)}>
                        Thêm bí danh
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setSelected(skill)}>
                        Sửa
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteSkill.mutate(skill.id)}
                        isLoading={deleteSkill.isPending && deleteSkill.variables === skill.id}
                      >
                        Xóa
                      </Button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {skill.aliases.length ? (
                      skill.aliases.map((alias) => (
                        <span key={alias.id} className="inline-flex items-center gap-1">
                          <Badge>{alias.alias}</Badge>
                          <button
                            type="button"
                            aria-label={`Xóa bí danh ${alias.alias}`}
                            onClick={() =>
                              deleteAlias.mutate({ skillId: skill.id, aliasId: alias.id })
                            }
                            className="text-xs text-muted hover:text-danger"
                          >
                            ×
                          </button>
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted">Chưa có bí danh</span>
                    )}
                  </div>

                  {aliasSkill?.id === skill.id && (
                    <form
                      className="mt-4 flex flex-wrap items-end gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const formData = new FormData(event.currentTarget);
                        const alias = String(formData.get('alias') ?? '').trim();
                        if (alias) addAlias.mutate({ id: skill.id, alias });
                      }}
                    >
                      <div className="min-w-48 flex-1">
                        <Input
                          name="alias"
                          label={`Bí danh cho ${skill.name}`}
                          required
                          maxLength={150}
                          placeholder="Nhập tên thay thế phổ biến"
                        />
                      </div>
                      <Button type="submit" size="sm" isLoading={addAlias.isPending}>
                        Thêm
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setAliasSkill(null)}
                      >
                        Huỷ
                      </Button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
