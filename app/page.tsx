import Portfolio from '@/components/Portfolio';
import { getGitHub } from '@/lib/github';

// Rebuild the page at most once an hour, so the GitHub numbers stay fresh.
export const revalidate = 3600;

export default async function Page() {
  return <Portfolio github={await getGitHub()} />;
}
