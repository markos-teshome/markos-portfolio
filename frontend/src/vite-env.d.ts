/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CONTENT_SOURCE?: 'local' | 'api';
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_SITE_URL?: string;
}

declare module 'virtual:public-assets' {
  const files: string[];
  export default files;
}

declare module 'virtual:portfolio-content/*' {
  import type { PortfolioContent } from '@/types/content';
  /** Null when the build uses the API. */
  const content: PortfolioContent | null;
  export default content;
}
