/**
 * Accessible status/alert notice rendered using semantic <aside> or <p role="alert">.
 */
export default function StatusNotice({ variant = 'info', title, children }) {
  const styles =
    variant === 'error'
      ? 'border-rose-500/40 bg-rose-950/40 text-rose-200'
      : variant === 'success'
        ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
        : 'border-sky-500/40 bg-sky-950/40 text-sky-100';

  const role = variant === 'error' ? 'alert' : 'status';

  return (
    <aside role={role} className={`rounded-xl border p-4 text-sm ${styles}`}>
      {title && <strong className="mb-1 block font-semibold">{title}</strong>}
      <p>{children}</p>
    </aside>
  );
}
