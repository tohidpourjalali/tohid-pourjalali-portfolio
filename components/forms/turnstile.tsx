'use client';
import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';
type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}
export function Turnstile({
  siteKey,
  onToken,
  resetKey,
}: {
  siteKey: string;
  onToken: (token: string) => void;
  resetKey: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!ready || !container.current || !window.turnstile) return;
    const api = window.turnstile;
    const id = api.render(container.current, {
      sitekey: siteKey,
      action: 'contact',
      size: 'compact',
      theme:
        document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
      callback: (token: string) => {
        setFailed(false);
        onToken(token);
      },
      'expired-callback': () => onToken(''),
      'error-callback': () => {
        onToken('');
        setFailed(true);
        return true;
      },
      'timeout-callback': () => {
        onToken('');
        setFailed(true);
      },
    });
    return () => {
      api.remove(id);
    };
  }, [ready, siteKey, onToken, resetKey]);
  return (
    <div className="turnstile-field">
      <p>Complete the security check before sending.</p>
      <Script
        id="cloudflare-turnstile"
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
        onError={() => {
          setFailed(true);
          onToken('');
        }}
      />
      <div ref={container} aria-label="Bot verification" role="group" />
      {failed && (
        <p role="alert" className="field-error">
          Bot verification is unavailable. Please reload and try again.
        </p>
      )}
    </div>
  );
}
