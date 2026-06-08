import React, { useCallback, useEffect, useState } from 'react';
import { Joyride, Step, CallBackProps, STATUS } from 'react-joyride';

const steps: Step[] = [
  {
    target: '[data-tour="dashboard-wallet-balance"]',
    content: 'Your wallet balance is shown here on the dashboard.',
    placement: 'bottom',
  },
  {
    target: '[data-tour="payments-link"]',
    content: 'Open the Payments center to deposit, transfer, or fund deals.',
    placement: 'bottom',
  },
  {
    target: '[data-tour="payments-wallet-balance"]',
    content: 'See your wallet balance inside the Payments center as well.',
    placement: 'bottom',
  },
];

const JoyrideTour: React.FC = () => {
  const [run, setRun] = useState(false);

  useEffect(() => {
    (window as any).startNexusTour = () => setRun(true);
    return () => {
      try {
        delete (window as any).startNexusTour;
      } catch (e) {}
    };
  }, []);

  const handleCallback = useCallback((data: CallBackProps) => {
    const { status } = data;
    if (status === STATUS.FINISHED || status === STATUS.SKIPPED) setRun(false);
  }, []);

  return (
    <Joyride
      steps={steps}
      continuous
      showSkipButton
      run={run}
      callback={handleCallback}
      styles={{
        options: {
          zIndex: 10000,
        },
      }}
    />
  );
};

export default JoyrideTour;
