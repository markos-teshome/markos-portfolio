import type { RouteObject } from 'react-router';
import { Layout } from '@/components/layout/Layout';
import { LoadingState } from '@/components/ui/States';
import { ErrorPage } from '@/pages/ErrorPage';
import { HomePage } from '@/pages/HomePage';

/** The homepage ships in the main bundle; other pages load on demand. */
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <LoadingState />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', lazy: async () => ({ Component: (await import('@/pages/AboutPage')).AboutPage }) },
      { path: 'skills', lazy: async () => ({ Component: (await import('@/pages/SkillsPage')).SkillsPage }) },
      { path: 'projects', lazy: async () => ({ Component: (await import('@/pages/ProjectsPage')).ProjectsPage }) },
      {
        path: 'projects/:slug',
        lazy: async () => ({ Component: (await import('@/pages/ProjectDetailPage')).ProjectDetailPage }),
      },
      { path: 'experience', lazy: async () => ({ Component: (await import('@/pages/ExperiencePage')).ExperiencePage }) },
      { path: 'academic', lazy: async () => ({ Component: (await import('@/pages/AcademicPage')).AcademicPage }) },
      { path: 'credentials', lazy: async () => ({ Component: (await import('@/pages/CredentialsPage')).CredentialsPage }) },
      { path: 'leadership', lazy: async () => ({ Component: (await import('@/pages/LeadershipPage')).LeadershipPage }) },
      { path: 'services', lazy: async () => ({ Component: (await import('@/pages/ServicesPage')).ServicesPage }) },
      { path: 'resume', lazy: async () => ({ Component: (await import('@/pages/ResumePage')).ResumePage }) },
      { path: 'academic-cv', lazy: async () => ({ Component: (await import('@/pages/AcademicCvPage')).AcademicCvPage }) },
      { path: 'contact', lazy: async () => ({ Component: (await import('@/pages/ContactPage')).ContactPage }) },
      { path: '*', lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).NotFoundPage }) },
    ],
  },
];
