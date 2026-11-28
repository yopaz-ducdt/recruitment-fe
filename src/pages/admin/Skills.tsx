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

interface SkillFormProps {
  isPending: boolean;
  onSubmit: (payload: SkillRequest) => void;
}

function SkillForm({ isPending, onSubmit }: SkillFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit({
      name: String(formData.get('name') ?? '').trim(),
      category: String(formData.get('category') ?? '').trim(),
    });
    event.currentTarget.reset();
  };

  return (
    <Card>
      <h2 className="text-lg font-semibold text-ink">Add a skill</h2>
      <p className="mt-1 text-sm text-muted">
        New skills become available for job and candidate profiles.
      </p>
      <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
        <Input name="name" label="Skill name" required placeholder="e.g. Product Analytics" />
        <Input name="category" label="Skill category" required placeholder="e.g. Data" />
        <Button type="submit" isLoading={isPending}>Create skill</Button>
      </form>
    </Card>
  );
}

interface AliasFormProps {
  skill: SkillResponse;
  isPending: boolean;
  onCancel: () => void;
  onSubmit: (alias: string) => void;
}

function AliasForm({ skill, isPending, onCancel, onSubmit }: AliasFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit(String(formData.get('alias') ?? '').trim());
  };

  return (
    <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={handleSubmit}>
      <Input
        name="alias"
        label={`Alias for ${skill.name}`}
        required
        className="min-w-48"
        placeholder="Add a common alternative"
      />
      <Button type="submit" size="sm" isLoading={isPending}>Add alias</Button>
      <Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
    </form>
  );
}

export function Skills() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [aliasSkill, setAliasSkill] = useState<SkillResponse | null>(null);
  const skillsQuery = useQuery({
    queryKey: foundationKeys.skillSearch(search),
    queryFn: () => foundationApi.getSkills(search),
  });
  const createSkill = useMutation({
    mutationFn: foundationApi.createSkill,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: foundationKeys.skills() });
    },
  });
  const addAlias = useMutation({
    mutationFn: ({ id, alias }: { id: number; alias: string }) =>
      foundationApi.addSkillAlias(id, { alias }),
    onSuccess: async () => {
      setAliasSkill(null);
      await queryClient.invalidateQueries({ queryKey: foundationKeys.skills() });
    },
  });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Foundation data
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Skills dictionary</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Keep skill names and common aliases consistent for search and matching.
        </p>
      </header>

      <Alert
        type="info"
        title="Development preview"
        message="Skill list and create requests use local API mocks until the backend endpoints are available."
      />
      {createSkill.data && <Alert type="success" message="Skill added to the dictionary." />}
      {addAlias.data && <Alert type="success" message="Skill alias added." />}
      {createSkill.error && <Alert type="error" message={createSkill.error.message} />}
      {addAlias.error && <Alert type="error" message={addAlias.error.message} />}

      <div className="grid items-start gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <SkillForm
          isPending={createSkill.isPending}
          onSubmit={(payload) => createSkill.mutate(payload)}
        />
        <Card padding="none" className="overflow-hidden">
          <div className="space-y-4 border-b border-line p-5">
            <div>
              <h2 className="font-semibold text-ink">Skill library</h2>
              <p className="mt-1 text-xs text-muted">Search by skill name, alias, or category.</p>
            </div>
            <Input
              label="Search skills"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Search the dictionary"
            />
          </div>

          {skillsQuery.isPending ? (
            <div className="flex items-center justify-center gap-3 p-8 text-sm text-muted">
              <Spinner />
              Loading skills...
            </div>
          ) : skillsQuery.error ? (
            <Alert type="error" message={skillsQuery.error.message} className="m-5" />
          ) : skillsQuery.data.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted">No matching skills found.</p>
          ) : (
            <ul className="divide-y divide-line">
              {skillsQuery.data.map((skill) => (
                <li key={skill.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">{skill.name}</p>
                      <p className="mt-1 text-sm text-muted">{skill.category}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAliasSkill(skill)}
                    >
                      Add alias
                    </Button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {skill.aliases.length ? (
                      skill.aliases.map((alias) => <Badge key={alias}>{alias}</Badge>)
                    ) : (
                      <span className="text-xs text-muted">No aliases yet</span>
                    )}
                  </div>
                  {aliasSkill?.id === skill.id && (
                    <AliasForm
                      skill={skill}
                      isPending={addAlias.isPending}
                      onCancel={() => setAliasSkill(null)}
                      onSubmit={(alias) => addAlias.mutate({ id: skill.id, alias })}
                    />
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
