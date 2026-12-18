import qr from "qrcode";
export function publicOrigin(site: string) {
  try {
    const u = new URL(site);
    if (
      u.origin !== site ||
      u.protocol !== "https:" ||
      !u.hostname.includes(".") ||
      /(^|\.)(localhost|local|invalid|example|test)$|(^|\.)example\.(com|net|org)$|^[0-9.]+$/i.test(
        u.hostname,
      )
    )
      return null;
    return u.origin;
  } catch {
    return null;
  }
}
export async function signSvg(origin: string, code: string) {
  const url = publicOrigin(origin);
  if (!url || !/^[\w-]{4,24}$/.test(code)) throw Error("Invalid QR target");
  return qr.toString(url + "/s/" + code, {
    type: "svg",
    margin: 4,
    errorCorrectionLevel: "Q",
    color: { dark: "#151719", light: "#ffcb21" },
  });
}
