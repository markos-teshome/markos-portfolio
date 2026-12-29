import type { Project } from '@/types/content';
import { hasAsset } from '@/utils/assets';

/** Screenshots whose files really exist. */
export const availableImages = (project: Project) => (project.images ?? []).filter((image) => hasAsset(image.src));
