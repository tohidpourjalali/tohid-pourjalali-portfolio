import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { site } from '@/config/site';
// This module is imported only by server components. Never show a missing download.
export function availableResume() {
  return site.resume && existsSync(join(process.cwd(), 'public', site.resume))
    ? site.resume
    : undefined;
}
