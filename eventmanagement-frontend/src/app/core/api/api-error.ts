import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorResponse, FieldErrors } from '../models/api.models';

export interface AppError {
  status: number;
  code: string;
  message: string;
  fieldErrors: FieldErrors;
}

export function mapApiError(error: unknown): AppError {
  if (!(error instanceof HttpErrorResponse))
    return {
      status: 0,
      code: 'UNKNOWN',
      message: 'Une erreur inattendue est survenue.',
      fieldErrors: {},
    };
  const body = isApiError(error.error) ? error.error : null;
  if (body)
    return {
      status: body.status,
      code: body.code,
      message: body.message,
      fieldErrors: body.fieldErrors ?? {},
    };
  if (error.status === 0)
    return {
      status: 0,
      code: 'BACKEND_UNREACHABLE',
      message:
        'Le service est momentanément inaccessible. Vérifiez votre connexion puis réessayez.',
      fieldErrors: {},
    };
  const messages: Record<number, string> = {
    400: 'La requête est invalide.',
    401: 'Votre session a expiré.',
    403: 'Vous n’êtes pas autorisé à effectuer cette action.',
    404: 'La ressource demandée est introuvable.',
    409: 'Cette opération entre en conflit avec les données existantes.',
    500: 'Une erreur interne est survenue.',
  };
  return {
    status: error.status,
    code: 'HTTP_ERROR',
    message: messages[error.status] ?? 'Une erreur est survenue.',
    fieldErrors: {},
  };
}

function isApiError(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    'code' in value &&
    'status' in value
  );
}
