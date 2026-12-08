import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, ImagePlus, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApiHealth } from '../../hooks/useApiHealth';
import { createItem, ITEM_CATEGORIES, updateItem } from '../../services/itemService';
import StatusNotice from '../common/StatusNotice';

function toDateTimeLocalValue(isoValue) {
  if (!isoValue) {
    return '';
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

/**
 * Reusable semantic form for creating or editing a Lost or Found item report.
 */
export default function ItemReportForm({
  type = 'lost',
  mode = 'create',
  initialItem = null,
  onSuccess,
}) {
  const { getIdToken } = useAuth();
  const { data: healthData } = useApiHealth();
  const cloudinaryConfigured = Boolean(healthData?.integrations?.cloudinary?.configured);

  const isFound = type === 'found';
  const dateLabel = isFound ? 'Date Found' : 'Date Lost';
  const locationLabelText = isFound ? 'Location Found' : 'Location Lost';

  const [title, setTitle] = useState(initialItem?.title || '');
  const [category, setCategory] = useState(initialItem?.category || 'electronics');
  const [description, setDescription] = useState(initialItem?.description || '');
  const [occurredAt, setOccurredAt] = useState(toDateTimeLocalValue(initialItem?.occurredAt));
  const [locationLabel, setLocationLabel] = useState(initialItem?.location?.label || '');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(initialItem?.images?.[0]?.url || '');
  const [removeImage, setRemoveImage] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [createdItem, setCreatedItem] = useState(null);
  const [matchesCreated, setMatchesCreated] = useState(0);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileChange(event) {
    const file = event.target.files?.[0] || null;
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    if (!file) {
      setImageFile(null);
      setPreviewUrl(initialItem?.images?.[0]?.url || '');
      return;
    }

    setImageFile(file);
    setRemoveImage(false);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setCreatedItem(null);

    if (imageFile && !cloudinaryConfigured) {
      setErrorMessage(
        'Image upload is unavailable because Cloudinary is not configured on the server. Clear the selected image to submit without a photo.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const token = await getIdToken();
      if (!token) {
        throw new Error('You must be signed in with Google to submit an item report.');
      }

      const isoOccurredAt = new Date(occurredAt).toISOString();
      let payload;

      if (imageFile) {
        const formData = new FormData();
        formData.append('type', type);
        formData.append('title', title.trim());
        formData.append('category', category);
        formData.append('description', description.trim());
        formData.append('occurredAt', isoOccurredAt);
        formData.append('locationLabel', locationLabel.trim());
        formData.append('image', imageFile);
        payload = formData;
      } else {
        payload = JSON.stringify({
          type,
          title: title.trim(),
          category,
          description: description.trim(),
          occurredAt: isoOccurredAt,
          locationLabel: locationLabel.trim(),
          ...(mode === 'edit' && removeImage ? { removeImage: true } : {}),
        });
      }

      const result =
        mode === 'edit' && initialItem
          ? await updateItem(type, initialItem.id, payload, token)
          : await createItem(payload, token);

      setCreatedItem(result.item);
      setMatchesCreated(result.matchesCreated || 0);

      if (mode === 'create') {
        setTitle('');
        setCategory('electronics');
        setDescription('');
        setOccurredAt('');
        setLocationLabel('');
        setImageFile(null);
        setPreviewUrl('');
      }

      if (onSuccess) {
        onSuccess(result.item);
      }
    } catch (error) {
      setErrorMessage(error.message || 'Failed to save item report.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-label={`${isFound ? 'Found' : 'Lost'} item form`} className="space-y-6">
      {errorMessage && (
        <StatusNotice variant="error" title="Could not save item report">
          {errorMessage}
        </StatusNotice>
      )}

      {createdItem && (
        <StatusNotice
          variant="success"
          title={mode === 'edit' ? 'Item report updated' : 'Item report submitted'}
        >
          Saved "{createdItem.title}" to Cloud Firestore.
          {matchesCreated > 0
            ? ` Detective AI found ${matchesCreated} potential match${
                matchesCreated === 1 ? '' : 'es'
              }! `
            : ' '}
          <Link
            to={`/items/${createdItem.type}/${createdItem.id}`}
            className="font-semibold underline hover:text-white"
          >
            View item details
          </Link>
          {matchesCreated > 0 && (
            <>
              {' · '}
              <Link to="/dashboard" className="font-semibold underline hover:text-white">
                View matches in Dashboard
              </Link>
            </>
          )}
          {' · '}
          <Link to="/explore" className="font-semibold underline hover:text-white">
            Browse all items
          </Link>
        </StatusNotice>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 sm:p-8"
      >
        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-2 text-lg font-semibold text-white">
            1. {isFound ? 'Found' : 'Lost'} Item Details
          </legend>

          <p className="space-y-1.5">
            <label htmlFor={`${type}-title`} className="block text-sm font-medium text-slate-300">
              Item Name
            </label>
            <input
              id={`${type}-title`}
              name="title"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={
                isFound
                  ? 'e.g., Silver MacBook Charger with Blue Tape'
                  : 'e.g., Matte Black Sony Wireless Earbuds Case'
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500"
            />
          </p>

          <p className="space-y-1.5">
            <label
              htmlFor={`${type}-category`}
              className="block text-sm font-medium text-slate-300"
            >
              Category
            </label>
            <select
              id={`${type}-category`}
              name="category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              {ITEM_CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </p>

          <p className="space-y-1.5">
            <label
              htmlFor={`${type}-occurred-at`}
              className="block text-sm font-medium text-slate-300"
            >
              {dateLabel}
            </label>
            <input
              id={`${type}-occurred-at`}
              name="occurredAt"
              type="datetime-local"
              required
              value={occurredAt}
              onChange={(event) => setOccurredAt(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </p>

          <p className="space-y-1.5">
            <label
              htmlFor={`${type}-location`}
              className="block text-sm font-medium text-slate-300"
            >
              {locationLabelText}
            </label>
            <input
              id={`${type}-location`}
              name="locationLabel"
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={locationLabel}
              onChange={(event) => setLocationLabel(event.target.value)}
              placeholder="e.g., Central Library, 2nd Floor Study Area"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500"
            />
          </p>

          <p className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor={`${type}-description`}
              className="block text-sm font-medium text-slate-300"
            >
              Description
            </label>
            <textarea
              id={`${type}-description`}
              name="description"
              rows={4}
              required
              minLength={10}
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe color, brand, size, and notable visible features."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500"
            />
          </p>
        </fieldset>

        <fieldset className="space-y-4 border-t border-slate-800 pt-6">
          <legend className="text-lg font-semibold text-white">2. Optional Image</legend>

          {!cloudinaryConfigured && (
            <StatusNotice title="Image Upload Optional (Cloudinary Not Configured)">
              Cloudinary credentials are not configured on the backend yet. You can submit all
              other item details without uploading an image.
            </StatusNotice>
          )}

          <p className="space-y-1.5">
            <label
              htmlFor={`${type}-image`}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-300"
            >
              <ImagePlus className="h-4 w-4 text-sky-400" aria-hidden="true" />
              Item Photo (JPEG, PNG, or WebP, max 5 MB)
            </label>
            <input
              id={`${type}-image`}
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={!cloudinaryConfigured}
              onChange={handleFileChange}
              className="block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-sky-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sky-300 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </p>

          {previewUrl && !removeImage && (
            <figure className="max-w-xs overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
              <img src={previewUrl} alt="Selected item preview" className="h-40 w-full object-cover" />
              <figcaption className="flex items-center justify-between px-3 py-2 text-xs text-slate-400">
                Image preview
                {mode === 'edit' && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setPreviewUrl('');
                      setRemoveImage(true);
                    }}
                    className="font-medium text-rose-400 hover:text-rose-300"
                  >
                    Remove image
                  </button>
                )}
              </figcaption>
            </figure>
          )}
        </fieldset>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {mode === 'edit' ? (
            <Save className="h-4 w-4" aria-hidden="true" />
          ) : (
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          )}
          {submitting
            ? 'Saving...'
            : mode === 'edit'
              ? 'Save Changes'
              : `Submit ${isFound ? 'Found' : 'Lost'} Item`}
        </button>
      </form>
    </section>
  );
}
