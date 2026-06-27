import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CalendarClock, Sparkles, Pencil, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell.jsx';
import { Badge, Button, Card, Input, Modal } from '@/components/ui';
import { ImageUploader } from '@/components/upload/ImageUploader.jsx';
import { PostPreview } from '@/components/review/PostPreview.jsx';
import { SchedulePostModal } from '@/components/schedule/SchedulePostModal.jsx';
import {
  getListing,
  uploadListingImages,
  generateContent,
  processImages,
  updateListing,
  deleteListing,
} from '@/lib/listings.js';
import { updatePost } from '@/lib/posts.js';
import {
  listingSummary,
  parsePriceToCents,
  parseIntOrNull,
  parseNumberOrNull,
} from '@/lib/format.js';

// cents -> the plain dollar string shown in the editable Price field.
const centsToInput = (cents) => (cents == null ? '' : String(Math.round(Number(cents) / 100)));

export default function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [listing, setListing] = useState(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [scheduleTargets, setScheduleTargets] = useState(null); // null = closed

  // Edit-details modal state.
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);
  // Delete-confirm modal state.
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getListing(id);
      setListing(data);
    } catch (err) {
      setError(err?.message || 'Failed to load listing');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function onFiles(files) {
    if (!files?.length) return;
    setUploading(true);
    setError('');
    try {
      await uploadListingImages(id, files);
      // Kick off enhancement (uploaded -> ready). Best-effort: don't fail the
      // upload if the pipeline isn't reachable.
      try {
        await processImages(id);
      } catch {
        /* leave images 'uploaded'; they still publish from originals */
      }
      await load();
    } catch (err) {
      setError(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function onRegenerate() {
    setGenerating(true);
    setError('');
    try {
      await generateContent(id);
      await load();
    } catch (err) {
      setError(err?.message || 'Content generation failed');
    } finally {
      setGenerating(false);
    }
  }

  async function onSavePost(postId, patch) {
    await updatePost(postId, patch);
    await load();
  }

  function openEdit() {
    setEditError('');
    setEditForm({
      address: listing.address || '',
      price: centsToInput(listing.price),
      beds: listing.beds ?? '',
      baths: listing.baths ?? '',
      sqft: listing.sqft ?? '',
    });
    setEditOpen(true);
  }

  const setEdit = (k) => (e) => setEditForm((f) => ({ ...f, [k]: e.target.value }));

  async function saveEdit(e) {
    e.preventDefault();
    if (!editForm.address.trim()) {
      setEditError('Address is required.');
      return;
    }
    setSaving(true);
    setEditError('');
    try {
      await updateListing(id, {
        address: editForm.address.trim(),
        price: parsePriceToCents(editForm.price),
        beds: parseIntOrNull(editForm.beds),
        baths: parseNumberOrNull(editForm.baths),
        sqft: parseIntOrNull(editForm.sqft),
      });
      setEditOpen(false);
      await load();
    } catch (err) {
      setEditError(err?.message || 'Could not save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    setDeleting(true);
    try {
      await deleteListing(id);
      navigate('/listings', { replace: true });
    } catch (err) {
      setError(err?.message || 'Could not delete the listing.');
      setConfirmDelete(false);
      setDeleting(false);
    }
  }

  const images = listing?.images ?? [];
  const posts = listing?.posts ?? [];
  const readyCount = images.filter((i) => i.status === 'ready').length;
  // Posts that aren't published yet are eligible for scheduling.
  const schedulable = posts.filter((p) => p.status !== 'published');

  return (
    <AppShell
      title={listing?.address || (error ? 'Listing' : 'Loading…')}
      subtitle={listing ? listingSummary(listing) : undefined}
      right={
        <>
          <Button
            variant="secondary"
            size="sm"
            iconLeft={<Pencil size={15} />}
            onClick={openEdit}
            disabled={!listing}
          >
            Edit
          </Button>
          <Button
            variant="secondary"
            size="sm"
            iconLeft={<Trash2 size={15} />}
            onClick={() => setConfirmDelete(true)}
            disabled={!listing}
          >
            Delete
          </Button>
          <Button
            variant="secondary"
            size="sm"
            iconLeft={<Sparkles size={15} />}
            onClick={onRegenerate}
            disabled={generating || !listing}
          >
            {generating ? 'Generating…' : 'Regenerate'}
          </Button>
          <Button
            size="sm"
            iconLeft={<CalendarClock size={15} />}
            disabled={!schedulable.length}
            onClick={() => setScheduleTargets(schedulable)}
          >
            Schedule all
          </Button>
        </>
      }
    >
      <div className="canvas">
        {error && (
          <Card style={{ marginBottom: 16 }}>
            <p role="alert" style={{ color: 'var(--coral-700)', margin: 0 }}>
              {error}
            </p>
          </Card>
        )}

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="col" style={{ gap: 16 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>Upload photos</h2>
              <ImageUploader onFiles={onFiles} />
              {uploading && (
                <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>
                  Uploading…
                </p>
              )}
            </div>
            <Card>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Processing</h2>
                <Badge tone="posting" dot>
                  {readyCount} of {images.length} ready
                </Badge>
              </div>
              <p className="muted" style={{ fontSize: 13.5, margin: '6px 0 0' }}>
                Photos are auto-enhanced, cropped to each aspect ratio, and branded. Captions
                generate once enhancement finishes.
              </p>
            </Card>
          </div>

          <div className="col" style={{ gap: 12 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Generated posts</h2>
              <span className="muted" style={{ fontSize: 13 }}>
                {posts.length} {posts.length === 1 ? 'post' : 'posts'}
              </span>
            </div>

            {listing && posts.length === 0 && (
              <Card>
                <p className="muted" style={{ fontSize: 13.5, margin: 0 }}>
                  No posts yet. Upload photos, then hit <strong>Regenerate</strong> to create
                  captions and creatives.
                </p>
              </Card>
            )}

            {posts.map((p) => (
              <PostPreview
                key={p.id}
                post={p}
                onSave={onSavePost}
                onSchedule={(post) => setScheduleTargets([post])}
              />
            ))}
          </div>
        </div>
      </div>

      <SchedulePostModal
        open={scheduleTargets !== null}
        targets={scheduleTargets || []}
        onClose={() => setScheduleTargets(null)}
        onDone={load}
      />

      <Modal
        open={editOpen}
        onClose={() => !saving && setEditOpen(false)}
        title="Edit listing"
        width={560}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="edit-listing-form" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </>
        }
      >
        {editForm && (
          <form id="edit-listing-form" className="col" style={{ gap: 16 }} onSubmit={saveEdit}>
            <Input label="Address" value={editForm.address} onChange={setEdit('address')} required />
            <div className="grid-2">
              <Input label="Price" inputMode="decimal" placeholder="$729,000" value={editForm.price} onChange={setEdit('price')} />
              <Input label="Square feet" inputMode="numeric" value={editForm.sqft} onChange={setEdit('sqft')} />
            </div>
            <div className="grid-2">
              <Input label="Beds" type="number" value={editForm.beds} onChange={setEdit('beds')} />
              <Input label="Baths" type="number" value={editForm.baths} onChange={setEdit('baths')} />
            </div>
            {editError && (
              <div role="alert" style={{ fontSize: 13.5, color: 'var(--coral-700)', fontWeight: 500 }}>
                {editError}
              </div>
            )}
          </form>
        )}
      </Modal>

      <Modal
        open={confirmDelete}
        onClose={() => !deleting && setConfirmDelete(false)}
        title="Delete listing?"
        width={420}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={onDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete listing'}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-body)' }}>
          This permanently removes <strong>{listing?.address}</strong> and all its photos and
          generated posts. This can’t be undone.
        </p>
      </Modal>
    </AppShell>
  );
}
