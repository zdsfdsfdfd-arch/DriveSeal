export const consentName = "ds_consent";
export const surfaceName = "ds_surface";
export const consentDays = 180;
export const surfaceDays = 30;

export function readConsent(value?: string) {
  return value === "v1-essential" || value === "v1-preferences" ? value : null;
}
export type Choice = NonNullable<ReturnType<typeof readConsent>>;

function read(name: string) {
  try {
    return document.cookie
      .split(/;\s*/)
      .find((part) => part.startsWith(name + "="))
      ?.slice(name.length + 1);
  } catch {
    return undefined;
  }
}

function write(name: string, value: string, days: number) {
  try {
    document.cookie = `${name}=${value}; Path=/; Max-Age=${days * 86400}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    return read(name) === (days ? value : undefined);
  } catch {
    return false;
  }
}

export function currentChoice() {
  return readConsent(read(consentName));
}

export function clearUnapprovedSurface() {
  if (currentChoice() !== "v1-preferences" && read(surfaceName) !== undefined) {
    write(surfaceName, "", 0);
  }
}

export function saveChoice(value: Choice) {
  const saved = write(consentName, value, consentDays);
  if (value === "v1-essential") write(surfaceName, "", 0);
  if (saved) window.dispatchEvent(new Event("ds:consent"));
  return saved;
}

export function rememberSurface(value: "asphalt" | "concrete") {
  if (currentChoice() === "v1-preferences") write(surfaceName, value, surfaceDays);
  else clearUnapprovedSurface();
}
