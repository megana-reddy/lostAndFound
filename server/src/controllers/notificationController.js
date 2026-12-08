import asyncHandler from '../utils/asyncHandler.js';
import * as notificationService from '../services/notificationService.js';

/**
 * GET /api/v1/notifications
 * Lists in-app notifications strictly for the authenticated user.
 */
export const getMyNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listNotificationsForUser(req.user.uid, req.query);

  res.status(200).json({
    status: 'success',
    ...result,
  });
});

/**
 * PATCH /api/v1/notifications/:id/read
 * Marks a single notification owned by the user as read.
 */
export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationReadForUser(
    req.params.id,
    req.user.uid
  );

  res.status(200).json({
    status: 'success',
    notification,
  });
});

/**
 * PATCH /api/v1/notifications/read-all
 * Marks all unread notifications owned by the user as read.
 */
export const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllNotificationsReadForUser(req.user.uid);

  res.status(200).json({
    status: 'success',
    ...result,
  });
});
