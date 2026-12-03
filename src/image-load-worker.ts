export type Data = ["load" | "cancel", string];

const controllers = new Map<string, AbortController>();

addEventListener("message", async event => {
  const [action, url] = event.data as Data;
  if (action === "cancel") {
    controllers.get(url)?.abort();
    controllers.delete(url);
    return;
  }

  const abortController = new AbortController();
  const { signal } = abortController;
  controllers.set(url, abortController);
  try {
    const response = await fetch(url, { mode: "cors", signal });
    if (!response.ok) {
      postMessage({ url, image: undefined });
      return;
    }
    const blob = await response.blob();
    const image = await createImageBitmap(blob, { premultiplyAlpha: "none" });
    postMessage({ url, image }, { transfer: [image] });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    if (
      error.message === "The user aborted a request." ||
      error.message.startsWith("signal is aborted without reason")
    )
      // Ignore
      return;
    else if (error.message === "Failed to fetch") {
      // Network error (eg. CORS issue)
      postMessage({ url, image: undefined });
      return;
    }
    throw error;
  } finally {
    if (controllers.get(url) === abortController) controllers.delete(url);
  }
});
