import React, { useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface Props {
  math: string;
  block?: boolean;
  className?: string;
}

export function Tex({ math, block = false, className }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    katex.render(math, ref.current as HTMLElement, {
      displayMode: block,
      throwOnError: false,
    });
  }, [math, block]);

  if (block) {
    return <div ref={ref as React.RefObject<HTMLDivElement>} className={className} />;
  }
  return <span ref={ref as React.RefObject<HTMLSpanElement>} className={className} />;
}
