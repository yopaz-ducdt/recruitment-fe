import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { ImageUploadCard } from '@/components/common/ImageUploadCard';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type {
  ApiErrorResponse,
} from '@/types/api';
import type {
  CreateCompanyRequest,
  UpdateCompanyRequest,
  UpdateRecruiterProfileRequest,
} from '@/types/foundation';
import { extractApiErrors } from '@/utils/validation';
import { CompanyForm } from './CompanyForm';
import { ProfileForm } from './ProfileForm';

/** `GET /companies/me` and `GET /recruiter/profile` answer 404 when the recruiter belongs to no company. */
const isNotFound = (error: unknown): boolean =>
  isAxiosError<ApiErrorResponse>(error) && error.response?.status === 404;

export function RecruiterSetup() {
  const queryClient = useQueryClient();
  const [companyFieldErrors, setCompanyFieldErrors] = useState<Record<string, string>>({});
  const [companyError, setCompanyError] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [profileFieldErrors, setProfileFieldErrors] = useState<Record<string, string>>({});
  const [profileError, setProfileError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const companyQuery = useQuery({
    queryKey: foundationKeys.company(),
    queryFn: foundationApi.getMyCompany,
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 1,
  });
  const profileQuery = useQuery({
    queryKey: foundationKeys.recruiterProfile(),
    queryFn: foundationApi.getRecruiterProfile,
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 1,
  });

  const createCompany = useMutation({
    mutationFn: (payload: CreateCompanyRequest) => foundationApi.createCompany(payload),
    onSuccess: async () => {
      setCompanyFieldErrors({});
      setCompanyError(null);
      setNotice('Đã gửi đăng ký công ty. Vui lòng chờ quản trị viên duyệt.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: foundationKeys.company() }),
        queryClient.invalidateQueries({ queryKey: foundationKeys.recruiterProfile() }),
      ]);
    },
    onError: (error) => {
      const extracted = extractApiErrors(error);
      setCompanyError(extracted.generalError);
      setCompanyFieldErrors(extracted.fieldErrors);
    },
  });

  const updateCompany = useMutation({
    mutationFn: (payload: UpdateCompanyRequest) => foundationApi.updateMyCompany(payload),
    onSuccess: async () => {
      setCompanyFieldErrors({});
      setCompanyError(null);
      setNotice('Đã lưu thông tin công ty.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: foundationKeys.company() }),
        queryClient.invalidateQueries({ queryKey: foundationKeys.recruiterProfile() }),
      ]);
    },
    onError: (error) => {
      const extracted = extractApiErrors(error);
      setCompanyError(extracted.generalError);
      setCompanyFieldErrors(extracted.fieldErrors);
    },
  });

  const uploadLogo = useMutation({
    mutationFn: foundationApi.uploadCompanyLogo,
    onSuccess: async (updated) => {
      queryClient.setQueryData(foundationKeys.company(), updated);
      setLogoError(null);
      setNotice('Đã cập nhật logo công ty.');
      await queryClient.invalidateQueries({ queryKey: foundationKeys.recruiterProfile() });
    },
    onError: (error) => {
      setNotice(null);
      setLogoError(extractApiErrors(error).generalError);
    },
  });

  const updateProfile = useMutation({
    mutationFn: (payload: UpdateRecruiterProfileRequest) =>
      foundationApi.updateRecruiterProfile(payload),
    onSuccess: async () => {
      setProfileFieldErrors({});
      setProfileError(null);
      setNotice('Đã lưu hồ sơ nhà tuyển dụng.');
      await queryClient.invalidateQueries({ queryKey: foundationKeys.recruiterProfile() });
    },
    onError: (error) => {
      const extracted = extractApiErrors(error);
      setProfileError(extracted.generalError);
      setProfileFieldErrors(extracted.fieldErrors);
    },
  });

  const company = companyQuery.isSuccess ? companyQuery.data : null;
  const profile = profileQuery.isSuccess ? profileQuery.data : null;
  const noCompany =
    (isNotFound(companyQuery.error) || isNotFound(profileQuery.error)) && !company;
  const isLoading = companyQuery.isPending || profileQuery.isPending;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const unexpectedCompanyError = companyQuery.error && !isNotFound(companyQuery.error);
  if (unexpectedCompanyError) {
    return <Alert type="error" message={companyQuery.error?.message ?? 'Đã có lỗi xảy ra.'} />;
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Không gian nhà tuyển dụng
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Thiết lập hồ sơ</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Đăng ký công ty của bạn hoặc tham gia một công ty đã được xác minh.
        </p>
      </header>

      {notice && <Alert type="success" message={notice} />}

      {noCompany && (
        <Card>
          <Alert
            type="info"
            title="Bạn chưa thuộc công ty nào"
            message="Hãy đăng ký công ty mới ở biểu mẫu bên dưới, hoặc gửi yêu cầu gia nhập một công ty đã được xác minh."
          />
          <div className="mt-4">
            <Link
              to="/recruiter/join"
              className="text-sm font-semibold text-primary hover:underline"
            >
              → Tìm công ty đã xác minh để gia nhập
            </Link>
          </div>
        </Card>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_0.9fr]">
        <div className="space-y-5">
          {company && (
            <ImageUploadCard
              title="Logo công ty"
              description="Logo hiển thị trên tin tuyển dụng và hồ sơ công ty của bạn."
              imageUrl={company.logoUrl}
              alt={company.name}
              fallback={
                <span className="text-2xl font-bold text-primary">
                  {company.name.trim().slice(0, 2).toUpperCase()}
                </span>
              }
              shape="square"
              fit="contain"
              isPending={uploadLogo.isPending}
              error={logoError}
              disabled={company.myRole === 'MEMBER'}
              disabledHint="Chỉ chủ sở hữu hoặc quản trị viên công ty mới có thể đổi logo."
              onUpload={(file) => {
                setLogoError(null);
                setNotice(null);
                uploadLogo.mutate(file);
              }}
            />
          )}

          <CompanyForm
            key={company?.id ?? 'new-company'}
            company={company}
            initialFullName={profile?.fullName ?? ''}
            isPending={createCompany.isPending || updateCompany.isPending}
            error={companyError ?? undefined}
            fieldErrors={companyFieldErrors}
            onSubmitCreate={(payload) => createCompany.mutate(payload)}
            onSubmitUpdate={(payload) => updateCompany.mutate(payload)}
          />
        </div>

        {profile ? (
          <ProfileForm
            key={profile.joinedAt}
            initialValue={profile}
            isPending={updateProfile.isPending}
            error={profileError ?? undefined}
            fieldErrors={profileFieldErrors}
            onSubmit={(payload) => updateProfile.mutate(payload)}
          />
        ) : (
          <Card>
            <h2 className="text-sm font-semibold text-ink">Hồ sơ nhà tuyển dụng</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Hồ sơ nhà tuyển dụng được tạo tự động khi bạn đăng ký công ty hoặc khi yêu cầu
              gia nhập công ty được chấp nhận.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
