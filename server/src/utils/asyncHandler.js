/**
 * Wraps async Express route handlers so rejected promises pass to errorHandler.
 */
export default function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
