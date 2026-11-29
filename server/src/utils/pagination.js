/**
 * Parses pagination parameters from query and returns skip, limit, and a
 * function to build pagination metadata.
 */
const paginate = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  return {
    page,
    limit,
    skip,
    getMeta: (totalItems) => {
      const totalPages = Math.ceil(totalItems / limit);
      return {
        currentPage: page,
        totalPages,
        totalItems,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      };
    },
  };
};

module.exports = paginate;
