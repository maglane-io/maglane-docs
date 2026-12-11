import React, {useEffect, useRef, type ComponentProps, type ReactNode} from 'react';
import SearchBar from '@theme-original/SearchBar';

// Patches the search plugin's autocomplete markup once it renders:
// - its combobox, results list and clear button have no names;
// - the results list id contains a space (it is built from two class names),
//   so the combobox's aria-owns cannot point at it, and aria-controls is
//   missing;
// - the "See all results" link sits in the list without an option role;
// - on phones the clear button only shows while the box has focus, so pressing
//   it blurred the box and hid the button before its click could clear.
function labelSearch(root: HTMLElement) {
  root.querySelectorAll('[role="combobox"]:not([aria-label])').forEach((element) => {
    element.setAttribute('aria-label', 'Search the documentation');
  });
  root.querySelectorAll('[role="listbox"]:not([aria-label])').forEach((element) => {
    element.setAttribute('aria-label', 'Search results');
  });
  root.querySelectorAll('[role="listbox"][id*=" "]').forEach((list) => {
    const id = list.id.replace(/\s+/g, '-');
    list.id = id;
    root.querySelectorAll('input[role="combobox"]').forEach((input) => {
      input.setAttribute('aria-owns', id);
      input.setAttribute('aria-controls', id);
    });
  });
  root.querySelectorAll('[role="listbox"] [class*="hitFooter"] a:not([role])').forEach((element) => {
    element.setAttribute('role', 'option');
  });
  root.querySelectorAll('button[class*="searchClearButton"]:not([aria-label])').forEach((element) => {
    element.setAttribute('aria-label', 'Clear search');
    element.addEventListener('mousedown', (event) => event.preventDefault());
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
