const MAX_ATTEMPTS = 3;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function sendEmail(deliver: () => Promise<void>) {
  for (let retry = 0; ; retry++) {
    try {
      return await deliver();
    } catch (error) {
      if (retry === MAX_ATTEMPTS) throw error;
      await wait(1000 * 2 ** retry);
    }
  }
}
