import React, {useEffect, useId, useMemo, useRef, useState, type ReactNode} from 'react';
import ErrorBoundary from '@docusaurus/ErrorBoundary';
import {ErrorBoundaryErrorMessageFallback, useColorMode} from '@docusaurus/theme-common';
import {MermaidContainerClassName, useMermaidThemeConfig} from '@docusaurus/theme-mermaid/client';
import {loadMermaid} from '@docusaurus/theme-mermaid/lib/client/loadMermaid.js';
import type {MermaidConfig, RenderResult} from 'mermaid';
import type {Props} from '@theme/Mermaid';
import {diagramThemeConfig} from './diagramTheme';
import {diagramKey} from './diagramKey';
import diagramSizes from './diagramSizes.json';
import styles from './styles.module.css';

let renderCount = 0;

// Mermaid deletes any element that already has the id it renders into. Each
// render therefore gets a fresh id, so a re-render (for example after the color
// mode settles) never removes the diagram that is currently shown.
function useDiagramRender(text: string, config: MermaidConfig): RenderResult | null {
  const [result, setResult] = useState<RenderResult | null>(null);

  useEffect(() => {
    let current = true;
    renderCount += 1;
    const id = `mermaid-svg-${renderCount}`;
    loadMermaid()
      .then(async (mermaid) => {
        mermaid.initialize(config);
        try {
          return await mermaid.render(id, text);
        } finally {
          document.querySelector(`#d${id}`)?.remove();
        }
      })
      .then((rendered) => {
        if (current) {
          setResult(rendered);
        }
      })
      .catch((error: unknown) => {
        if (current) {
          // Hand the error to the surrounding error boundary.
          setResult(() => {
            throw error;
          });
        }
      });
    return () => {
      current = false;
    };
  }, [text, config]);

  return result;
}

// Like the stock renderer, but with the docs palette for the current color mode
// instead of one of Mermaid's built-in themes.
function DiagramRenderer({value}: Props): ReactNode {
  const {colorMode} = useColorMode();
  const {options} = useMermaidThemeConfig();
  const config = useMemo(
    () => ({startOnLoad: false, ...options, ...diagramThemeConfig(colorMode)}) as MermaidConfig,
    [options, colorMode],
  );
  const renderResult = useDiagramRender(value, config);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (renderResult && ref.current) {
      renderResult.bindFunctions?.(ref.current);
    }
  }, [renderResult]);

  if (renderResult === null) {
    return null;
  }
  return (
    <div ref={ref} className={MermaidContainerClassName}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{__html: renderResult.svg}} />
  );
}

function Mermaid(props: Props): ReactNode {
  return (
    <ErrorBoundary fallback={(params) => <ErrorBoundaryErrorMessageFallback {...params} />}>
      <DiagramRenderer {...props} />
    </ErrorBoundary>
  );
}

// Expose each rendered SVG's natural width so the CSS can size it without
// upscaling, and report whether the diagram is wider than its viewport.
// Mermaid renders asynchronously, so watch for the SVG to appear.
function useDiagramWidth(
  viewport: React.RefObject<HTMLDivElement | null>,
  active = true,
  onOverflow?: (overflows: boolean) => void,
) {
  useEffect(() => {
    const root = viewport.current;
    if (!active || !root) {
      return undefined;
    }
    const measure = () => onOverflow?.(root.scrollWidth > root.clientWidth + 1);
    const apply = () => {
      root.querySelectorAll('svg').forEach((svg) => {
        const width = svg.viewBox?.baseVal?.width;
        if (width) {
          svg.style.setProperty('--diagram-width', `${width}px`);
        }
      });
      measure();
    };
    apply();
    const mutations = new MutationObserver(apply);
    mutations.observe(root, {childList: true, subtree: true});
    const resizes = new ResizeObserver(measure);
    resizes.observe(root);
    return () => {
      mutations.disconnect();
      resizes.disconnect();
    };
  }, [viewport, active, onOverflow]);
}

