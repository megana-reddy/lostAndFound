import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';

export default function NotFoundPage() {
  return (
    <section className="space-y-6">
      <PageHeader
        eyebrow="404 Error"
        title="Page Not Found"
        subtitle="The requested case or route does not exist."
      />
      <Link
        to="/"
        className="inline-flex rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400"
      >
        Return Home
      </Link>
    </section>
  );
}
