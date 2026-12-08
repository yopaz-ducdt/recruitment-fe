import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  ApplyJobRequest,
  ApplyJobResponse,
  JobDetail,
  JobFilterOptions,
  JobSearchFilters,
  JobSummary,
} from '@/types/job';

export const jobKeys = {
  all: ['jobs'] as const,
  lists: () => [...jobKeys.all, 'list'] as const,
  list: (filters: JobSearchFilters) => [...jobKeys.lists(), filters] as const,
  filterOptions: () => [...jobKeys.all, 'filter-options'] as const,
  details: () => [...jobKeys.all, 'detail'] as const,
  detail: (id: number) => [...jobKeys.details(), id] as const,
};

// The Phase 6 job endpoints (`GET /api/jobs`, `GET /api/jobs/{id}`) are not implemented in
// recruitment-be yet. Keep this flag on until they ship, then flip it off without touching
// the components or hooks. The mock functions below already answer the documented contract.
const USE_FAKE_DATA = true;

interface FakeJobRecord extends JobDetail {
  matchScore: number;
}

const daysAgo = (days: number): string =>
  new Date(Date.now() - days * 86_400_000).toISOString();

const inDays = (days: number): string =>
  new Date(Date.now() + days * 86_400_000).toISOString();

const fakeJobs: FakeJobRecord[] = [
  {
    id: 1001,
    title: 'Senior Frontend Engineer (React/TypeScript)',
    company: {
      id: 201,
      name: 'Công ty Cổ phần Công nghệ DDASoft',
      slug: 'ddasoft',
      logoUrl: null,
      isVerified: true,
      industry: 'IT - Phần mềm',
      sizeRange: '150-300 nhân viên',
    },
    categoryId: 1,
    categoryName: 'IT - Phần mềm',
    location: 'Hà Nội',
    workMode: 'HYBRID',
    employmentType: 'FULL_TIME',
    experienceLevel: 'SENIOR',
    salaryMin: 25_000_000,
    salaryMax: 40_000_000,
    currency: 'VND',
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'Next.js'],
    openings: 2,
    publishedAt: daysAgo(1),
    applicationDeadline: inDays(25),
    isFeatured: true,
    isHot: true,
    matchScore: 94,
    description:
      'DDASoft đang tìm kiếm Senior Frontend Engineer dẫn dắt việc phát triển nền tảng tuyển dụng thông minh DDAMatch. Bạn sẽ làm việc cùng đội Product, Design và AI để xây dựng trải nghiệm tìm việc hiện đại, nhanh và dễ tiếp cận.',
    responsibilities:
      '- Thiết kế và phát triển giao diện bằng React 19, TypeScript và Tailwind CSS.\n- Xây dựng thư viện component dùng chung, đảm bảo khả năng truy cập và hiệu năng.\n- Phối hợp với Backend để chuẩn hóa API contract và luồng dữ liệu.\n- Review code, mentoring cho các thành viên junior.',
    requirements:
      '- 4+ năm kinh nghiệm với React và TypeScript.\n- Hiểu sâu về state management, data fetching (TanStack Query) và tối ưu rendering.\n- Kinh nghiệm với Tailwind CSS, responsive và accessibility.\n- Ưu tiên ứng viên từng làm sản phẩm quy mô lớn.',
    benefits:
      '- Lương tháng 13 + thưởng hiệu quả công việc.\n- Bảo hiểm sức khỏe cao cấp cho nhân viên và người thân.\n- 15 ngày phép năm, làm việc hybrid 2 ngày/tuần tại văn phòng.\n- Ngân sách học tập và thiết bị làm việc.',
  },
  {
    id: 1002,
    title: 'Backend Engineer (Java Spring Boot)',
    company: {
      id: 202,
      name: 'Northstar Digital',
      slug: 'northstar-digital',
      logoUrl: null,
      isVerified: true,
      industry: 'IT - Phần mềm',
      sizeRange: '300-500 nhân viên',
    },
    categoryId: 1,
    categoryName: 'IT - Phần mềm',
    location: 'TP. Hồ Chí Minh',
    workMode: 'ONSITE',
    employmentType: 'FULL_TIME',
    experienceLevel: 'MIDDLE',
    salaryMin: 20_000_000,
    salaryMax: 32_000_000,
    currency: 'VND',
    skills: ['Java', 'Spring Boot', 'MySQL', 'Docker'],
    openings: 3,
    publishedAt: daysAgo(2),
    applicationDeadline: inDays(20),
    isFeatured: true,
    isHot: false,
    matchScore: 88,
    description:
      'Northstar Digital mở rộng đội backend để phát triển hệ thống tuyển dụng và đối tác doanh nghiệp quy mô lớn. Bạn sẽ tham gia thiết kế kiến trúc service, tối ưu truy vấn và đảm bảo độ ổn định của hệ thống.',
    responsibilities:
      '- Phát triển REST API bằng Java 21 và Spring Boot.\n- Thiết kế schema, migration và truy vấn hiệu quả trên MySQL.\n- Viết test tự động và tham gia quy trình CI/CD.\n- Theo dõi, xử lý sự cố production cùng đội SRE.',
    requirements:
      '- 2-4 năm kinh nghiệm Java, Spring Boot, JPA.\n- Hiểu về transaction, index, khóa và tối ưu hiệu năng.\n- Quen thuộc Docker, Git và quy trình code review.\n- Tiếng Anh đọc hiểu tài liệu kỹ thuật.',
    benefits:
      '- Thu nhập cạnh tranh, xét tăng lương 2 lần/năm.\n- Chế độ bảo hiểm đầy đủ theo luật và bảo hiểm tai nạn 24/7.\n- Team building, du lịch công ty hàng năm.\n- Lộ trình thăng tiến rõ ràng lên Senior/Tech Lead.',
  },
  {
    id: 1003,
    title: 'Chuyên viên Phân tích Dữ liệu (Data Analyst)',
    company: {
      id: 203,
      name: 'Greenfield Labs',
      slug: 'greenfield-labs',
      logoUrl: null,
      isVerified: true,
      industry: 'Tài chính / Ngân hàng',
      sizeRange: '100-150 nhân viên',
    },
    categoryId: 2,
    categoryName: 'Tài chính / Ngân hàng',
    location: 'Hà Nội',
    workMode: 'ONSITE',
    employmentType: 'FULL_TIME',
    experienceLevel: 'JUNIOR',
    salaryMin: 14_000_000,
    salaryMax: 20_000_000,
    currency: 'VND',
    skills: ['SQL', 'Power BI', 'Python', 'Excel'],
    openings: 1,
    publishedAt: daysAgo(3),
    applicationDeadline: inDays(18),
    isFeatured: false,
    isHot: true,
    matchScore: 79,
    description:
      'Greenfield Labs tìm chuyên viên phân tích dữ liệu để xây dựng báo cáo kinh doanh, theo dõi KPI và hỗ trợ ra quyết định dựa trên dữ liệu cho khối vận hành.',
    responsibilities:
      '- Xây dựng dashboard và báo cáo định kỳ bằng Power BI.\n- Viết truy vấn SQL để trích xuất, làm sạch dữ liệu.\n- Phân tích xu hướng, phát hiện bất thường và đề xuất cải tiến.\n- Phối hợp cùng các phòng ban để thống nhất chỉ số đo lường.',
    requirements:
      '- 1-2 năm kinh nghiệm phân tích dữ liệu.\n- Thành thạo SQL và công cụ trực quan hóa dữ liệu.\n- Tư duy logic, cẩn thận với số liệu.\n- Ưu tiên biết Python cho tự động hóa báo cáo.',
    benefits:
      '- Lương tháng 13, thưởng KPI theo quý.\n- Được đào tạo về công cụ và kỹ năng phân tích.\n- Môi trường trẻ, làm việc nhóm trực tiếp với ban lãnh đạo.\n- Hỗ trợ ăn trưa và gửi xe.',
  },
  {
    id: 1004,
    title: 'Nhân viên Kinh doanh (B2B)',
    company: {
      id: 204,
      name: 'Brightpath Group',
      slug: 'brightpath-group',
      logoUrl: null,
      isVerified: false,
      industry: 'Bán hàng / Kinh doanh',
      sizeRange: '50-100 nhân viên',
    },
    categoryId: 3,
    categoryName: 'Kinh doanh / Bán hàng',
    location: 'Đà Nẵng',
    workMode: 'ONSITE',
    employmentType: 'FULL_TIME',
    experienceLevel: 'JUNIOR',
    salaryMin: 8_000_000,
    salaryMax: 15_000_000,
    currency: 'VND',
    skills: ['B2B Sales', 'Đàm phán', 'CRM'],
    openings: 5,
    publishedAt: daysAgo(1),
    applicationDeadline: inDays(30),
    isFeatured: false,
    isHot: true,
    matchScore: 64,
    description:
      'Brightpath Group tuyển nhân viên kinh doanh B2B phụ trách khách hàng doanh nghiệp khu vực miền Trung, mở rộng thị trường và chăm sóc khách hàng hiện hữu.',
    responsibilities:
      '- Tìm kiếm và phát triển khách hàng doanh nghiệp.\n- Tư vấn giải pháp, báo giá và đàm phán hợp đồng.\n- Cập nhật thông tin khách hàng lên hệ thống CRM.\n- Báo cáo kết quả kinh doanh theo tuần/tháng.',
    requirements:
      '- Có kinh nghiệm kinh doanh B2B là lợi thế.\n- Giao tiếp tốt, chủ động và chịu được áp lực doanh số.\n- Có phương tiện đi lại và sẵn sàng di chuyển trong khu vực.',
    benefits:
      '- Lương cứng 8-15 triệu + hoa hồng không giới hạn.\n- Thưởng nóng theo từng hợp đồng thành công.\n- Đào tạo kỹ năng bán hàng và sản phẩm.\n- Xét nâng bậc theo năng lực.',
  },
  {
    id: 1005,
    title: 'UI/UX Designer (Web & Mobile)',
    company: {
      id: 205,
      name: 'Lumen Studio',
      slug: 'lumen-studio',
      logoUrl: null,
      isVerified: true,
      industry: 'Thiết kế / Sáng tạo',
      sizeRange: '20-50 nhân viên',
    },
    categoryId: 4,
    categoryName: 'Thiết kế / Sáng tạo',
    location: 'TP. Hồ Chí Minh',
    workMode: 'REMOTE',
    employmentType: 'FULL_TIME',
    experienceLevel: 'MIDDLE',
    salaryMin: 16_000_000,
    salaryMax: 24_000_000,
    currency: 'VND',
    skills: ['Figma', 'Design System', 'Prototyping', 'UI/UX'],
    openings: 1,
    publishedAt: daysAgo(4),
    applicationDeadline: inDays(15),
    isFeatured: true,
    isHot: false,
    matchScore: 84,
    description:
      'Lumen Studio tìm UI/UX Designer có tư duy hệ thống để thiết kế sản phẩm SaaS và ứng dụng di động cho khách hàng quốc tế, làm việc hoàn toàn remote.',
    responsibilities:
      '- Thiết kế wireframe, prototype và giao diện chi tiết trên Figma.\n- Xây dựng và duy trì design system dùng chung.\n- Nghiên cứu người dùng, kiểm thử khả dụng và tinh chỉnh trải nghiệm.\n- Phối hợp cùng developer để đảm bảo chất lượng bàn giao.',
    requirements:
      '- 2+ năm kinh nghiệm thiết kế sản phẩm số.\n- Portfolio thể hiện quy trình thiết kế và tư duy hệ thống.\n- Thành thạo Figma, component, auto layout.\n- Giao tiếp tiếng Anh cơ bản.',
    benefits:
      '- Làm việc remote toàn thời gian.\n- Thưởng dự án và phụ cấp thiết bị.\n- Ngân sách học tập hàng năm.\n- Đội ngũ nhỏ, quy trình gọn, nhiều quyền tự chủ.',
  },
  {
    id: 1006,
    title: 'Thực tập sinh Marketing (Content & Social)',
    company: {
      id: 206,
      name: 'Oriental Media',
      slug: 'oriental-media',
      logoUrl: null,
      isVerified: false,
      industry: 'Marketing / Truyền thông',
      sizeRange: '20-50 nhân viên',
    },
    categoryId: 5,
    categoryName: 'Marketing / Truyền thông',
    location: 'Hà Nội',
    workMode: 'ONSITE',
    employmentType: 'INTERNSHIP',
    experienceLevel: 'INTERN',
    salaryMin: 3_000_000,
    salaryMax: 5_000_000,
    currency: 'VND',
    skills: ['Content Writing', 'Social Media', 'Canva'],
    openings: 4,
    publishedAt: daysAgo(5),
    applicationDeadline: inDays(12),
    isFeatured: false,
    isHot: false,
    matchScore: 41,
    description:
      'Oriental Media tuyển thực tập sinh marketing tham gia sản xuất nội dung cho các kênh social, hỗ trợ chiến dịch truyền thông cho khách hàng.',
    responsibilities:
      '- Viết nội dung cho fanpage, TikTok, Instagram.\n- Hỗ trợ lên ý tưởng và sản xuất ấn phẩm đơn giản.\n- Theo dõi hiệu quả bài đăng và báo cáo.\n- Hỗ trợ các hoạt động marketing khác.',
    requirements:
      '- Sinh viên năm 3-4 hoặc mới tốt nghiệp ngành liên quan.\n- Yêu thích viết lách và mạng xã hội.\n- Chăm chỉ, cầu tiến, sẵn sàng học hỏi.\n- Biết Canva là lợi thế.',
    benefits:
      '- Phụ cấp thực tập và hỗ trợ gửi xe.\n- Được đào tạo và tham gia dự án thực tế.\n- Cơ hội lên nhân viên chính thức.\n- Môi trường trẻ, năng động.',
  },
  {
    id: 1007,
    title: 'Kế toán tổng hợp',
    company: {
      id: 207,
      name: 'An Phát Logistics',
      slug: 'an-phat-logistics',
      logoUrl: null,
      isVerified: true,
      industry: 'Kế toán / Tài chính',
      sizeRange: '100-150 nhân viên',
    },
    categoryId: 6,
    categoryName: 'Kế toán / Tài chính',
    location: 'Hà Nội',
    workMode: 'ONSITE',
    employmentType: 'FULL_TIME',
    experienceLevel: 'JUNIOR',
    salaryMin: 10_000_000,
    salaryMax: 14_000_000,
    currency: 'VND',
    skills: ['Kế toán', 'Thuế', 'Excel', 'MISA'],
    openings: 2,
    publishedAt: daysAgo(6),
    applicationDeadline: inDays(22),
    isFeatured: false,
    isHot: false,
    matchScore: 52,
    description:
      'An Phát Logistics tìm kế toán tổng hợp phụ trách sổ sách, hóa đơn và báo cáo tài chính của công ty trong lĩnh vực vận tải - kho bãi.',
    responsibilities:
      '- Ghi chép và theo dõi sổ sách kế toán hàng ngày.\n- Kê khai thuế, lập báo cáo tài chính định kỳ.\n- Đối chiếu công nợ và hỗ trợ kiểm toán.\n- Lưu trữ chứng từ theo quy định.',
    requirements:
      '- 1-3 năm kinh nghiệm kế toán tổng hợp.\n- Thành thạo Excel, phần mềm kế toán.\n- Hiểu biết pháp luật về thuế, kế toán.\n- Cẩn thận, trung thực, chịu được áp lực.',
    benefits:
      '- Lương tháng 13, thưởng hiệu quả.\n- Đóng bảo hiểm đầy đủ.\n- Nghỉ phép 12 ngày/năm.\n- Môi trường ổn định, ít tăng ca.',
  },
  {
    id: 1008,
    title: 'DevOps Engineer (AWS/Kubernetes)',
    company: {
      id: 208,
      name: 'Cloudpeak Technology',
      slug: 'cloudpeak-technology',
      logoUrl: null,
      isVerified: true,
      industry: 'IT - Phần mềm',
      sizeRange: '150-300 nhân viên',
    },
    categoryId: 1,
    categoryName: 'IT - Phần mềm',
    location: 'TP. Hồ Chí Minh',
    workMode: 'HYBRID',
    employmentType: 'FULL_TIME',
    experienceLevel: 'SENIOR',
    salaryMin: 30_000_000,
    salaryMax: 50_000_000,
    currency: 'VND',
    skills: ['AWS', 'Kubernetes', 'Terraform', 'CI/CD'],
    openings: 1,
    publishedAt: daysAgo(2),
    applicationDeadline: inDays(28),
    isFeatured: true,
    isHot: true,
    matchScore: 81,
    description:
      'Cloudpeak Technology cần DevOps Engineer vận hành hạ tầng cloud cho nền tảng phục vụ hàng triệu người dùng, đảm bảo độ sẵn sàng và bảo mật.',
    responsibilities:
      '- Quản lý hạ tầng trên AWS bằng Terraform.\n- Vận hành cluster Kubernetes và CI/CD pipeline.\n- Giám sát, cảnh báo và tối ưu chi phí cloud.\n- Phối hợp cùng đội phát triển để triển khai an toàn.',
    requirements:
      '- 3+ năm kinh nghiệm DevOps/SRE.\n- Thành thạo AWS, Kubernetes, Docker, Terraform.\n- Kinh nghiệm xây dựng CI/CD (GitHub Actions, GitLab CI).\n- Hiểu về bảo mật và observability.',
    benefits:
      '- Thu nhập 30-50 triệu, review 2 lần/năm.\n- Bảo hiểm sức khỏe quốc tế.\n- Ngân sách chứng chỉ cloud.\n- Làm việc hybrid, thiết bị làm việc cao cấp.',
  },
  {
    id: 1009,
    title: 'Chuyên viên Nhân sự - Tuyển dụng (TA)',
    company: {
      id: 209,
      name: 'Visionary HR',
      slug: 'visionary-hr',
      logoUrl: null,
      isVerified: false,
      industry: 'Nhân sự / Hành chính',
      sizeRange: '50-100 nhân viên',
    },
    categoryId: 7,
    categoryName: 'Nhân sự / Hành chính',
    location: 'Hà Nội',
    workMode: 'ONSITE',
    employmentType: 'FULL_TIME',
    experienceLevel: 'MIDDLE',
    salaryMin: 12_000_000,
    salaryMax: 18_000_000,
    currency: 'VND',
    skills: ['Tuyển dụng', 'Headhunting', 'Phỏng vấn', 'HR'],
    openings: 2,
    publishedAt: daysAgo(7),
    applicationDeadline: inDays(16),
    isFeatured: false,
    isHot: false,
    matchScore: 58,
    description:
      'Visionary HR tìm chuyên viên tuyển dụng phụ trách các vị trí IT và kinh doanh cho khách hàng doanh nghiệp, từ tìm nguồn đến phỏng vấn và thương lượng.',
    responsibilities:
      '- Tìm nguồn ứng viên qua nhiều kênh.\n- Sàng lọc CV, phỏng vấn sơ bộ và giới thiệu ứng viên.\n- Phối hợp với khách hàng để sắp xếp phỏng vấn.\n- Quản lý dữ liệu ứng viên và báo cáo.',
    requirements:
      '- 2+ năm kinh nghiệm tuyển dụng.\n- Kỹ năng giao tiếp và đàm phán tốt.\n- Chủ động, kiên nhẫn, định hướng KPI.\n- Ưu tiên có mạng lưới ứng viên IT.',
    benefits:
      '- Lương cứng + thưởng theo thành tích tuyển dụng.\n- Đào tạo kỹ năng headhunting.\n- Bảo hiểm đầy đủ, du lịch công ty.\n- Lộ trình lên Team Lead.',
  },
  {
    id: 1010,
    title: 'Chăm sóc khách hàng (Tiếng Anh)',
    company: {
      id: 210,
      name: 'Skyline Support',
      slug: 'skyline-support',
      logoUrl: null,
      isVerified: true,
      industry: 'Dịch vụ khách hàng',
      sizeRange: '300-500 nhân viên',
    },
    categoryId: 8,
    categoryName: 'Dịch vụ khách hàng',
    location: 'Đà Nẵng',
    workMode: 'ONSITE',
    employmentType: 'FULL_TIME',
    experienceLevel: 'FRESHER',
    salaryMin: 9_000_000,
    salaryMax: 13_000_000,
    currency: 'VND',
    skills: ['English', 'Customer Service', 'CRM'],
    openings: 10,
    publishedAt: daysAgo(3),
    applicationDeadline: inDays(26),
    isFeatured: false,
    isHot: true,
    matchScore: 47,
    description:
      'Skyline Support tuyển nhân viên chăm sóc khách hàng tiếng Anh cho thị trường quốc tế, xử lý yêu cầu qua chat và email.',
    responsibilities:
      '- Tiếp nhận và xử lý yêu cầu khách hàng qua chat/email.\n- Giải đáp thắc mắc về sản phẩm, dịch vụ.\n- Ghi nhận phản hồi và phối hợp xử lý khiếu nại.\n- Đảm bảo chỉ số hài lòng khách hàng.',
    requirements:
      '- Tiếng Anh giao tiếp tốt (B2 trở lên).\n- Kỹ năng giao tiếp và xử lý tình huống.\n- Chăm chỉ, kiên nhẫn, thái độ tích cực.\n- Không yêu cầu kinh nghiệm, được đào tạo.',
    benefits:
      '- Lương 9-13 triệu + thưởng KPI.\n- Đào tạo bài bản trong 2 tuần.\n- Bảo hiểm đầy đủ, hỗ trợ ăn ca.\n- Cơ hội làm việc môi trường quốc tế.',
  },
  {
    id: 1011,
    title: 'Mobile Developer (Flutter)',
    company: {
      id: 211,
      name: 'Finnovate Labs',
      slug: 'finnovate-labs',
      logoUrl: null,
      isVerified: true,
      industry: 'IT - Phần mềm',
      sizeRange: '50-100 nhân viên',
    },
    categoryId: 1,
    categoryName: 'IT - Phần mềm',
    location: 'TP. Hồ Chí Minh',
    workMode: 'REMOTE',
    employmentType: 'CONTRACT',
    experienceLevel: 'MIDDLE',
    salaryMin: 18_000_000,
    salaryMax: 28_000_000,
    currency: 'VND',
    skills: ['Flutter', 'Dart', 'Firebase', 'REST API'],
    openings: 2,
    publishedAt: daysAgo(8),
    applicationDeadline: inDays(14),
    isFeatured: false,
    isHot: false,
    matchScore: 69,
    description:
      'Finnovate Labs phát triển ứng dụng tài chính cá nhân và cần Mobile Developer Flutter cho hợp đồng 6-12 tháng, có thể gia hạn.',
    responsibilities:
      '- Phát triển tính năng ứng dụng Flutter cho iOS/Android.\n- Tích hợp REST API và Firebase.\n- Tối ưu hiệu năng, xử lý lỗi và responsive UI.\n- Phối hợp với đội QA để đảm bảo chất lượng.',
    requirements:
      '- 2+ năm kinh nghiệm Flutter/Dart.\n- Đã phát hành ít nhất 1 ứng dụng lên store.\n- Hiểu về state management và clean architecture.\n- Có thể làm việc remote.',
    benefits:
      '- Thu nhập hấp dẫn theo hợp đồng.\n- Linh hoạt thời gian, làm việc remote.\n- Cơ hội chuyển thành nhân viên chính thức.\n- Thiết bị làm việc được cấp.',
  },
  {
    id: 1012,
    title: 'Trưởng phòng Kinh doanh (Sales Manager)',
    company: {
      id: 212,
      name: 'Evergreen Distribution',
      slug: 'evergreen-distribution',
      logoUrl: null,
      isVerified: true,
      industry: 'Bán hàng / Kinh doanh',
      sizeRange: '300-500 nhân viên',
    },
    categoryId: 3,
    categoryName: 'Kinh doanh / Bán hàng',
    location: 'Hà Nội',
    workMode: 'ONSITE',
    employmentType: 'FULL_TIME',
    experienceLevel: 'LEAD',
    salaryMin: 25_000_000,
    salaryMax: 35_000_000,
    currency: 'VND',
    skills: ['Sales Management', 'B2B', 'Team Leadership'],
    openings: 1,
    publishedAt: daysAgo(9),
    applicationDeadline: inDays(19),
    isFeatured: false,
    isHot: false,
    matchScore: 55,
    description:
      'Evergreen Distribution cần Trưởng phòng Kinh doanh quản lý đội ngũ 8-10 người, xây dựng chiến lược và đạt mục tiêu doanh thu khu vực phía Bắc.',
    responsibilities:
      '- Xây dựng kế hoạch kinh doanh và chỉ tiêu đội ngũ.\n- Quản lý, đào tạo và phát triển đội sale.\n- Phát triển quan hệ với khách hàng lớn.\n- Báo cáo doanh thu và đề xuất chiến lược.',
    requirements:
      '- 4+ năm kinh nghiệm kinh doanh, trong đó >=1 năm quản lý đội.\n- Tư duy chiến lược, kỹ năng lãnh đạo.\n- Thành thạo báo cáo và phân tích số liệu.',
    benefits:
      '- Lương 25-35 triệu + thưởng doanh số.\n- Bảo hiểm sức khỏe, xe công tác.\n- Du lịch nghỉ dưỡng hàng năm.\n- Lộ trình lên Giám đốc kinh doanh.',
  },
];

