import { Link } from 'react-router-dom';
import {
  Camera,
  Sparkles,
  ShieldCheck,
  Handshake,
  MapPin,
  ArrowRight,
  Activity,
} from 'lucide-react';
import FeatureCard from '../components/common/FeatureCard';
import StatusNotice from '../components/common/StatusNotice';
import { useApiHealth } from '../hooks/useApiHealth';
import { useAuth } from '../context/AuthContext';

const WORKFLOW_STEPS = [
  {
    icon: Camera,
    badge: 'Step 1',
    title: 'Multimodal Intake',
    description:
      'Report lost or found items with photos, descriptions, timestamps, and interactive map coordinates.',
  },
  {
    icon: Sparkles,
    badge: 'Step 2',
    title: 'AI Detective Matching',
    description:
      'Autonomous scoring evaluates visual similarity, semantic descriptions, spatial distance, and timing.',
  },
  {
    icon: ShieldCheck,
    badge: 'Step 3',
    title: 'Blind Ownership Verification',
    description:
      'Hidden distinguishing clues stay private and power targeted verification questions before contact is unlocked.',
  },
  {
    icon: Handshake,
    badge: 'Step 4',
    title: 'Guided Recovery Handoff',
    description:
      'Coordinate safe public meetups and confirm physical return with a verified handoff code.',
  },
];

export default function HomePage() {
  const { loading, data, error } = useApiHealth();
  const { firebaseConfigured } = useAuth();

  return (
    <article className="space-y-12">
      <section
        aria-labelledby="hero-heading"
        className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/60 p-8 sm:p-10"
      >
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-sky-400">
          Autonomous Agentic Lost &amp; Found Platform
        </p>
        <h1
          id="hero-heading"
          className="max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-5xl"
        >
          Let the AI Detective reconnect lost belongings with their rightful owners.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
          Submit a photo, description, timestamp, and location. The Lost &amp; Found Detective
          matches candidates autonomously, verifies ownership through blind questions, and guides
          safe handoffs.
        </p>

        <nav aria-label="Primary actions" className="mt-8 flex flex-wrap gap-4">
          <Link
            to="/report-lost"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400"
          >
            Report Lost Item
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/report-found"
            className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-5 py-3 text-sm font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
          >
            Report Found Item
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <MapPin className="h-4 w-4 text-sky-400" aria-hidden="true" />
            Browse Items
          </Link>
        </nav>
      </section>

      <section aria-labelledby="workflow-heading" className="space-y-6">
        <hgroup className="space-y-1">
          <h2 id="workflow-heading" className="text-2xl font-bold text-white">
            How the Detective Workflow Operates
          </h2>
          <p className="text-sm text-slate-400">
            Four autonomous stages designed for privacy, accuracy, and safe recovery.
          </p>
        </hgroup>

        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((step) => (
            <li key={step.title}>
              <FeatureCard
                icon={step.icon}
                badge={step.badge}
                title={step.title}
                description={step.description}
              />
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="system-status-heading"
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
      >
        <header className="flex items-center gap-2.5">
          <Activity className="h-5 w-5 text-sky-400" aria-hidden="true" />
          <h2 id="system-status-heading" className="text-lg font-semibold text-white">
            Core Infrastructure Status
          </h2>
        </header>

        {loading && (
          <StatusNotice title="Checking backend API...">
            Querying the Express health endpoint for Firebase Firestore, Auth, and integration
            readiness.
          </StatusNotice>
        )}

        {error && (
          <StatusNotice variant="error" title="Backend API Unreachable">
            Could not reach the backend health endpoint ({error}). Start the Express server on port
            5000 to verify live connectivity.
          </StatusNotice>
        )}

        {data && (
          <>
            <StatusNotice variant="success" title="Backend API Online">
              Service: {data.service} ({data.environment}) &bull; Firestore Admin state:{' '}
              {data.database?.status} &bull; Client Firebase SDK:{' '}
              {firebaseConfigured ? 'Configured' : 'Awaiting VITE_FIREBASE_* keys'}
            </StatusNotice>

            <details className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-300">
              <summary className="cursor-pointer font-medium text-sky-300">
                Inspect integration configuration readiness
              </summary>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <section className="rounded-lg border border-slate-800 p-3">
                  <dt className="text-xs uppercase tracking-wider text-slate-400">
                    Firebase Admin &amp; Firestore
                  </dt>
                  <dd className="mt-1 font-semibold text-white">
                    {data.database?.configured ? 'Configured' : 'Awaiting Service Account'}
                  </dd>
                </section>
                <section className="rounded-lg border border-slate-800 p-3">
                  <dt className="text-xs uppercase tracking-wider text-slate-400">Google Gemini</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {data.integrations?.gemini?.configured ? 'Configured' : 'Awaiting API Key'}
                  </dd>
                </section>
                <section className="rounded-lg border border-slate-800 p-3">
                  <dt className="text-xs uppercase tracking-wider text-slate-400">Cloudinary</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {data.integrations?.cloudinary?.configured
                      ? 'Configured'
                      : 'Awaiting Credentials'}
                  </dd>
                </section>
                <section className="rounded-lg border border-slate-800 p-3">
                  <dt className="text-xs uppercase tracking-wider text-slate-400">Nodemailer</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {data.integrations?.mailer?.configured ? 'Configured' : 'Awaiting SMTP'}
                  </dd>
                </section>
              </dl>
              <p className="mt-3 text-xs text-slate-500">
                Last checked:{' '}
                <time dateTime={data.timestamp}>
                  {new Date(data.timestamp).toLocaleString()}
                </time>
              </p>
            </details>
          </>
        )}
      </section>
    </article>
  );
}
