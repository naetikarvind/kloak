import React from 'react';

interface BorderBeamProps {
  colorFrom?: string;
  colorTo?: string;
  durationSec?: number;
  size?: number;
  borderWidth?: number;
}

export const BorderBeam: React.FC<BorderBeamProps> = ({
  colorFrom = '#7c5cff',
  colorTo = '#22d3ee',
  durationSec = 7,
  borderWidth = 1.5,
}) => {
  return (
    <span
      aria-hidden="true"
      className="kloak-border-beam"
      style={
        {
          '--beam-from': colorFrom,
          '--beam-to': colorTo,
          '--beam-duration': `${durationSec}s`,
          padding: `${borderWidth}px`,
        } as React.CSSProperties
      }
    />
  );
};
