/** Configuration is an owner-verification boundary, not automatic identity verification. */
export function profileUrl(
  value: string | undefined,
  platform: 'linkedin' | 'github',
) {
  if (!value || value !== value.trim()) return undefined;
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash
    )
      return undefined;
    const valid =
      platform === 'linkedin'
        ? ['linkedin.com', 'www.linkedin.com'].includes(url.hostname) &&
          /^\/in\/[\p{L}\p{N}_-]+\/?$/u.test(decodeURIComponent(url.pathname))
        : url.hostname === 'github.com' &&
          !url.pathname.includes('--') &&
          /^\/[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?\/?$/.test(
            url.pathname,
          ) &&
          ![
            'about',
            'features',
            'settings',
            'login',
            'signup',
            'orgs',
            'organizations',
            'topics',
            'explore',
            'marketplace',
            'pricing',
            'enterprise',
            'sponsors',
            'collections',
            'events',
            'security',
            'contact',
            'readme',
            'site',
            'apps',
            'users',
            'search',
            'notifications',
            'new',
            'codespaces',
            'account',
            'copilot',
            'issues',
            'pulls',
            'dashboard',
            'sessions',
          ].includes(url.pathname.split('/')[1].toLowerCase());
    return valid ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}
// Exact profiles supplied and confirmed by the owner. Public env values may override these.
export const ownerProfiles = {
  linkedinUrl: 'https://linkedin.com/in/tohidpourjalali',
  githubUrl: 'https://github.com/tohidpourjalali',
} as const;
export const socialLinks = {
  linkedinUrl: profileUrl(
    process.env.NEXT_PUBLIC_LINKEDIN_URL || ownerProfiles.linkedinUrl,
    'linkedin',
  ),
  githubUrl: profileUrl(
    process.env.NEXT_PUBLIC_GITHUB_URL || ownerProfiles.githubUrl,
    'github',
  ),
};
