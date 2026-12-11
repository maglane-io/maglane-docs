import React, {useEffect, useRef, useState, type ComponentProps} from 'react';
import MDXComponents from '@theme-original/MDXComponents';

// Markdown tables sit in a scrolling panel, so a wide table scrolls inside the
// content column instead of widening the page on phones or running under the
// table of contents on narrow laptops. Only a panel that actually scrolls
// becomes a keyboard stop, so it can be scrolled without a mouse.
function Table(props: ComponentProps<'table'>) {
  const panel = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const element = panel.current;
    if (!element || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const measure = () => setScrolls(element.scrollWidth > element.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={panel} className="docs-table"
      {...(scrolls && {role: 'group', 'aria-label': 'Table, scrolls sideways', tabIndex: 0})}>
      <table {...props} />
    </div>
  );
}

export default {
  ...MDXComponents,
  table: Table,
};
