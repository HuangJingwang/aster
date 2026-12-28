export const GISCUS_CONFIG = {
  repo: 'HuangJingwang/aster',
  repoId: 'R_kgDOS3JTPA',
  category: 'General',
  categoryId: 'DIC_kwDOS3JTPM4DOjHs',
  discussionsUrl: 'https://github.com/HuangJingwang/aster/discussions',
  appInstallUrl: 'https://github.com/apps/giscus',
} as const;

export function resolveGiscusTheme(siteTheme: string | undefined): 'noborder_light' | 'noborder_dark' {
  return siteTheme === 'summer-night' ? 'noborder_dark' : 'noborder_light';
}

export function isGiscusSetupError(errorMessage: string): boolean {
  const normalized = errorMessage.trim().toLowerCase();
  if (!normalized || normalized.includes('discussion not found')) {
    return false;
  }
  return (
    normalized.includes('not installed') ||
    normalized.includes('not enabled') ||
    normalized.includes('repository not found') ||
    normalized.includes('category not found')
  );
}
