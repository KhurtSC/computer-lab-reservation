export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.status = 400;
  }
}


export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}