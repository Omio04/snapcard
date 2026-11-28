import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import 'pretendard/dist/web/variable/pretendardvariable.css';
import './studio.css';

export const metadata: Metadata = {
  title: '스냅카드 | 스크린샷 스튜디오',
  description: '스크린샷을 원하는 플랫폼 규격의 PNG로 만드는 스튜디오',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body>{children}</body></html>;
}
