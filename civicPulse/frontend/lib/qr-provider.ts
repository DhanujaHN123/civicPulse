import QRCode from "qrcode";

/** Generate a QR image for a publicly accessible complaint URL. */
export async function generateComplaintQr(url: string): Promise<string> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Enter a valid complaint URL to create its QR code.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("The complaint URL must use HTTP or HTTPS.");
  }
  return QRCode.toDataURL(parsed.toString(), {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 256,
    color: { dark: "#0f172a", light: "#ffffff" },
  });
}
