export async function limitedJSON(message: Request | Response, limit: number) {
  if (Number(message.headers.get("content-length")) > limit) throw new RangeError();
  const reader = message.body?.getReader();
  if (!reader) throw Error();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > limit) {
      void reader.cancel().catch(() => {});
      throw new RangeError();
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}
