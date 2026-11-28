const PG_UNIQUE_VIOLATION = '23505';
const PG_FOREIGN_KEY_VIOLATION = '23503';

function pgCode(error: unknown): string | undefined {
  // Drizzle wraps driver errors; the pg error sits in `cause`.
  const candidate = error as { code?: unknown; cause?: { code?: unknown } } | null;
  const code = candidate?.code ?? candidate?.cause?.code;
  return typeof code === 'string' ? code : undefined;
}

export const isUniqueViolation = (error: unknown): boolean => pgCode(error) === PG_UNIQUE_VIOLATION;
export const isForeignKeyViolation = (error: unknown): boolean =>
  pgCode(error) === PG_FOREIGN_KEY_VIOLATION;
