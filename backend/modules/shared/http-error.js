export class HttpError extends Error {
  constructor(statusCode, message, codeOrOptions = {}) {
    super(message, typeof codeOrOptions === "object" ? codeOrOptions : undefined)
    this.name = "HttpError"
    this.statusCode = statusCode
    if (typeof codeOrOptions === "string") this.code = codeOrOptions
  }
}

export const sendControllerError = (res, error) => {
  const statusCode = error.statusCode || 500
  return res.status(statusCode).json({
    success: false,
    ...(error.code ? { code: error.code } : {}),
    message: statusCode >= 500 ? "An unexpected server error occurred." : error.message,
  })
}
