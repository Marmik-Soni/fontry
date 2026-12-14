import { LINKS } from '@/site';

const external = { target: '_blank', rel: 'noopener noreferrer' } as const;

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p className="site-footer-links">
        <a href={LINKS.linkedin} {...external}>
          LinkedIn
        </a>
        <span aria-hidden="true"> · </span>
        <a href={LINKS.bluesky} {...external}>
          Bluesky
        </a>
        <span aria-hidden="true"> · </span>
        <a href={LINKS.github} {...external}>
          GitHub
        </a>
      </p>
      <p>
        <a href={LINKS.portfolio} {...external}>
          Marmik Soni
        </a>
      </p>
    </footer>
  );
}
