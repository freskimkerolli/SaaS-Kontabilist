export type BankTransferDetails = {
  bankName: string;
  holder: string;
  iban: string;
  swift?: string;
};

export function getBankTransferDetails(): BankTransferDetails | null {
  const bankName = process.env.BANK_TRANSFER_BANK_NAME;
  const holder = process.env.BANK_TRANSFER_HOLDER;
  const iban = process.env.BANK_TRANSFER_IBAN;
  if (!bankName || !holder || !iban) return null;

  return {
    bankName,
    holder,
    iban,
    swift: process.env.BANK_TRANSFER_SWIFT || undefined,
  };
}
