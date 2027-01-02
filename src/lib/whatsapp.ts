/** Opens WhatsApp with the message written. The sender can still change it. */
export function whatsappHref(phone: string | null, text: string) {
  const digits = (phone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(text)}`;
}
