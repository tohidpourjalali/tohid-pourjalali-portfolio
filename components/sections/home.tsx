import {
  ArrowRight,
  ArrowDown,
  GraduationCap,
  Cog,
  Bot,
  SlidersHorizontal,
  BrainCircuit,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Portrait } from './portrait';
import { profile } from '@/content/profile';
import { availableResume } from '@/lib/assets';
import { SocialLinks } from '@/components/layout/social-links';
const snapshot = [
  { icon: GraduationCap, label: 'MSc', text: 'Mechanical Engineering' },
  { icon: Bot, label: 'INTEREST', text: 'Robotics & Mechatronics' },
  { icon: SlidersHorizontal, label: 'INTEREST', text: 'Intelligent Control' },
  { icon: BrainCircuit, label: 'INTEREST', text: 'Artificial Intelligence' },
];
export function Home() {
  const resume = availableResume();
  return (
    <section
      id="home"
      className="home-section"
      tabIndex={-1}
      aria-labelledby="home-title"
    >
      <div className="container">
        <div className="hero-layout">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow">
              <span className="label-line" /> MECHANICS. INTELLIGENCE.
              POSSIBILITY.
            </p>
            <h1 id="home-title">
              Tohid
              <br />
              <span>Pourjalali</span>
              <span className="name-dot">.</span>
            </h1>
            <p className="professional-title">{profile.title}</p>
            <p className="hero-intro">{profile.introduction}</p>
            <div className="hero-actions">
              <Button asChild>
                <a href="#about">
                  About Me
                  <ArrowRight size={17} />
                </a>
              </Button>
              <Button variant="outline" asChild>
                <a href="#contact">
                  Contact Me
                  <ArrowUpRightIcon />
                </a>
              </Button>
              {resume && (
                <Button variant="ghost" asChild>
                  <a href={resume} download>
                    Résumé
                    <Download size={17} />
                  </a>
                </Button>
              )}
            </div>
            <SocialLinks />
            <div className="hero-note">
              <Cog size={15} />
              <span>Mechanical foundations. An interdisciplinary outlook.</span>
            </div>
          </div>
          <Portrait />
        </div>
        <div className="snapshot">
          {snapshot.map(({ icon: Icon, label, text }) => (
            <div className="snapshot-item" key={text}>
              <Icon size={22} strokeWidth={1.5} />
              <div>
                <p className="mono">{label}</p>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
        <a className="scroll-link mono" href="#about">
          A CLOSER LOOK
          <ArrowDown size={14} />
        </a>
      </div>
    </section>
  );
}
function ArrowUpRightIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M7 17 17 7M7 7h10v10" />
    </svg>
  );
}
