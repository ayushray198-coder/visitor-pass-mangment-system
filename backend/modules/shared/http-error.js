export class HttpError extends Error {
  constructor(statusCode, message, options = {}) {
    super(message, options)
    this.name = "HttpError"
    this.statusCode = statusCode
  }
}

export const sendControllerError = (res, error) => {
  const statusCode = error.statusCode || 500
  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "An unexpected server error occurred." : error.message,
  })
}
