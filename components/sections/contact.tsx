import { MessageSquare, ArrowDownRight, ShieldCheck } from 'lucide-react';
import { SectionHeading } from './section-heading';
import { ContactForm } from '@/components/forms/contact-form';
import { SocialLinks } from '@/components/layout/social-links';
export function Contact() {
  return (
    <section
      id="contact"
      className="section contact-section"
      tabIndex={-1}
      aria-labelledby="contact-title"
    >
      <div className="container contact-layout">
        <div className="contact-copy">
          <SectionHeading
            id="contact-title"
            number="03"
            label="CONTACT"
            title="Good engineering starts with a conversation."
          />
          <p>
            Have an engineering question, an academic idea, or a professional
            opportunity? I’d be glad to hear from you.
          </p>
          <div className="conversation-note">
            <span className="contact-icon">
              <MessageSquare size={23} strokeWidth={1.5} />
            </span>
            <div>
              <h3>Let’s connect the dots.</h3>
              <p>Mechanics, robotics, AI, and everything in between.</p>
            </div>
            <ArrowDownRight size={23} />
          </div>
          <SocialLinks />
          <div className="privacy-note">
            <ShieldCheck size={16} />
            <span>Your details are used only to respond to your message.</span>
          </div>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
