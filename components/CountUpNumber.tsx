import React, { useEffect, useState, useRef } from "react";

interface CountUpNumberProps {
  end: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  isKFormat?: boolean; // If true, counts 0 -> 1500 and formats as 1.5k+ at end
}

export const CountUpNumber: React.FC<CountUpNumberProps> = ({
  end,
  duration = 2200,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
  isKFormat = false,
}) => {
  const [displayValue, setDisplayValue] = useState<string>("0" + suffix);
  const ref = useRef<HTMLSpanElement>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const startAnimation = () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      const startTime = performance.now();

      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Smooth easeOutCubic (gives clear, visible counting at start and gentle deceleration at end)
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const currentNum = easeOut * end;

        if (isKFormat) {
          if (progress >= 1) {
            setDisplayValue(`${prefix}${end >= 1000 ? (end / 1000).toFixed(decimals || 1) : end}${suffix}`);
          } else {
            if (currentNum < 1000) {
              setDisplayValue(`${prefix}${Math.round(currentNum)}${suffix}`);
            } else {
              setDisplayValue(`${prefix}${(currentNum / 1000).toFixed(1)}${suffix}`);
            }
          }
        } else {
          const formatted =
            decimals > 0
              ? currentNum.toFixed(decimals)
              : Math.round(currentNum).toLocaleString();
          setDisplayValue(`${prefix}${formatted}${suffix}`);
        }

        if (progress < 1) {
          animationFrameRef.current = requestAnimationFrame(animate);
        } else {
          // Guarantee exact end value
          const finalFormatted =
            decimals > 0
              ? end.toFixed(decimals)
              : Math.round(end).toLocaleString();
          if (isKFormat) {
            setDisplayValue(`${prefix}${end >= 1000 ? (end / 1000).toFixed(decimals || 1) : end}${suffix}`);
          } else {
            setDisplayValue(`${prefix}${finalFormatted}${suffix}`);
          }
        }
      };

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            startAnimation();
          } else {
            // Reset to 0 when scrolled away, so it animates each time user scrolls to it
            setDisplayValue("0" + suffix);
            if (animationFrameRef.current) {
              cancelAnimationFrame(animationFrameRef.current);
            }
          }
        });
      },
      {
        threshold: 0.15,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [end, duration, decimals, prefix, suffix, isKFormat]);

  return (
    <span ref={ref} className={className}>
      {displayValue}
    </span>
  );
};

export default CountUpNumber;
