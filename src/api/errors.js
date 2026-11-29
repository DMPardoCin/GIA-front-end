// Tipo de error que usan todas las llamadas a la API.
// Guarda el código HTTP, el mensaje para el usuario y los errores de cada campo.

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}
