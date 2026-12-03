export interface InvalidRequestIssue {
  code: string;
  message: string;
  path?: PropertyKey[];
}

export class InvalidRequestError extends Error {
  readonly issues: InvalidRequestIssue[];

  constructor(issues: InvalidRequestIssue[]) {
    super(issues[0]?.message ?? 'HttpException');
    this.name = 'InvalidRequestError';
    this.issues = issues;
  }
}
