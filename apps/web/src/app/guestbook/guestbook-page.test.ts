import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, test } from 'vitest';

describe('guestbook page', () => {
  test('renders the Giscus-powered public guestbook with site like action', () => {
    const source = readFileSync(join(process.cwd(), 'src/app/guestbook/page.tsx'), 'utf8');

    expect(source).toContain("import { SiteShell } from '@/components/SiteShell';");
    expect(source).toContain('className="page-main narrow guestbook-page guestbook-page--giscus"');
    expect(source).toContain('GiscusDiscussion');
    expect(source).toContain('term="guestbook"');
    expect(source).toContain('SiteLikePill');
    expect(source).not.toContain('notFound();');
    expect(source).not.toContain('loadApprovedGuestbookEntries');
  });
});
