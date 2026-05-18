/**
 * Wraps any handler with body/query/params validation.
 *
 * Usage:
 *   router.post("/trips", validate({ body: createTripSchema }), handler)
 *   router.get("/weather", validate({ query: weatherQuerySchema }), handler)
 *
 * On failure, returns 400 with `{ error, details }` and never calls the handler.
 * On success, replaces req.body/query/params with the *parsed* value, so handlers
 * receive coerced + sanitized data (no untrusted fields slip through).
 */
export const validate = ({ body, query, params } = {}) => {
  return (req, res, next) => {
    try {
      if (body) {
        const parsed = body.parse(req.body);
        req.body = parsed;
      }
      if (query) {
        const parsed = query.parse(req.query);
        req.query = parsed;
      }
      if (params) {
        const parsed = params.parse(req.params);
        req.params = parsed;
      }
      next();
    } catch (e) {
      if (e?.issues) {
        return res.status(400).json({
          error: "Validation failed",
          details: e.flatten().fieldErrors,
        });
      }
      next(e);
    }
  };
};
