import { GraduationCap, Factory, ArrowUpRight } from 'lucide-react';
import { profile } from '@/content/profile';
import { SectionHeading } from './section-heading';
import { Card } from '@/components/ui/card';
export function About() {
  return (
    <section
      id="about"
      className="section about-section"
      tabIndex={-1}
      aria-labelledby="about-title"
    >
      <div className="container">
        <SectionHeading
          id="about-title"
          number="01"
          label="ABOUT"
          title="An engineering foundation. An intelligent outlook."
        />
        <div className="about-layout">
          <div className="about-story">
            <p className="about-lead">{profile.about}</p>
            <div className="perspective">
              <p className="eyebrow">MY ENGINEERING PERSPECTIVE</p>
              <p>{profile.perspective}</p>
            </div>
            <div className="interest-area">
              <h3>Professional interests</h3>
              <div className="interest-tags">
                {profile.interests.map((x) => (
                  <span key={x}>
                    {x}
                    <ArrowUpRight size={13} />
                  </span>
                ))}
              </div>
              <p className="related-topics">
                Also exploring: {profile.topics.join(' · ')}
              </p>
            </div>
          </div>
          <div className="background-cards">
            <Card className="background-card">
              <div className="card-label">
                <GraduationCap size={21} />
                <h3>Education</h3>
              </div>
              <div className="degree">
                <h4>MSc in Mechanical Engineering</h4>
                <p>
                  Graduated <time dateTime="2021-09-22">22 September 2021</time>
                </p>
              </div>
              <div className="degree">
                <h4>BSc in Mechanical Engineering</h4>
                <p>Undergraduate degree</p>
              </div>
            </Card>
            <Card className="background-card">
              <div className="card-label">
                <Factory size={21} />
                <h3>Professional background</h3>
              </div>
              <p className="background-description">
                A mechanical engineering background that includes Oil &amp; Gas
                and Fixed Equipment.
              </p>
              <div className="mini-tags">
                <span>Oil &amp; Gas</span>
                <span>Fixed Equipment</span>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