const toSummary = (job: FakeJobRecord): JobSummary => ({
  id: job.id,
  title: job.title,
  company: job.company,
  categoryId: job.categoryId,
  categoryName: job.categoryName,
  location: job.location,
  workMode: job.workMode,
  employmentType: job.employmentType,
  experienceLevel: job.experienceLevel,
  salaryMin: job.salaryMin,
  salaryMax: job.salaryMax,
  currency: job.currency,
  skills: job.skills,
  openings: job.openings,
  publishedAt: job.publishedAt,
  applicationDeadline: job.applicationDeadline,
  isFeatured: job.isFeatured,
  isHot: job.isHot,
  matchScore: job.matchScore,
});

const toDetail = (job: FakeJobRecord): JobDetail => ({
  ...toSummary(job),
  description: job.description,
  responsibilities: job.responsibilities,
  requirements: job.requirements,
  benefits: job.benefits,
});

const matchesKeyword = (job: FakeJobRecord, keyword: string): boolean => {
  if (!keyword) return true;
  const text = keyword.trim().toLowerCase();
  return (
    job.title.toLowerCase().includes(text) ||
    job.company.name.toLowerCase().includes(text) ||
    job.categoryName.toLowerCase().includes(text) ||
    job.skills.some((skill) => skill.toLowerCase().includes(text))
  );
};

