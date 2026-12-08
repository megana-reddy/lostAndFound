import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusNotice from '../components/common/StatusNotice';
import ItemReportForm from '../components/items/ItemReportForm';
import { useAuth } from '../context/AuthContext';
import { fetchItemById } from '../services/itemService';

export default function EditItemPage() {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setErrorMessage('');
      try {
        const result = await fetchItemById(type, id);
        if (active) {
          if (user && result.item.reporterUid !== user.uid) {
            setErrorMessage('You can only edit items that you reported.');
          } else {
            setItem(result.item);
          }
        }
      } catch (error) {
        if (active) {
          setErrorMessage(error.message || 'Could not load item for editing.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [type, id, user]);

  return (
    <article className="space-y-6">
      <nav aria-label="Breadcrumb">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-sky-400 hover:text-sky-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Detective Dashboard
        </Link>
      </nav>

      <PageHeader
        eyebrow="Manage Report"
        title="Edit Reported Item"
        subtitle="Update your item details, timing, or location."
      />

      {loading && (
        <StatusNotice title="Loading item...">
          Retrieving item report from Cloud Firestore.
        </StatusNotice>
      )}

      {!loading && errorMessage && (
        <StatusNotice variant="error" title="Cannot edit item">
          {errorMessage}
        </StatusNotice>
      )}

      {!loading && item && (
        <ItemReportForm
          type={item.type}
          mode="edit"
          initialItem={item}
          onSuccess={(updated) => navigate(`/items/${updated.type}/${updated.id}`)}
        />
      )}
    </article>
  );
}
