import { ErrorResponseObject } from '@common/utils/http';

export class RequestValidationException {
  constructor(public errorObject: ErrorResponseObject) {}
}
