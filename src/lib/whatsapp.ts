export const STORE_WHATSAPP = "233505306932";

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("233")) return digits;
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  return digits;
}

export function whatsappLink(phone: string, message: string): string {
  return `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(message)}`;
}

export function orderStatusMessage(input: {
  customerName?: string | null;
  orderRef: string;
  statusLabel: string;
  total: string;
  trackingNumber?: string | null;
}): string {
  const greeting = input.customerName ? `Hi ${input.customerName},` : "Hello,";
  return [
    greeting,
    `your AfricVogue order ${input.orderRef} is now ${input.statusLabel.toLowerCase()}.`,
    `Order total: GH₵ ${input.total}.`,
    input.trackingNumber ? `Tracking number: ${input.trackingNumber}.` : "",
    "Reply here if you have any questions. Thank you for shopping with us!",
  ]
    .filter(Boolean)
    .join(" ");
}
