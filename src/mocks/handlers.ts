import { http, HttpResponse } from 'msw';
import { authHandlers } from './authHandlers';
import type {
  CategoryRequest,
  CategoryResponse,
  CategoryTreeNode,
  CompanyRequest,
  CompanyResponse,
  CompanyStatus,
  RecruiterProfileRequest,
  RecruiterProfileResponse,
  SkillRequest,
  SkillResponse,
} from '@/types/foundation';

const categories: CategoryTreeNode[] = [
  {
    id: 1,
    name: 'Engineering',
    slug: 'engineering',
    children: [
      { id: 2, name: 'Software Development', slug: 'software-development', children: [] },
      { id: 3, name: 'Data & Analytics', slug: 'data-analytics', children: [] },
    ],
  },
  {
    id: 4,
    name: 'Business',
    slug: 'business',
    children: [
      { id: 5, name: 'Sales', slug: 'sales', children: [] },
      { id: 6, name: 'Marketing', slug: 'marketing', children: [] },
    ],
  },
];

const skills: SkillResponse[] = [
  { id: 1, name: 'React', category: 'Frontend', aliases: ['ReactJS'] },
  { id: 2, name: 'TypeScript', category: 'Frontend', aliases: ['TS'] },
  { id: 3, name: 'Java', category: 'Backend', aliases: [] },
  { id: 4, name: 'SQL', category: 'Data', aliases: ['Structured Query Language'] },
];

const companies: CompanyResponse[] = [
  {
    id: 101,
    name: 'Northstar Digital',
    taxCode: '0312345678',
    description: 'Product engineering and digital consulting team.',
    website: 'https://northstar.example',
    industry: 'Technology',
    sizeRange: '51-200',
    address: 'Ho Chi Minh City',
    status: 'PENDING',
  },
  {
    id: 102,
    name: 'Greenfield Labs',
    taxCode: '0312345679',
    description: 'Building data products for growing businesses.',
    website: 'https://greenfield.example',
    industry: 'Software',
    sizeRange: '11-50',
    address: 'Da Nang',
    status: 'PENDING',
  },
  {
    id: 103,
    name: 'Brightpath Group',
    taxCode: '0312345680',
    description: 'A regional consulting and services company.',
    website: 'https://brightpath.example',
    industry: 'Consulting',
    sizeRange: '201-500',
    address: 'Ha Noi',
    status: 'VERIFIED',
  },
];

let nextId = 200;
let myCompany: CompanyResponse | null = null;
let myRecruiterProfile: RecruiterProfileResponse | null = null;

const respond = <T>(data: T, message: string, status = 200) =>
  HttpResponse.json(
    { success: true, message, data, timestamp: new Date().toISOString() },
    { status },
  );

const makeSlug = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const insertCategory = (
  request: CategoryRequest,
  existingId?: number,
): CategoryResponse => {
  const result: CategoryResponse = {
    id: existingId ?? nextId++,
    parentId: request.parentId,
    name: request.name.trim(),
    slug: makeSlug(request.name),
  };
  if (request.parentId === null) {
    const root = categories.find((category) => category.id === existingId);
    if (root) {
      root.name = result.name;
      root.slug = result.slug;
    } else {
      categories.push({ ...result, children: [] });
    }
    return result;
  }
  const parent = categories.find((category) => category.id === request.parentId);
  if (parent) {
    const child = parent.children.find((category) => category.id === existingId);
    if (child) {
      child.name = result.name;
      child.slug = result.slug;
    } else {
      parent.children.push({ ...result, children: [] });
    }
  }
  return result;
};

