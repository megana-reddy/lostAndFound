import asyncHandler from '../utils/asyncHandler.js';
import * as itemService from '../services/itemService.js';

/**
 * GET /api/v1/items
 * Public browse, search, filtering, and pagination across lostItems & foundItems.
 */
export const getItems = asyncHandler(async (req, res) => {
  const result = await itemService.listItems(req.query);

  res.status(200).json({
    status: 'success',
    ...result,
  });
});

/**
 * GET /api/v1/items/my
 * Lists items reported by the currently authenticated user.
 */
export const getMyItems = asyncHandler(async (req, res) => {
  const result = await itemService.listItems(req.query, req.user.uid);

  res.status(200).json({
    status: 'success',
    ...result,
  });
});

/**
 * GET /api/v1/items/:type/:id
 * Public single item lookup.
 */
export const getItem = asyncHandler(async (req, res) => {
  const item = await itemService.getItemById(req.params.type, req.params.id);

  res.status(200).json({
    status: 'success',
    item,
  });
});

/**
 * POST /api/v1/items
 * Creates a lost or found item attributed strictly to `req.user.uid`.
 */
export const createItem = asyncHandler(async (req, res) => {
  const { item, matchesCreated } = await itemService.createItem({
    body: req.body,
    file: req.file,
    reporterUid: req.user.uid,
  });

  res.status(201).json({
    status: 'success',
    item,
    matchesCreated,
  });
});

/**
 * PATCH /api/v1/items/:type/:id
 * Updates an item report owned by the authenticated user.
 */
export const updateItem = asyncHandler(async (req, res) => {
  const item = await itemService.updateItem({
    type: req.params.type,
    id: req.params.id,
    body: req.body,
    file: req.file,
    requesterUid: req.user.uid,
  });

  res.status(200).json({
    status: 'success',
    item,
  });
});

/**
 * DELETE /api/v1/items/:type/:id
 * Deletes an item report owned by the authenticated user.
 */
export const deleteItem = asyncHandler(async (req, res) => {
  const result = await itemService.deleteItem({
    type: req.params.type,
    id: req.params.id,
    requesterUid: req.user.uid,
  });

  res.status(200).json({
    status: 'success',
    ...result,
  });
});
