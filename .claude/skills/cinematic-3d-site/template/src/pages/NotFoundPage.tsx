import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHero } from '../components/Page';

export function NotFoundPage() {
  return (
    <PageHero
      kicker="Error 404" title="That page is not here" lede="It may have moved, or the link may be wrong."
      actions={<Link className="btn btn--primary" to="/">Back to the home page<ArrowRight size={17} strokeWidth={2.2} aria-hidden /></Link>}
    />
  );
}
