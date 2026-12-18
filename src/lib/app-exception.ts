import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";

type AppExceptionOptions = {
	code: string;
	message: string;
};

export class AppException extends HTTPException {
	readonly code: string;

	constructor(status: ContentfulStatusCode, options: AppExceptionOptions) {
		super(status, { message: options.message });
		this.code = options.code;
	}
}
