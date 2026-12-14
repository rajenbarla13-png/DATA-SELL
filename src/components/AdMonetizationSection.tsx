import React, { useEffect, useRef } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';

const BANNER_320X50_SRCDOC = `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 320px;
        height: 50px;
        overflow: hidden;
        background: transparent;
      }
    </style>
  </head>
  <body>
    <script>
      atOptions = {
        'key' : '2a9e216364d30497680d2fe7fe09a80f',
        'format' : 'iframe',
        'height' : 50,
        'width' : 320,
        'params' : {}
      };
    </script>
    <script data-cfasync="false" src="https://bicea.org/22/2a9e216364d30497680d2fe7fe09a80f"></script>
  </body>
</html>`;

const NATIVE_SCRIPT_SRC = 'https://bicea.org/21/4789d4e1de307873237fee634a80af06';
const DIRECT_PARTNER_URL = 'https://arwf.org/4/108b21d1a6b5ca882f4675b8abab3ca7';

export const AdMonetizationSection: React.FC = () => {
  const nativeWrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wrapper = nativeWrapperRef.current;
    if (!wrapper) return;

    if (!document.querySelector(`script[src="${NATIVE_SCRIPT_SRC}"]`)) {
      const script = document.createElement('script');
      script.async = true;
      script.setAttribute('fetchpriority', 'high');
      script.setAttribute('data-cfasync', 'false');
      script.src = NATIVE_SCRIPT_SRC;
      wrapper.appendChild(script);
    }
  }, []);

  return (
    <section
      aria-label="Sponsored Partner Offers"
      className="px-4 sm:px-8 pb-6 max-w-6xl w-full mx-auto space-y-4"
    >
      <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-sky-600 uppercase tracking-wide flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Sponsored Partner Hub
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Explore partner offers that help fund free & boosted community rewards.
            </p>
          </div>
          <a
            href={DIRECT_PARTNER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-pink-gradient px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 min-h-[42px] whitespace-nowrap"
          >
            Open Featured Partner Offer
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* 320x50 Responsive Banner Frame */}
        <div className="rounded-2xl bg-sky-50/70 border border-sky-100 p-2.5 flex justify-center overflow-x-auto">
          <iframe
            title="Sponsored 320x50 Banner"
            srcDoc={BANNER_320X50_SRCDOC}
            width={320}
            height={50}
            className="border-0 rounded-lg shrink-0"
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-top-navigation-by-user-activation"
          />
        </div>

        {/* Native Ad Container */}
        <div
          ref={nativeWrapperRef}
          className="rounded-2xl bg-white border border-sky-100 p-3 min-h-[64px] flex items-center justify-center overflow-hidden"
        >
          <div id="container-4789d4e1de307873237fee634a80af06" className="w-full" />
        </div>
      </div>
    </section>
  );
};
