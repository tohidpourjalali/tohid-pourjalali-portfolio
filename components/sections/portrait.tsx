import Image from 'next/image';
export function Portrait() {
  return (
    <div className="portrait-composition">
      <div className="portrait-topline mono">
        <span>THE HUMAN BEHIND THE ENGINEERING</span>
        <span>01—TP</span>
      </div>
      <div className="portrait-frame has-photo">
        <div className="portrait-photo">
          <Image
            src="/images/tohid-pourjalali-profile.webp"
            alt="Portrait of Tohid Pourjalali"
            fill
            preload
            sizes="(max-width: 375px) calc(100vw - 40px), (max-width: 767px) 336px, (max-width: 1100px) 40vw, 420px"
            className="profile-photo"
          />
        </div>
      </div>
      <div className="portrait-caption">
        <span className="small-cross" aria-hidden="true">
          +
        </span>
        <span>Grounded in mechanics. Curious about what comes next.</span>
      </div>
    </div>
  );
}
