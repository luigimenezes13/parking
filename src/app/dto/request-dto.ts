import { type z } from 'zod/v4';

import { InvalidRequestError } from '@app/exceptions/shared/invalid-request-error.ts';

export abstract class RequestDto<T> {
  private readonly _props: T;

  constructor(props: T, schema: z.ZodType) {
    const result = schema.safeParse(props);
    if (!result.success) {
      throw new InvalidRequestError(
        result.error.issues.map((issue) => ({
          code: issue.code,
          message: issue.message,
          path: issue.path,
        })),
      );
    }
    this._props = { ...props, ...(result.data as Partial<T>) };
  }

  get props(): T {
    return this._props;
  }
}
