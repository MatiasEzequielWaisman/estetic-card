/**
 * Preparado para Apple Wallet y Google Wallet (FUERA de esta versión).
 *
 * Una wallet necesita: un identificador estable (card.id), el código que se escanea
 * (profiles.qr_token) y el estado de la tarjeta (visits_count / visits_required).
 * Cuando se sume, implementá `WalletProvider` y llamala desde una ruta /api/wallet/[provider].
 */
export interface WalletPassData {
  cardId: string;
  studioName: string;
  holderName: string;
  qrToken: string;
  visitsCount: number;
  visitsRequired: number;
  rewardName: string;
  colors: { primary: string; accent: string };
}

export interface WalletProvider {
  id: 'apple' | 'google';
  /** Devuelve la URL (Google) o el archivo .pkpass (Apple) para que la clienta lo agregue. */
  buildPass(data: WalletPassData): Promise<{ url?: string; file?: Uint8Array; mime?: string }>;
  /** Actualiza el pase ya emitido cuando suma una visita. */
  updatePass(data: WalletPassData): Promise<void>;
}

export const walletProviders: WalletProvider[] = [];
