// Generic zod-schema validation middleware. On success it replaces req[source] with the
// parsed/coerced data (so query params like page/limit arrive as numbers, not strings) so
// downstream controllers never re-validate or re-parse.
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    req[source] = result.data;
    next();
  };
}

module.exports = { validate };
