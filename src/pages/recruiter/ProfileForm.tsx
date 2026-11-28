import type { FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import type {
  RecruiterProfileRequest,
  RecruiterProfileResponse,
} from '@/types/foundation';

interface ProfileFormProps {
  initialValue: RecruiterProfileResponse | null;
  isPending: boolean;
  error?: string;
  onSubmit: (payload: RecruiterProfileRequest) => void;
}

export function ProfileForm({
  initialValue,
  isPending,
  error,
  onSubmit,
}: ProfileFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit({
      fullName: String(formData.get('fullName') ?? '').trim(),
      jobTitle: String(formData.get('jobTitle') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
    });
  };

  return (
    <Card>
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-ai">Recruiter</p>
        <h2 className="mt-1 text-xl font-semibold text-ink">
          {initialValue ? 'Your recruiter profile' : 'Complete your recruiter profile'}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Add your contact details so candidates know who they will hear from.
        </p>
      </div>

      {error && <Alert type="error" message={error} className="mb-5" />}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <Input
          name="fullName"
          label="Full name"
          required
          autoComplete="name"
          defaultValue={initialValue?.fullName ?? ''}
          placeholder="Your full name"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            name="jobTitle"
            label="Job title"
            defaultValue={initialValue?.jobTitle ?? ''}
            placeholder="e.g. Talent Acquisition Partner"
          />
          <Input
            name="phone"
            label="Phone number"
            type="tel"
            autoComplete="tel"
            defaultValue={initialValue?.phone ?? ''}
            placeholder="Your work contact number"
          />
        </div>
        <Button type="submit" isLoading={isPending}>
          {initialValue ? 'Save profile' : 'Create profile'}
        </Button>
      </form>
    </Card>
  );
}
