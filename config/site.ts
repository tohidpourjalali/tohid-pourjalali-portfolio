import { socialLinks } from './social-links';
function verifiedUrl(value: string | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}
// Populate only with owner-verified information. These values are public at build time.
export const site = {
  name: 'Tohid Pourjalali',
  title: 'Tohid Pourjalali | Mechanical Engineer, Robotics & AI',
  description:
    'Personal portfolio of Tohid Pourjalali, a Mechanical Engineer interested in robotics, mechatronics, artificial intelligence, and intelligent control systems.',
  url: verifiedUrl(process.env.NEXT_PUBLIC_SITE_URL),
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || undefined,
  linkedin: socialLinks.linkedinUrl,
  github: socialLinks.githubUrl,
  // Set only after placing an actual owner-supplied PDF under public/.
  resume: process.env.NEXT_PUBLIC_RESUME_PATH?.match(
    /^\/[a-zA-Z0-9/_-]+\.pdf$/,
  )?.[0],
};
export const navigation = ['Home', 'About', 'Skills', 'Contact'] as const;
