
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Greatest of All-Time Songs of the Summer',
};

export default function SongsOfTheSummerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
