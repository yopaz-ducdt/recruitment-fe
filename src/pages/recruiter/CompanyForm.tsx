import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import type {
  CompanyResponse,
  CompanyStatus,
  CreateCompanyRequest,
  MembershipRole,
  UpdateCompanyRequest,
} from '@/types/foundation';

interface CompanyFormProps {
  company: CompanyResponse | null;
  initialFullName: string;
  isPending: boolean;
  error?: string;
  fieldErrors: Record<string, string>;
  onSubmitCreate: (payload: CreateCompanyRequest) => void;
  onSubmitUpdate: (payload: UpdateCompanyRequest) => void;
}

const SIZE_RANGES = ['1-9', '10-49', '50-199', '200-499', '500+'];

/** Mirrors CompanyValidation.TAX_CODE_REGEX in the backend. */
const TAX_CODE_REGEX = /^\s*\d{10}(-\d{3})?\s*$/;

const COMPANY_STATUS_LABEL: Record<CompanyStatus, string> = {
  PENDING: 'Chờ duyệt',
  VERIFIED: 'Đã xác minh',
  REJECTED: 'Bị từ chối',
  SUSPENDED: 'Tạm ngưng',
};

const MEMBERSHIP_ROLE_LABEL: Record<MembershipRole, string> = {
  OWNER: 'Chủ sở hữu',
  ADMIN: 'Quản trị viên',
  MEMBER: 'Thành viên',
};

export function CompanyForm({
  company,
  initialFullName,
  isPending,
  error,
  fieldErrors,
  onSubmitCreate,
  onSubmitUpdate,
}: CompanyFormProps) {
  const isEditing = company !== null;
  const canManage = company === null || company.myRole !== 'MEMBER';
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const value = (key: string) => String(formData.get(key) ?? '').trim();

    const base = {
      name: value('name'),
      taxCode: value('taxCode'),
      description: value('description'),
      website: value('website'),
      industry: value('industry'),
      sizeRange: value('sizeRange'),
      address: value('address'),
    };

    const errors: Record<string, string> = {};
    if (!base.name) {
      errors.name = 'Tên công ty không được để trống.';
    }
    if (!base.taxCode) {
      errors.taxCode = 'Mã số thuế không được để trống.';
    } else if (!TAX_CODE_REGEX.test(base.taxCode)) {
      errors.taxCode = 'Mã số thuế gồm 10 chữ số hoặc dạng 10 số-3 số.';
    }
    if (!isEditing && !value('fullName')) {
      errors.fullName = 'Họ tên không được để trống.';
    }
    if (Object.keys(errors).length > 0) {
      setLocalErrors(errors);
      return;
    }
    setLocalErrors({});

    if (isEditing) {
      onSubmitUpdate(base);
      return;
    }
    onSubmitCreate({
      ...base,
      fullName: value('fullName'),
      jobTitle: value('jobTitle'),
      phone: value('phone'),
    });
  };

  const errors = { ...fieldErrors, ...localErrors };

  return (
    <Card>
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Công ty</p>
        <h2 className="mt-1 text-xl font-semibold text-ink">
          {isEditing ? 'Thông tin công ty' : 'Đăng ký công ty'}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {isEditing
            ? 'Chỉ chủ sở hữu hoặc quản trị viên công ty mới có thể chỉnh sửa.'
            : 'Công ty mới được gửi ở trạng thái chờ duyệt. Bạn trở thành chủ sở hữu công ty.'}
        </p>
      </div>

      {company && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Trạng thái duyệt:</span>
          <span className="font-semibold text-ink">{COMPANY_STATUS_LABEL[company.status]}</span>
          <span className="text-muted">• Vai trò của bạn:</span>
          <span className="font-semibold text-ink">{MEMBERSHIP_ROLE_LABEL[company.myRole]}</span>
        </div>
      )}
      {company?.reviewNote && (
        <Alert type="warning" title="Ghi chú từ quản trị viên" message={company.reviewNote} className="mb-5" />
      )}
      {!canManage && (
        <Alert
          type="info"
          message="Bạn là thành viên của công ty nên chỉ xem được thông tin. Liên hệ chủ sở hữu hoặc quản trị viên công ty để chỉnh sửa."
          className="mb-5"
        />
      )}
      {error && <Alert type="error" message={error} className="mb-5" />}

      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        <fieldset disabled={!canManage} className="space-y-5 disabled:opacity-70">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            name="name"
            label="Tên công ty"
            required
            maxLength={200}
            defaultValue={company?.name ?? ''}
            error={errors.name}
            placeholder="e.g. Northstar Digital"
          />
          <Input
            name="taxCode"
            label="Mã số thuế"
            required
            defaultValue={company?.taxCode ?? ''}
            error={errors.taxCode}
            hint="10 chữ số, hoặc 10 số-3 số"
            placeholder="0101234567"
          />
          <Input
            name="industry"
            label="Lĩnh vực"
            maxLength={120}
            defaultValue={company?.industry ?? ''}
            error={errors.industry}
            placeholder="e.g. Software"
          />
          <Select
            name="sizeRange"
            label="Quy mô"
            defaultValue={company?.sizeRange ?? ''}
            error={errors.sizeRange}
          >
            <option value="">Chưa xác định</option>
            {SIZE_RANGES.map((range) => (
              <option key={range} value={range}>{range}</option>
            ))}
          </Select>
          <Input
            name="website"
            label="Website"
            type="url"
            maxLength={500}
            defaultValue={company?.website ?? ''}
            error={errors.website}
            placeholder="https://example.com"
          />
          <Input
            name="address"
            label="Địa chỉ trụ sở"
            maxLength={500}
            defaultValue={company?.address ?? ''}
            error={errors.address}
            placeholder="City, country"
          />
        </div>

        <Textarea
          name="description"
          label="Mô tả công ty"
          maxLength={10000}
          defaultValue={company?.description ?? ''}
          error={errors.description}
          placeholder="Giới thiệu ngắn về doanh nghiệp của bạn."
        />

        {!isEditing && (
          <div className="space-y-4 border-t border-line pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-ai">
              Thông tin nhà tuyển dụng
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                name="fullName"
                label="Họ và tên"
                required
                maxLength={150}
                defaultValue={initialFullName}
                error={errors.fullName}
              />
              <Input
                name="jobTitle"
                label="Chức danh"
                maxLength={120}
                error={errors.jobTitle}
                placeholder="e.g. HR Manager"
              />
              <Input
                name="phone"
                label="Số điện thoại"
                type="tel"
                maxLength={30}
                error={errors.phone}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" isLoading={isPending} disabled={!canManage}>
            {isEditing ? 'Lưu thông tin công ty' : 'Gửi đăng ký công ty'}
          </Button>
          {isEditing && canManage && (
            <p className="text-xs text-muted">
              Đổi tên hoặc mã số thuế sẽ đưa công ty về trạng thái chờ duyệt lại.
            </p>
          )}
        </div>
        </fieldset>
      </form>
    </Card>
  );
}
