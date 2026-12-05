/**
 * Centralized Express error handling middleware covering:
 * - Multer file upload validation errors (400)
 * - Mongoose validation & cast errors (400)
 * - Custom HTTP status errors from RAG, Tool-Calling, and Agent services
 */
export function globalErrorHandler(err, req, res, next) {
  console.error("[AI Feature Error]:", err);

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal Server Error";

  // Handle Multer upload errors (e.g., file exceeds 5 MB limit or invalid field name)
  if (err.name === "MulterError") {
    statusCode = 400;
    if (err.code === "LIMIT_FILE_SIZE") {
      message = "Uploaded file exceeds the 5 MB size limit";
    }
  }

  // Handle Mongoose invalid ObjectId / validation errors
  if (err.name === "ValidationError" || err.name === "CastError") {
    statusCode = 400;
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
    }),
  });
}