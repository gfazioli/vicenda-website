'use client';

import { type CSSProperties, Fragment, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Tooltip } from '@mantine/core';
import {
  IconBrandDiscordFilled,
  IconCoffee,
  IconExternalLink,
  IconHeartFilled,
  IconMenu2,
} from '@tabler/icons-react';
import { isMenu, type TopNavEntry } from '@/lib/docs/types';
import { DISCORD_BLURPLE, discordLinkProps } from '../Discord/discord';
import { COFFEE_INK, COFFEE_URL, SPONSOR_URL, externalLinkProps } from '../Support/support';
import { Logo } from '../Logo/Logo';
import { SearchTrigger } from '../shell/SearchTrigger/SearchTrigger';
import { SidebarToggle, type SidebarToggleProps } from '../shell/SidebarToggle/SidebarToggle';
import { currentPageMenu, menus, productSections } from './sections';
import classes from './MenuBarHeader.module.css';

/**
 * The site's one bar: a product bar in the shape of a macOS menu bar,
 * cross-ported from lancetta.app.
 *
 * The mark and the name on the left with the menus beside them, the status
 * items on the right. It is attached to the top edge, narrower than the page
 * and rounded at the two bottom corners, so it reads as an object the page
 * hangs from rather than as a strip of chrome.
 *
 * The right side holds the search and three status items. No download is
 * offered anywhere on this site until the next version (owner, 2026-10-29).
 *
 * It is the docs engine's header (`components/MantineNavBar`, which the
 * engine's SiteShell draws in its `AppShell.Header`, as on lancetta.app), so it
 * carries what the engine's own header would: the search, the hamburger that
 * opens the navigation on a phone, and on docs pages the button that brings a
 * collapsed sidebar back.
 */
/**
 * The status items, in the old navbar's order and colours: Discord's own
 * blurple first (the community's home since 2026-10-08), then GitHub Sponsors
 * and the coffee. External, each in a new tab.
 */
const statusItems: {
  label: string;
  href: string;
  Icon: typeof IconCoffee;
  size: number;
  className?: string;
  style?: CSSProperties;
}[] = [
  {
    label: 'Join us on Discord',
    href: discordLinkProps.href,
    Icon: IconBrandDiscordFilled,
    size: 16,
    style: { backgroundColor: DISCORD_BLURPLE },
  },
  {
    label: 'Sponsor',
    href: SPONSOR_URL,
    Icon: IconHeartFilled,
    size: 14,
    className: classes.sponsor,
  },
  {
    label: 'Buy me a coffee',
    href: COFFEE_URL,
    Icon: IconCoffee,
    size: 15,
    className: classes.coffee,
    style: { color: COFFEE_INK },
  },
];

export interface MenuBarHeaderProps {
  /** The header links, from `app/_meta.tsx`: the phone's and the tablet's navigation */
  nav: TopNavEntry[];
  /** The phone's menu button, which opens the engine's navigation sheet */
  burgerOpened: boolean;
  onBurgerClick: () => void;
  /** The desktop sidebar toggle, on docs routes */
  sidebar?: SidebarToggleProps;
}

/**
 * The navigation between the phone and the bar's own menus (62em to 75em):
 * the engine's sheet is a phone's only, and above it the sidebar is the
 * desktop one, so the `app/_meta.tsx` links that Nextra's panel listed there
 * drop from the same hamburger, as a menu.
 */
function TabletNav({ nav }: { nav: TopNavEntry[] }) {
  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <button
          type="button"
          className={classes.burger}
          data-scope="menu"
          aria-label="Open the site menu"
        >
          <IconMenu2 size={18} />
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        {nav.map((entry) =>
          isMenu(entry) ? (
            <Fragment key={entry.key}>
              <Menu.Divider />
              <Menu.Label>{entry.title}</Menu.Label>
              {entry.items.map((item) => (
                <NavItem
                  key={item.key}
                  title={item.title}
                  href={item.href}
                  newWindow={item.newWindow}
                />
              ))}
            </Fragment>
          ) : (
            <NavItem
              key={entry.key}
              title={entry.title}
              href={entry.href}
              newWindow={entry.newWindow}
            />
          )
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

function NavItem({
  title,
  href,
  newWindow,
}: {
  title: React.ReactNode;
  href: string;
  newWindow?: boolean;
}) {
  return (
    <Menu.Item
      component="a"
      href={href}
      target={newWindow ? '_blank' : undefined}
      rel={newWindow ? 'noopener noreferrer' : undefined}
      rightSection={newWindow ? <IconExternalLink size={12} stroke={1.5} /> : undefined}
    >
      {title}
    </Menu.Item>
  );
}

export function MenuBarHeader({ nav, burgerOpened, onBurgerClick, sidebar }: MenuBarHeaderProps) {
  const pathname = usePathname();
  const onHome = pathname === '/';
  const barRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const pageMenu = currentPageMenu(pathname);

  /*
   * Which section the reader is in, measured against the bar's own bottom
   * edge, so the bar's height never enters the arithmetic. Measured ON the
   * scroll event rather than a frame later: a frame deferred to
   * requestAnimationFrame is a frame a headless capture never delivers.
   */
  useEffect(() => {
    if (!onHome) {
      setActive(null);
      return undefined;
    }
    const spy = () => {
      const bar = barRef.current;
      if (!bar) {
        return;
      }
      const edge = bar.getBoundingClientRect().bottom + 8;
      let current: string = productSections[0].id;
      for (const section of productSections) {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= edge) {
          current = section.id;
        }
      }
      setActive(current);
    };
    spy();
    window.addEventListener('scroll', spy, { passive: true });
    window.addEventListener('resize', spy);
    return () => {
      window.removeEventListener('scroll', spy);
      window.removeEventListener('resize', spy);
    };
  }, [onHome]);

  return (
    <div className={classes.dock}>
      {/* A <div>: the engine's AppShell.Header around it is the page's one banner landmark. */}
      <div ref={barRef} className={`vic-menubar ${classes.bar}`}>
        <div className={classes.left}>
          {sidebar && <SidebarToggle {...sidebar} />}
          <Link href="/" className={classes.brand} aria-label="Vicenda, home">
            <Logo size={22} />
          </Link>

          <nav className={classes.menus} aria-label="Sections">
            {menus.map((menu) => {
              const here = menu.section
                ? onHome && active === menu.section
                : pageMenu === menu.href;
              return (
                <Link
                  key={menu.href}
                  href={menu.href}
                  className={classes.menu}
                  aria-current={here ? (menu.section ? 'location' : 'page') : undefined}
                >
                  {menu.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className={classes.status}>
          <div className={classes.search}>
            <SearchTrigger />
          </div>
          {statusItems.map(({ label, href, Icon, size, className, style }) => (
            <Tooltip key={label} label={label} withArrow>
              <a
                href={href}
                {...externalLinkProps}
                className={`${classes.item} ${className ?? ''}`}
                style={style}
                aria-label={label}
              >
                <Icon size={size} />
              </a>
            </Tooltip>
          ))}
          {/*
            The engine's sheet on a phone (it holds the `app/_meta.tsx` links
            and the docs), the links as a menu up to 75em, where the bar's own
            menus take over.
          */}
          <button
            type="button"
            className={classes.burger}
            data-scope="sheet"
            aria-label={burgerOpened ? 'Close navigation' : 'Open navigation'}
            aria-expanded={burgerOpened}
            onClick={onBurgerClick}
          >
            <IconMenu2 size={18} />
          </button>
          <TabletNav nav={nav} />
        </div>
      </div>
    </div>
  );
}
