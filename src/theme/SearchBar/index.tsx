import React, {useEffect, useRef, type ComponentProps, type ReactNode} from 'react';
import SearchBar from '@theme-original/SearchBar';

// The search plugin's autocomplete wrapper has role="combobox" without a name,
// and its clear button is an unlabelled "✕". Name both once they render.
function labelSearch(root: HTMLElement) {
  root.querySelectorAll('[role="combobox"]:not([aria-label])').forEach((element) => {
    element.setAttribute('aria-label', 'Search the documentation');
  });
  root.querySelectorAll('button[class*="searchClearButton"]:not([aria-label])').forEach((element) => {
    element.setAttribute('aria-label', 'Clear search');
  });
}

export default function SearchBarWrapper(props: ComponentProps<typeof SearchBar>): ReactNode {
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) {
      return undefined;
    }
    labelSearch(element);
    const observer = new MutationObserver(() => labelSearch(element));
    observer.observe(element, {childList: true, subtree: true});
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={root} style={{display: 'contents'}}>
      <SearchBar {...props} />
    </span>
  );
}