export const handlers = [
  ...authHandlers,
  http.get('/api/categories', () => respond(categories, 'Categories loaded.')),
  http.post('/api/admin/categories', async ({ request }) => {
    const payload = (await request.json()) as CategoryRequest;
    return respond(insertCategory(payload), 'Category created.', 201);
  }),
  http.put('/api/admin/categories/:id', async ({ params, request }) => {
    const payload = (await request.json()) as CategoryRequest;
    return respond(
      insertCategory(payload, Number(params.id)),
      'Category updated.',
    );
  }),
  http.get('/api/skills', ({ request }) => {
    const query = new URL(request.url).searchParams.get('q')?.trim().toLowerCase() ?? '';
    const matches = skills.filter(
      ({ name, category, aliases }) =>
        !query ||
        name.toLowerCase().includes(query) ||
        category.toLowerCase().includes(query) ||
        aliases.some((alias) => alias.toLowerCase().includes(query)),
    );
    return respond(matches, 'Skills loaded.');
  }),
  http.post('/api/admin/skills', async ({ request }) => {
    const payload = (await request.json()) as SkillRequest;
    const skill: SkillResponse = { ...payload, id: nextId++, aliases: [] };
    skills.push(skill);
    return respond(skill, 'Skill created.', 201);
  }),
  http.post('/api/admin/skills/:id/aliases', async ({ params, request }) => {
    const payload = (await request.json()) as { alias: string };
    const skill = skills.find(({ id }) => id === Number(params.id));
    if (!skill) {
      return HttpResponse.json(
        {
          code: 'SKILL_NOT_FOUND',
          message: 'Skill not found.',
          fields: null,
        },
        { status: 404 },
      );
    }
    if (!skill.aliases.includes(payload.alias.trim())) {
      skill.aliases.push(payload.alias.trim());
    }
    return respond(skill, 'Alias added.');
  }),
  http.get('/api/companies/me', () => respond(myCompany, 'Company profile loaded.')),
  http.post('/api/companies', async ({ request }) => {
    const payload = (await request.json()) as CompanyRequest;
    myCompany = { ...payload, id: nextId++, status: 'PENDING' };
    companies.unshift(myCompany);
    return respond(myCompany, 'Company registered.', 201);
  }),
  http.put('/api/companies/me', async ({ request }) => {
    const payload = (await request.json()) as CompanyRequest;
    myCompany = { ...payload, id: myCompany?.id ?? nextId++, status: myCompany?.status ?? 'PENDING' };
    const index = companies.findIndex(({ id }) => id === myCompany?.id);
    if (index >= 0) companies[index] = myCompany;
    else companies.unshift(myCompany);
    return respond(myCompany, 'Company profile updated.');
  }),
  http.get('/api/recruiter/profile', () =>
    respond(myRecruiterProfile, 'Recruiter profile loaded.'),
  ),
  http.post('/api/recruiter/profile', async ({ request }) => {
    const payload = (await request.json()) as RecruiterProfileRequest;
    myRecruiterProfile = { ...payload, id: nextId++ };
    return respond(myRecruiterProfile, 'Recruiter profile created.', 201);
  }),
  http.put('/api/recruiter/profile', async ({ request }) => {
    const payload = (await request.json()) as RecruiterProfileRequest;
    myRecruiterProfile = { ...payload, id: myRecruiterProfile?.id ?? nextId++ };
    return respond(myRecruiterProfile, 'Recruiter profile updated.');
  }),
  http.get('/api/admin/companies', ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get('status') as CompanyStatus | null;
    const matches = status
      ? companies.filter((company) => company.status === status)
      : companies;
    return respond(matches, 'Companies loaded.');
  }),
  http.patch('/api/admin/companies/:id/status', async ({ params, request }) => {
    const { status } = (await request.json()) as {
      status: Exclude<CompanyStatus, 'PENDING'>;
    };
    const company = companies.find(({ id }) => id === Number(params.id));
    if (!company) {
      return HttpResponse.json(
        {
          code: 'COMPANY_NOT_FOUND',
          message: 'Company not found.',
          fields: null,
        },
        { status: 404 },
      );
    }
    company.status = status;
    if (myCompany?.id === company.id) myCompany.status = status;
    return respond(company, 'Company status updated.');
  }),
];
