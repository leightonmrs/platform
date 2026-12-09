import Academy from './ui';
import { platformShell } from './platform-shell';
export const dynamic = 'force-dynamic';
export default function Home() {
  return <Academy initial={platformShell} />;
}
