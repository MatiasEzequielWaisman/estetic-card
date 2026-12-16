/**
 * Módulo de envío de recordatorios, separado del resto de la app.
 *
 * Hoy: "manual-link" → abre WhatsApp con el mensaje escrito (la administradora toca "Enviar").
 * Mañana: para conectar la API oficial (WhatsApp Cloud API) implementá `cloudApiChannel.send`
 * y definí WHATSAPP_CLOUD_API_TOKEN + WHATSAPP_PHONE_NUMBER_ID. No hay que tocar pantallas ni base de datos.
 */
import { waLink } from './link';

export type SendInput = { phone: string; message: string; profileId: string };
export type SendResult =
  | { kind: 'open-link'; url: string } // la persona completa el envío en WhatsApp
  | { kind: 'sent'; providerMessageId?: string }; // lo envió el servidor

export interface ReminderChannel {
  id: 'whatsapp_manual' | 'whatsapp_cloud_api';
  /** 'link': el navegador abre WhatsApp. 'api': el servidor envía solo. */
  mode: 'link' | 'api';
  send(input: SendInput): Promise<SendResult>;
}

const manualLinkChannel: ReminderChannel = {
  id: 'whatsapp_manual',
  mode: 'link',
  async send({ phone, message }) {
    return { kind: 'open-link', url: waLink(phone, message) };
  },
};

const cloudApiChannel: ReminderChannel = {
  id: 'whatsapp_cloud_api',
  mode: 'api',
  async send() {
    // TODO (futuro): POST https://graph.facebook.com/v20.0/{PHONE_NUMBER_ID}/messages con plantilla aprobada.
    throw new Error('La API oficial de WhatsApp todavía no está conectada.');
  },
};

export function getReminderChannel(): ReminderChannel {
  // Mientras la API no esté implementada, siempre se usa el enlace manual.
  void cloudApiChannel;
  return manualLinkChannel;
}
export { waLink };
