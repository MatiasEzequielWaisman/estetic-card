/** Enlace "click to chat" de WhatsApp con el mensaje ya escrito. Puro: se usa en servidor y navegador. */
export function waLink(phone: string | null | undefined, message: string): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  const text = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}
