import env from '../config/env.js';
import { FieldValue, getFirebaseAuth, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { getMailTransporter, isMailerConfigured } from '../config/mailer.js';
import firestoreService, { COLLECTIONS } from './firestoreService.js';
import AppError from '../utils/AppError.js';
import { toIsoString } from '../utils/itemMapper.js';

function serializeNotification(doc) {
  if (!doc) {
    return null;
  }
  return {
    id: doc.id,
    recipientUid: doc.recipientUid,
    type: doc.type,
    title: doc.title,
    message: doc.message,
    relatedItemId: doc.relatedItemId || null,
    relatedMatchId: doc.relatedMatchId || null,
    isRead: Boolean(doc.isRead),
    emailSent: Boolean(doc.emailSent),
    emailSentAt: toIsoString(doc.emailSentAt),
    createdAt: toIsoString(doc.createdAt),
  };
}

async function resolveRecipientEmail(uid) {
  if (!uid) {
    return null;
  }

  try {
    const userDoc = await firestoreService.getDocumentById(COLLECTIONS.USERS, uid);
    if (userDoc?.email) {
      return userDoc.email;
    }
  } catch {
    // Fall through to Firebase Auth lookup
  }

  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  try {
    const userRecord = await getFirebaseAuth().getUser(uid);
    return userRecord?.email || null;
  } catch {
    return null;
  }
}

async function sendEmailSafely({ recipientUid, subject, text, html }) {
  if (!isMailerConfigured()) {
    return { sent: false, reason: 'smtp_not_configured' };
  }

  const recipientEmail = await resolveRecipientEmail(recipientUid);
  if (!recipientEmail) {
    return { sent: false, reason: 'recipient_email_unavailable' };
  }

  try {
    const transporter = getMailTransporter();
    await transporter.sendMail({
      from: env.mailer.from,
      to: recipientEmail,
      subject,
      text,
      html,
    });
    return { sent: true };
  } catch (error) {
    console.warn('[Notification] Email dispatch failed (non-blocking):', error.message);
    return { sent: false, reason: 'smtp_send_failed' };
  }
}

/**
 * Persists an in-app notification in Firestore `notifications` and attempts
 * optional Nodemailer email delivery without ever failing the parent operation.
 */
export async function createAndSendNotification({
  recipientUid,
  type,
  title,
  message,
  relatedItemId = null,
  relatedMatchId = null,
  emailSubject = null,
}) {
  if (!recipientUid) {
    return null;
  }

  const notificationRecord = {
    recipientUid,
    type,
    title,
    message,
    relatedItemId,
    relatedMatchId,
    isRead: false,
    emailSent: false,
    emailSentAt: null,
  };

  const created = await firestoreService.createDocument(
    COLLECTIONS.NOTIFICATIONS,
    notificationRecord
  );

  const subject = emailSubject || `[The Lost & Found Detective] ${title}`;
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #0f172a;">
      <h2 style="color: #0284c7;">${title}</h2>
      <p>${message}</p>
      <p style="font-size: 12px; color: #64748b;">
        Sign in to The Lost &amp; Found Detective to review updates on your Dashboard.
      </p>
    </div>
  `;

  const emailResult = await sendEmailSafely({
    recipientUid,
    subject,
    text: `${title}\n\n${message}`,
    html,
  });

  if (emailResult.sent) {
    try {
      await firestoreService.updateDocument(COLLECTIONS.NOTIFICATIONS, created.id, {
        emailSent: true,
        emailSentAt: FieldValue.serverTimestamp(),
      });
    } catch (error) {
      console.warn('[Notification] Failed to update emailSent metadata:', error.message);
    }
  }

  const persisted = await firestoreService.getDocumentById(COLLECTIONS.NOTIFICATIONS, created.id);
  return serializeNotification(persisted || created);
}

/**
 * Lists notifications strictly belonging to `uid`, sorted newest-first.
 */
export async function listNotificationsForUser(uid, query = {}) {
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit || '25', 10) || 25));
  const unreadOnly = query.unreadOnly === 'true';

  const rawDocs = await firestoreService.queryCollection(COLLECTIONS.NOTIFICATIONS, {
    filters: [{ field: 'recipientUid', operator: '==', value: uid }],
    limit: 150,
  });

  const sorted = rawDocs
    .map(serializeNotification)
    .filter((doc) => doc.recipientUid === uid)
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

  const unreadCount = sorted.filter((n) => !n.isRead).length;
  const filtered = unreadOnly ? sorted.filter((n) => !n.isRead) : sorted;

  return {
    notifications: filtered.slice(0, limit),
    unreadCount,
    totalCount: sorted.length,
  };
}

/**
 * Marks a single notification as read if owned by `uid`.
 */
export async function markNotificationReadForUser(notificationId, uid) {
  const existing = await firestoreService.getDocumentById(
    COLLECTIONS.NOTIFICATIONS,
    notificationId
  );
  if (!existing) {
    throw new AppError('Notification not found.', 404);
  }

  if (existing.recipientUid !== uid) {
    throw new AppError('You do not have permission to update this notification.', 403);
  }

  if (!existing.isRead) {
    await firestoreService.updateDocument(COLLECTIONS.NOTIFICATIONS, notificationId, {
      isRead: true,
    });
  }

  const updated = await firestoreService.getDocumentById(
    COLLECTIONS.NOTIFICATIONS,
    notificationId
  );
  return serializeNotification(updated);
}

/**
 * Marks all unread notifications belonging to `uid` as read.
 */
export async function markAllNotificationsReadForUser(uid) {
  const unreadDocs = await firestoreService.queryCollection(COLLECTIONS.NOTIFICATIONS, {
    filters: [
      { field: 'recipientUid', operator: '==', value: uid },
      { field: 'isRead', operator: '==', value: false },
    ],
    limit: 150,
  });

  await Promise.all(
    unreadDocs.map((doc) =>
      firestoreService.updateDocument(COLLECTIONS.NOTIFICATIONS, doc.id, { isRead: true })
    )
  );

  return { updatedCount: unreadDocs.length };
}
