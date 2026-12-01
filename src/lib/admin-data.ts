import "server-only";

export type AdminLoadResult<T> = {
  records: T[];
  error: string | null;
};

export function getCurrentTimestamp() {
  return Date.now();
}

export async function loadAdminRecords<T>(
  load: () => Promise<T[]>,
  label: string,
): Promise<AdminLoadResult<T>> {
  try {
    return { records: await load(), error: null };
  } catch (error) {
    return {
      records: [],
      error:
        error instanceof Error
          ? error.message
          : `Não foi possível carregar ${label}.`,
    };
  }
}
