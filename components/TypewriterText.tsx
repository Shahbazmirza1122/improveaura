import React, { useState, useEffect } from 'react';

interface TypewriterTextProps {
  text: string;
  infinite?: boolean;
  className?: string;
  speed?: number;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({ text, infinite = false, className = '', speed = 40 }) => {
  const [displayText, setDisplayText] = useState('');
  
  useEffect(() => {
    let currentLength = 0;
    let timeoutId: any;

    const tick = () => {
      if (currentLength < text.length) {
        currentLength++;
        setDisplayText(text.slice(0, currentLength));
        timeoutId = setTimeout(tick, speed);
      } else if (infinite) {
        timeoutId = setTimeout(() => {
          currentLength = 0;
          setDisplayText('');
          timeoutId = setTimeout(tick, speed);
        }, 4000); // pause at the end before restarting
      }
    };

    setDisplayText('');
    timeoutId = setTimeout(tick, speed);

    return () => clearTimeout(timeoutId);
  }, [text, infinite, speed]);

  return (
    <span className={`${className} inline-block whitespace-pre-wrap`}>
      {displayText}
      <span className="inline-block w-1 md:w-1.5 h-[1.1em] bg-accent-500 ml-1 animate-pulse align-middle -mt-1"></span>
    </span>
  );
};