const sortJobs = (jobs: FakeJobRecord[], filters: JobSearchFilters): FakeJobRecord[] => {
  const sorted = [...jobs];
  if (filters.sort === 'RECENT') {
    sorted.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  } else if (filters.sort === 'SALARY_DESC') {
    sorted.sort((a, b) => (b.salaryMax ?? 0) - (a.salaryMax ?? 0));
  } else {
    sorted.sort((a, b) => b.matchScore - a.matchScore);
  }
  return sorted;
};

const filterJobs = (filters: JobSearchFilters): FakeJobRecord[] =>
  fakeJobs.filter((job) => {
    if (!matchesKeyword(job, filters.keyword)) return false;
    if (filters.categoryId !== null && job.categoryId !== filters.categoryId) return false;
    if (filters.location !== null && job.location !== filters.location) return false;
    if (filters.salaryMin !== null && (job.salaryMax ?? 0) < filters.salaryMin) return false;
    if (filters.experienceLevels.length > 0 && !filters.experienceLevels.includes(job.experienceLevel)) {
      return false;
    }
    if (filters.employmentTypes.length > 0 && !filters.employmentTypes.includes(job.employmentType)) {
      return false;
    }
    if (filters.workModes.length > 0 && !filters.workModes.includes(job.workMode)) return false;
    return true;
  });

