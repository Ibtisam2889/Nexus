import React, { useEffect, useState } from 'react';

type Step = {
  selector: string;
  content: string;
};

const steps: Step[] = [
  { selector: '[data-tour="dashboard-wallet-balance"]', content: 'Your wallet balance is shown here on the dashboard.' },
  { selector: '[data-tour="payments-link"]', content: 'Open the Payments center to deposit, transfer, or fund deals.' },
  { selector: '[data-tour="payments-wallet-balance"]', content: 'See your wallet balance inside the Payments center as well.' },
];

export const Walkthrough: React.FC = () => {
  const [running, setRunning] = useState(false);
  const [index, setIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<ClientRect | DOMRect | null>(null);

  useEffect(() => {
    // expose start function globally so Navbar "Guide" button can trigger
    (window as any).startNexusTour = () => {
      setIndex(0);
      setRunning(true);
    };

    return () => {
      try {
        delete (window as any).startNexusTour;
      } catch (e) {}
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const step = steps[index];
    const el = document.querySelector(step.selector) as HTMLElement | null;
    if (el) {
      setTargetRect(el.getBoundingClientRect());
      // try to bring element into view
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      setTargetRect(null);
    }
  }, [running, index]);

  const close = () => {
    setRunning(false);
    setIndex(0);
    setTargetRect(null);
  };

  if (!running) return null;

  const step = steps[index];

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      <div className="absolute inset-0 bg-black/40 pointer-events-auto" onClick={close} />

      {targetRect && (
        <div
          className="pointer-events-auto rounded-md bg-white p-4 shadow-lg max-w-xs"
          style={{
            position: 'absolute',
            left: Math.min(Math.max(8, (targetRect.left + window.scrollX) - 8), window.innerWidth - 280),
            top: Math.min(Math.max(8, (targetRect.top + window.scrollY) + targetRect.height + 8), window.innerHeight - 120 + window.scrollY),
          }}
        >
          <div className="text-sm text-slate-900">{step.content}</div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              onClick={() => {
                if (index > 0) setIndex(index - 1);
              }}
              className="px-3 py-1 text-sm bg-gray-100 rounded-md"
              disabled={index === 0}
            >
              Prev
            </button>
            {index < steps.length - 1 ? (
              <button
                onClick={() => setIndex(index + 1)}
                className="px-3 py-1 text-sm bg-primary-600 text-white rounded-md"
              >
                Next
              </button>
            ) : (
              <button
                onClick={close}
                className="px-3 py-1 text-sm bg-green-600 text-white rounded-md"
              >
                Done
              </button>
            )}
          </div>
        </div>
      )}

      {!targetRect && (
        <div className="pointer-events-auto fixed bottom-8 right-8">
          <div className="rounded-md bg-white p-4 shadow-lg max-w-xs">
            <div className="text-sm text-slate-900">{step.content}</div>
            <div className="mt-3 flex justify-end gap-2">
              <button
                onClick={() => {
                  if (index > 0) setIndex(index - 1);
                }}
                className="px-3 py-1 text-sm bg-gray-100 rounded-md"
                disabled={index === 0}
              >
                Prev
              </button>
              {index < steps.length - 1 ? (
                <button
                  onClick={() => setIndex(index + 1)}
                  className="px-3 py-1 text-sm bg-primary-600 text-white rounded-md"
                >
                  Next
                </button>
              ) : (
                <button
                  onClick={close}
                  className="px-3 py-1 text-sm bg-green-600 text-white rounded-md"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Walkthrough;
