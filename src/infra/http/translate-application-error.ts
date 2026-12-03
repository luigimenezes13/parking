import { InvalidRequestError } from '@app/exceptions/shared/invalid-request-error.ts';
import { BadRequestException } from './http-exception.ts';

export function translateApplicationError(error: Error): Error {
  if (error instanceof InvalidRequestError) {
    return new BadRequestException(error.issues);
  }
  return error;
}
