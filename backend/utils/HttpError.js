// An error that carries its own HTTP status. Used in helpers that don't have access to `res`.
export default class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}