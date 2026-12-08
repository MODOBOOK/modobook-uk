/** Attempt every selected file, retaining successes even if another upload fails. */
export async function uploadFileBatch<T>(files: readonly T[], upload: (file: T) => Promise<void>) {
  let uploaded = 0;
  const failures: { file: T; error: unknown }[] = [];
  for (const file of files) {
    try {
      await upload(file);
      uploaded++;
    } catch (error) {
      failures.push({ file, error });
    }
  }
  return { uploaded, failures };
}