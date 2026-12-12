import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormSection } from '@/components/recruiter/FormSection';
import type { CompanyResponse, CreateCompanyRequest, UpdateCompanyRequest } from '@/types/foundation';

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
  const [descriptionLength, setDescriptionLength] = useState(company?.description?.length ?? 0);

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
    if (!base.name) errors.name = 'Tên công ty không được để trống.';
    if (!base.taxCode) errors.taxCode = 'Mã số thuế không được để trống.';
    else if (!TAX_CODE_REGEX.test(base.taxCode)) errors.taxCode = 'Mã số thuế gồm 10 chữ số hoặc dạng 10 số-3 số.';
    if (!isEditing && !value('fullName')) errors.fullName = 'Họ tên không được để trống.';

    if (Object.keys(errors).length > 0) {
      setLocalErrors(errors);
      return;
    }
    setLocalErrors({});
    if (isEditing) {
      onSubmitUpdate(base);
      return;
    }
    onSubmitCreate({ ...base, fullName: value('fullName'), jobTitle: value('jobTitle'), phone: value('phone') });
  };

  const errors = { ...fieldErrors, ...localErrors };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {!canManage && (
        <Alert
          type="info"
          message="Bạn là thành viên nên chỉ xem được thông tin. Liên hệ chủ sở hữu hoặc quản trị công ty để chỉnh sửa."
        />
      )}
      {error && <Alert type="error" message={error} />}

      <fieldset disabled={!canManage || isPending} className="space-y-5">
        <FormSection
          step={isEditing ? undefined : 1}
          title="Thông tin doanh nghiệp"
          description="Quản trị viên dùng tên và mã số thuế để xác minh doanh nghiệp."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input
                name="name"
                label="Tên công ty"
                required
                maxLength={200}
                defaultValue={company?.name ?? ''}
                error={errors.name}
                placeholder="VD: Công ty Cổ phần ABC"
              />
            </div>
            <Input
              name="taxCode"
              label="Mã số thuế"
              required
              defaultValue={company?.taxCode ?? ''}
              error={errors.taxCode}
              hint="10 chữ số, hoặc dạng 10 số-3 số"
              placeholder="0101234567"
              inputMode="numeric"
            />
            <Input
              name="industry"
              label="Ngành"
              maxLength={120}
              defaultValue={company?.industry ?? ''}
              error={errors.industry}
              placeholder="VD: Công nghệ thông tin"
            />
            <Select name="sizeRange" label="Quy mô" defaultValue={company?.sizeRange ?? ''} error={errors.sizeRange}>
              <option value="">Chưa xác định</option>
              {SIZE_RANGES.map((range) => (
                <option key={range} value={range}>
                  {range} nhân viên
                </option>
              ))}
            </Select>
            <Input
              name="website"
              label="Website"
              type="url"
              maxLength={500}
              defaultValue={company?.website ?? ''}
              error={errors.website}
              placeholder="https://congty.vn"
            />
            <div className="sm:col-span-2">
              <Input
                name="address"
                label="Địa chỉ trụ sở"
                maxLength={500}
                defaultValue={company?.address ?? ''}
                error={errors.address}
                placeholder="Số nhà, đường, quận, thành phố"
              />
            </div>
          </div>
        </FormSection>

        <FormSection
          step={isEditing ? undefined : 2}
          title="Giới thiệu công ty"
          description="Hiện ở trang chi tiết tin tuyển dụng, bên cạnh thông tin công việc."
        >
          <Textarea
            name="description"
            label="Mô tả"
            rows={6}
            maxLength={10000}
            defaultValue={company?.description ?? ''}
            error={errors.description}
            hint={`${descriptionLength}/10000 ký tự`}
            placeholder="Lĩnh vực hoạt động, sản phẩm, văn hóa làm việc..."
            onChange={(event) => setDescriptionLength(event.target.value.length)}
          />
        </FormSection>

        {!isEditing && (
          <FormSection
            step={3}
            title="Người đại diện"
            description="Bạn sẽ là chủ sở hữu công ty trên EasyJob. Thông tin này tạo hồ sơ nhà tuyển dụng của bạn."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  name="fullName"
                  label="Họ và tên"
                  required
                  maxLength={150}
                  autoComplete="name"
                  defaultValue={initialFullName}
                  error={errors.fullName}
                />
              </div>
              <Input name="jobTitle" label="Chức vụ" maxLength={120} error={errors.jobTitle} placeholder="VD: Trưởng phòng nhân sự" />
              <Input
                name="phone"
                label="Số điện thoại"
                type="tel"
                maxLength={30}
                autoComplete="tel"
                error={errors.phone}
                placeholder="0912345678"
              />
            </div>
          </FormSection>
        )}

        {canManage && (
          <div className="flex flex-col-reverse gap-3 rounded-panel border border-line bg-surface p-4 shadow-panel sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">
              {isEditing
                ? 'Đổi tên hoặc mã số thuế sẽ đưa công ty về trạng thái chờ duyệt lại.'
                : 'Sau khi gửi, hồ sơ chờ quản trị viên duyệt. Bạn vẫn lưu được tin nháp trong lúc chờ.'}
            </p>
            <Button type="submit" isLoading={isPending} className="shrink-0">
              {isEditing ? 'Lưu thay đổi' : 'Gửi đăng ký công ty'}
            </Button>
          </div>
        )}
      </fieldset>
    </form>
  );
}
