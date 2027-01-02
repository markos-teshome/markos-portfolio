/** Nobody answered, or only the sleeping host did. Worth asking again, unlike an answer of Django itself. */
export class NotAwakeError extends Error {}

interface Options {
  /** How long to keep asking, in milliseconds. 0 asks once. */
  patience: number;
  pause?: number;
}

/**
 * A free server sleeps after 15 quiet minutes and needs about a minute to start. Until then a
 * request fails or brings back a waiting page. This asks again until the time is up.
 */
export async function patiently<T>(ask: () => Promise<T>, { patience, pause = 2500 }: Options): Promise<T> {
  const end = Date.now() + patience;
  for (;;) {
    try {
      return await ask();
    } catch (error) {
      if (!(error instanceof NotAwakeError) || Date.now() + pause > end) throw error;
      await new Promise((resolve) => setTimeout(resolve, pause));
    }
  }
}

/** Answers that come from the host in front of Django while it starts. */
export const isHostStatus = (status: number) => [502, 503, 504].includes(status);
