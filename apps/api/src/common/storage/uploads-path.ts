import { existsSync } from 'node:fs';
import { join } from 'node:path';

const CONTAINER_UPLOADS_ROOT = '/app/uploads';

export const resolveUploadsRoot = (): string => {
  if (existsSync(CONTAINER_UPLOADS_ROOT)) {
    return CONTAINER_UPLOADS_ROOT;
  }

  const monorepoUploadsRoot = join(process.cwd(), 'apps', 'api', 'uploads');
  if (existsSync(join(process.cwd(), 'apps', 'api'))) {
    return monorepoUploadsRoot;
  }

  return join(process.cwd(), 'uploads');
};

export const resolvePostImagesDirectory = (): string => {
  return join(resolveUploadsRoot(), 'images');
};
