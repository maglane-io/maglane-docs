import React from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import ThemedImage from '@theme/ThemedImage';
import {useThemeConfig} from '@docusaurus/theme-common';
import CollapseButton from '@theme/DocSidebar/Desktop/CollapseButton';
import Content from '@theme/DocSidebar/Desktop/Content';
import NavbarColorModeToggle from '@theme/Navbar/ColorModeToggle';
import SearchBar from '@theme/SearchBar';
import type {Props} from '@theme/DocSidebar/Desktop';

import styles from './styles.module.css';

/*
 * The desktop docs sidebar laid out like the Maglane dashboard's: the logo at
 * the top with search under it, the page tree in the middle, and the top
 * bar's links (blog, website, GitHub) and theme toggle at the bottom where
 * the dashboard keeps the account menu. Desktop docs pages hide the top bar (see
 * custom.css), so these replace its contents there.
 */
function DocSidebarDesktop({path, sidebar, onCollapse, isHidden}: Props) {
  const {
    navbar: {title, logo, items},
    docs: {
      sidebar: {hideable},
    },
  } = useThemeConfig();
  const logoLight = useBaseUrl(logo?.src ?? '');
  const logoDark = useBaseUrl(logo?.srcDark ?? logo?.src ?? '');
  const footLinks = items.filter(
    (item): item is typeof item & {href: string} =>
      typeof item.href === 'string',
  );

  return (
    <div className={clsx(styles.sidebar, isHidden && styles.sidebarHidden)}>
      <Link to="/" className={styles.brand}>
        {logo && (
          <ThemedImage
            className={styles.brandMark}
            alt=""
            sources={{light: logoLight, dark: logoDark}}
          />
        )}
        <span>
          <span className={styles.brandTitle}>{title}</span>{' '}
          <span className={styles.brandSuffix}>Docs</span>
        </span>
      </Link>
      <div className={styles.search}>
        <SearchBar />
      </div>
      <Content path={path} sidebar={sidebar} />
      <div className={styles.foot}>
        <div className={styles.footLinks}>
          {footLinks.map((item) => (
            <Link
              key={item.href}
              className={styles.footLink}
              href={item.href}
              // Same-site links (target _self) open in this tab and keep the
              // referrer; others open a new tab and say so.
              {...(item.target === '_self' ? {target: '_self', rel: 'noopener'} : {})}>
              {item.label ?? String(item.html ?? '')}
              {item.target !== '_self' && <span className="sr-only"> (opens in a new tab)</span>}
            </Link>
          ))}
        </div>
        <NavbarColorModeToggle className={styles.footToggle} />
      </div>
      {hideable && <CollapseButton onClick={onCollapse} />}
    </div>
  );
}

export default React.memo(DocSidebarDesktop);
