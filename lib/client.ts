export async function api<T = any>(path: string, data: unknown): Promise<T> {
  const file = data instanceof File;
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "X-DriveSeal": "1", "Content-Type": file ? "application/octet-stream" : "application/json" },
    body: file ? data : JSON.stringify(data),
  });
  const value = await res.json().catch(() => ({ error: "Please try again." }));
  if (!res.ok || value.error) throw new Error(value.error || "Please try again.");
  return value;
}
export const message = (e: unknown) => (e instanceof Error ? e.message : "Please try again.");
export async function sendFile(file: File, portfolio = false) {
  if (file.size > 10 * 1024 * 1024) throw new Error("Choose a photo up to 10 MB.");
  return api<{ id: string }>("upload" + (portfolio ? "?portfolio=1" : ""), file);
}
export const accepts = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