// Load Mermaid (a large script) only once a diagram is near the screen.
function useNearViewport(element: React.RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const target = element.current;
    if (near || !target) {
      return undefined;
    }
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
        }
      },
      {rootMargin: '200px 0px'},
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [element, near]);
  return near;
}

// Holds the diagram's recorded size (scripts/measure-diagrams.mjs) until
// Mermaid draws it. It is an empty SVG with the same viewBox, so the viewport's
// SVG sizing rules give it exactly the height the diagram will take. The div
// stands in for Mermaid's container, so the placeholder overflows (and makes
// the viewport scroll) exactly when the drawn diagram will.
function DiagramPlaceholder({size}: {size: [number, number]}): ReactNode {
  const [width, height] = size;
  return (
    <div className={styles.placeholder} aria-hidden="true">
      <svg viewBox={`0 0 ${width} ${height}`}
        style={{maxWidth: `${width}px`, ['--diagram-width' as string]: `${width}px`}} />
    </div>
  );
}

// Every docs diagram declares an accTitle; it names the figure and its dialog.
function diagramTitle(value: string): string {
  return /^\s*accTitle:\s*(.+?)\s*$/m.exec(value)?.[1] ?? 'Diagram';
}

export default function ExpandableMermaid(props: Props): ReactNode {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const figure = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const expandedViewport = useRef<HTMLDivElement>(null);
  const near = useNearViewport(figure);
  const title = diagramTitle(props.value);
  const key = diagramKey(props.value);
  const size = (diagramSizes as Record<string, number[]>)[key] as [number, number] | undefined;
  const [drawn, setDrawn] = useState(false);
  // Measured from the start: the size placeholder can already be wider than
  // the panel, which then needs to be a keyboard stop.
  useDiagramWidth(viewport, true, setOverflows);

  // Drop the placeholder once Mermaid's SVG is in the viewport.
  useEffect(() => {
    const root = viewport.current;
    if (!near || drawn || !root) {
      return undefined;
    }
    const check = () => {
      if (root.querySelector('.docusaurus-mermaid-container svg')) {
        setDrawn(true);
      }
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(root, {childList: true, subtree: true});
    return () => observer.disconnect();
  }, [near, drawn]);
  useDiagramWidth(expandedViewport, expanded);

  useEffect(() => {
    if (expanded) {
      dialog.current?.showModal();
    }
  }, [expanded]);

  return (
    <figure ref={figure} className={styles.figure} data-diagram-key={key}>
      <div ref={viewport} className={`${styles.viewport} ${overflows ? styles.scrolls : ''}`} role="group"
        aria-label={overflows ? `${title}, scrolls sideways` : title}
        {...(overflows && {tabIndex: 0})}>
        {!drawn && size && <DiagramPlaceholder size={size} />}
        {near && <Mermaid {...props} />}
      </div>
      <figcaption className={styles.caption}>
        <span>{title}</span>
        <span className={styles.actions}>
          {/* Always present, so showing it never changes the caption's height. */}
          <span className={styles.scrollHint} aria-hidden="true"
            style={{visibility: overflows ? 'visible' : 'hidden'}}>
            Scroll sideways →
          </span>
          <button type="button" className={styles.action}
            aria-haspopup="dialog" aria-label={`Expand diagram: ${title}`} onClick={() => setExpanded(true)}>
            Expand diagram
          </button>
        </span>
      </figcaption>
      {expanded && (
        <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
          onClose={() => setExpanded(false)}>
          <div className={styles.dialogHeader}>
            <h2 id={titleId}>{title}</h2>
            <button type="button" className={styles.action} autoFocus
              onClick={() => dialog.current?.close()}>Close diagram</button>
          </div>
          <div ref={expandedViewport} className={`${styles.viewport} ${styles.expanded}`} role="group"
            aria-label={title} tabIndex={0}>
            <Mermaid {...props} />
          </div>
        </dialog>
      )}
    </figure>
  );
}