const buildFilterOptions = (): JobFilterOptions => {
  const categoryCounts = new Map<number, { name: string; count: number }>();
  for (const job of fakeJobs) {
    const current = categoryCounts.get(job.categoryId);
    if (current) {
      current.count += 1;
    } else {
      categoryCounts.set(job.categoryId, { name: job.categoryName, count: 1 });
    }
  }
  const locations = Array.from(new Set(fakeJobs.map((job) => job.location))).sort((a, b) =>
    a.localeCompare(b, 'vi'),
  );

  return {
    totalJobs: fakeJobs.length,
    locations,
    categories: Array.from(categoryCounts.entries())
      .map(([id, value]) => ({ id, name: value.name, count: value.count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi')),
  };
};

const toQueryParams = (filters: JobSearchFilters): Record<string, string | number> => {
  const params: Record<string, string | number> = {
    page: filters.page,
    size: filters.size,
  };
  if (filters.keyword.trim()) params.keyword = filters.keyword.trim();
  if (filters.categoryId !== null) params.categoryId = filters.categoryId;
  if (filters.location) params.location = filters.location;
  if (filters.salaryMin !== null) params.salaryMin = filters.salaryMin;
  if (filters.experienceLevels.length) params.experienceLevels = filters.experienceLevels.join(',');
  if (filters.employmentTypes.length) params.employmentTypes = filters.employmentTypes.join(',');
  if (filters.workModes.length) params.workModes = filters.workModes.join(',');
  params.sort = filters.sort;
  return params;
};

export const jobApi = {
  /** GET /api/jobs — backend contract pending. */
  search: async (filters: JobSearchFilters): Promise<PageResponse<JobSummary>> => {
    if (!USE_FAKE_DATA) {
      return unwrap(await apiClient.get('/jobs', { params: toQueryParams(filters) }));
    }

    const matched = sortJobs(filterJobs(filters), filters);
    const start = filters.page * filters.size;
    const items = matched.slice(start, start + filters.size).map(toSummary);
    return {
      items,
      page: filters.page,
      size: filters.size,
      totalElements: matched.length,
      totalPages: Math.max(Math.ceil(matched.length / filters.size), 1),
    };
  },

  /** GET /api/jobs/{id} — backend contract pending. */
  getDetail: async (id: number): Promise<JobDetail> => {
    if (!USE_FAKE_DATA) {
      return unwrap(await apiClient.get(`/jobs/${id}`));
    }

    const job = fakeJobs.find((item) => item.id === id);
    if (!job) {
      throw new Error('JOB_NOT_FOUND');
    }
    return toDetail(job);
  },

  /** GET /api/jobs/filter-options — backend contract pending. */
  getFilterOptions: async (): Promise<JobFilterOptions> => {
    if (!USE_FAKE_DATA) {
      return unwrap(await apiClient.get('/jobs/filter-options'));
    }
    return buildFilterOptions();
  },

  /** POST /api/candidate/applications — backend contract pending for the mock flow. */
  apply: async (payload: ApplyJobRequest): Promise<ApplyJobResponse> => {
    if (!USE_FAKE_DATA) {
      return unwrap(await apiClient.post('/candidate/applications', payload));
    }
    return { applicationId: payload.jobId * 10 + 1 };
  },
};
