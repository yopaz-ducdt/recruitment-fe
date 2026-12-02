import type { FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import type { CompanyRequest, CompanyResponse } from '@/types/foundation';

interface CompanyFormProps {
  initialValue: CompanyResponse | null;
  isPending: boolean;
  error?: string;
  onSubmit: (payload: CompanyRequest) => void;
}

export function CompanyForm({
  initialValue,
  isPending,
  error,
  onSubmit,
}: CompanyFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit({
      name: String(formData.get('name') ?? '').trim(),
      taxCode: String(formData.get('taxCode') ?? '').trim(),
      description: String(formData.get('description') ?? '').trim(),
      website: String(formData.get('website') ?? '').trim(),
      industry: String(formData.get('industry') ?? '').trim(),
      sizeRange: String(formData.get('sizeRange') ?? '').trim(),
      address: String(formData.get('address') ?? '').trim(),
    });
  };

  return (
    <Card>
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Company</p>
        <h2 className="mt-1 text-xl font-semibold text-ink">
          {initialValue ? 'Company information' : 'Register your company'}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Add the details used to verify your organization and build trust with candidates.
        </p>
      </div>

      {initialValue?.status && (
        <div className="mb-5">
          <span className="text-sm text-muted">Verification status: </span>
          <span className="font-semibold text-ink">{initialValue.status}</span>
        </div>
      )}
      {error && <Alert type="error" message={error} className="mb-5" />}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            name="name"
            label="Company name"
            required
            defaultValue={initialValue?.name ?? ''}
            placeholder="e.g. Northstar Digital"
          />
          <Input
            name="taxCode"
            label="Business tax code"
            required
            defaultValue={initialValue?.taxCode ?? ''}
            placeholder="Enter your registered tax code"
          />
          <Input
            name="industry"
            label="Industry"
            defaultValue={initialValue?.industry ?? ''}
            placeholder="e.g. Software"
          />
          <Input
            name="sizeRange"
            label="Company size"
            defaultValue={initialValue?.sizeRange ?? ''}
            placeholder="e.g. 51-200"
          />
          <Input
            name="website"
            label="Website"
            type="url"
            defaultValue={initialValue?.website ?? ''}
            placeholder="https://example.com"
          />
          <Input
            name="address"
            label="Head office address"
            defaultValue={initialValue?.address ?? ''}
            placeholder="City, country"
          />
        </div>

        <label className="grid gap-1.5 text-sm font-medium text-ink">
          Company description
          <textarea
            name="description"
            rows={4}
            defaultValue={initialValue?.description ?? ''}
            placeholder="Tell candidates what your company does."
            className="w-full resize-y rounded-control border border-line bg-surface px-3.5 py-3 text-sm text-ink shadow-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" isLoading={isPending}>
            {initialValue ? 'Save company details' : 'Submit for verification'}
          </Button>
          {!initialValue && (
            <p className="text-xs text-muted">A new company is submitted with pending status.</p>
          )}
        </div>
      </form>
    </Card>
  );
}
