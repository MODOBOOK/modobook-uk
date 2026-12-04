type TestResult = { ok: boolean; error?: string; skipped?: string }

/** Claim before contacting the provider: a failed claim must never send. */
export async function dispatchSingleBlastTest(dependencies: {
  claim: () => Promise<boolean>
  send: () => Promise<TestResult>
  finish: (result: TestResult) => Promise<void>
}) {
  if (!(await dependencies.claim())) throw new Error('You can only send 1 test text per blast')
  const result = await dependencies.send()
  await dependencies.finish(result)
  if (!result.ok) throw new Error(result.error ?? result.skipped ?? 'Test text failed to send')
  return result
}