// An error that is safe to show the user. `status` becomes the HTTP status code.
export class AppError extends Error {
  constructor(status, message, issues = []) {
    super(message);
    this.status = status;
    this.issues = issues;
  }
}
