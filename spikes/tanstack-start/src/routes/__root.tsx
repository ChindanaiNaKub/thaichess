import { HeadContent, Link, Scripts, createRootRouteWithContext } from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import appCss from '../styles/app.css?url';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'ThaiChess — หมากรุกไทยออนไลน์' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <head>
        <HeadContent />
      </head>
      <body>
        <nav>
          <Link to="/" activeOptions={{ exact: true }}>
            หน้าแรก
          </Link>
          <Link to="/database" search={{ page: 1, filter: 'all' }}>
            ฐานข้อมูลเกม
          </Link>
          <Link to="/puzzle/$id" params={{ id: '2' }}>
            โจทย์ 2
          </Link>
          <Link to="/analysis/$gameId" params={{ gameId: 'g1' }}>
            วิเคราะห์ (data-only)
          </Link>
          <Link to="/game/$gameId" params={{ gameId: 'g1' }}>
            เล่นสด (client-only)
          </Link>
        </nav>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
