import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './studio.css';

export const metadata: Metadata = {
  title: '스냅카드 | 스크린샷 스튜디오',
  description: '스크린샷을 원하는 플랫폼 규격의 PNG로 만드는 스튜디오',
  metadataBase: new URL('https://snapcard-pi.vercel.app'),
  openGraph: {
    title: '스냅카드 | 스크린샷 홍보 카드 만들기',
    description: '스크린샷에 한글 카피를 더해 PNG나 카드뉴스 ZIP으로 저장하세요.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: '스냅카드 홍보 카드 예시' }],
  },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
  icons: { icon: '/icon.png' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body>{children}</body></html>;
}
