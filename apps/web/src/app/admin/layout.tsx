import type { ReactNode } from 'react';

import '../styles/admin.css';

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
