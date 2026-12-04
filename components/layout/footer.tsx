import { ArrowUp } from 'lucide-react';
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <a className="wordmark" href="#home">
            Tohid Pourjalali<span>.</span>
          </a>
          <p>Mechanics meets intelligence.</p>
        </div>
        <p className="copyright">
          © {new Date().getFullYear()} Tohid Pourjalali
        </p>
        <a className="back-top" href="#home">
          Back to top
          <ArrowUp size={16} />
        </a>
      </div>
    </footer>
  );
}
