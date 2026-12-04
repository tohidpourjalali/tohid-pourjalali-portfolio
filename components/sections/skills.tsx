import { Cog, Code2, SlidersHorizontal, Bot, ArrowUpRight } from 'lucide-react';
import { skills } from '@/content/profile';
import { SectionHeading } from './section-heading';
import { Card } from '@/components/ui/card';
const icons = {
  engineering: Cog,
  programming: Code2,
  control: SlidersHorizontal,
  robotics: Bot,
};
export function Skills() {
  return (
    <section
      id="skills"
      className="section skills-section"
      tabIndex={-1}
      aria-labelledby="skills-title"
    >
      <div className="container">
        <div className="skills-heading">
          <SectionHeading
            id="skills-title"
            number="02"
            label="SKILLS"
            title="A cross-disciplinary toolkit."
            description="Engineering principles, computational tools, and intelligent systems — connected by a systems-level approach."
          />
          <span className="section-side-note mono">
            FOUNDATIONS → POSSIBILITIES
          </span>
        </div>
        <div className="skills-grid">
          {skills.map((group, i) => {
            const Icon = icons[group.icon];
            return (
              <Card className="skill-card" key={group.name}>
                <div className="skill-card-top">
                  <span className="skill-icon">
                    <Icon size={23} strokeWidth={1.5} />
                  </span>
                  <span className="mono skill-index">0{i + 1}</span>
                </div>
                <h3>{group.name}</h3>
                <p className="skill-caption">{group.caption}</p>
                <ul>
                  {group.items.map(([name, description]) => (
                    <li key={name}>
                      <span className="skill-bullet" />
                      <div>
                        <h4>
                          {name}
                          {name === 'ROS 2' && (
                            <span className="theory-label">Theoretical</span>
                          )}
                        </h4>
                        <p>{description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
        <p className="skills-footnote">
          <ArrowUpRight size={15} />
          <span>
            A toolkit for continued learning, not a claim of equal proficiency
            in every area.
          </span>
        </p>
      </div>
    </section>
  );
}
