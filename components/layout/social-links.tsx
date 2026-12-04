import { Mail, ArrowUpRight } from 'lucide-react';
import { GithubIcon, LinkedinIcon } from '@/components/ui/social-icons';
import { site } from '@/config/site';
export function SocialLinks({
  links = site,
}: { links?: Pick<typeof site, 'email' | 'linkedin' | 'github'> } = {}) {
  if (!links.linkedin && !links.github && !links.email) return null;
  return (
    <div className="social-links">
      {links.email && (
        <a href={`mailto:${links.email}`}>
          <Mail size={17} />
          {links.email}
          <ArrowUpRight size={14} />
        </a>
      )}
      {links.linkedin && (
        <div className="social-profile">
          <a
            href={links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Tohid Pourjalali on LinkedIn (opens in a new tab)"
          >
            <LinkedinIcon />
            LinkedIn
            <ArrowUpRight size={14} />
          </a>
        </div>
      )}
      {links.github && (
        <div className="social-profile">
          <a
            href={links.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Tohid Pourjalali on GitHub (opens in a new tab)"
          >
            <GithubIcon />
            GitHub
            <ArrowUpRight size={14} />
          </a>
        </div>
      )}
    </div>
  );
}
