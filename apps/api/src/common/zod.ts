import { BadRequestException } from '@nestjs/common';
import { ZodError, z } from 'zod';

export function parseWithZod<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  input: unknown,
): z.output<TSchema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issues = formatZodErrors(result.error);
    throw new BadRequestException({
      message: issues[0] || 'بيانات غير صالحة',
      errors: issues,
    });
  }
  return result.data as z.output<TSchema>;
}

export function formatZodErrors(error: ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
    return `${path}${issue.message}`;
  });
}
