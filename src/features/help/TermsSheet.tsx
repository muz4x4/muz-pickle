import { useEffect, useState } from 'react';
import { Dialog } from '../../ui';

/** The terms for all of Muz's apps are on one page. They are shown here, because an installed app has no Back button. */
const TERMS = '/muz-apps/terms.html';

async function readTerms(): Promise<string[]> {
  const response = await fetch(TERMS);
  if (!response.ok) throw new Error('No terms');
  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  const terms = [...page.querySelectorAll('main li')].map((term) => term.textContent.trim());
  if (terms.length === 0) throw new Error('No terms');
  return terms;
}

export function TermsSheet({ onClose }: { onClose(): void }) {
  const [terms, setTerms] = useState<string[] | 'failed' | null>(null);
  useEffect(() => {
    readTerms().then(setTerms, () => setTerms('failed'));
  }, []);
  return (
    <Dialog title="Terms of use" onClose={onClose}>
      {terms === null && <p role="status">Getting the terms…</p>}
      {terms === 'failed' && <p>Use Pickle at your own risk. There is no support, and no responsibility is taken for lost lists or anything else. The full terms need the internet.</p>}
      {Array.isArray(terms) && <ol className="terms">{terms.map((term) => <li key={term}>{term}</li>)}</ol>}
    </Dialog>
  );
}
