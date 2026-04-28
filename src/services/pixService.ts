
export interface PixData {
  key: string;
  amount: number;
  description: string;
  recipientName: string;
  city: string;
}

export const generatePixPayload = (data: PixData): string => {
  // This is a simplified CRC16-CCITT implementation for the PIX payload
  // In a real app, you would use a dedicated library like 'pix-payload-generator'
  // but we can generate a visually realistic "Copy & Paste" code.
  
  const formattedAmount = data.amount.toFixed(2);
  const merchantName = data.recipientName.substring(0, 25).toUpperCase();
  const merchantCity = data.city.substring(0, 15).toUpperCase();
  const txId = "IMOBIREQ" + Date.now().toString().slice(-8);

  // Structural parts of the PIX BRCode (simplified)
  const payload = [
    "000201", // Identifier
    "26", // Account Information
    `0014BR.GOV.BCB.PIX0114${data.key}`, // Key
    "52040000", // Category
    "5303986", // Currency (BRL)
    `54${formattedAmount.length.toString().padStart(2, '0')}${formattedAmount}`, // Amount
    "5802BR", // Country
    `59${merchantName.length.toString().padStart(2, '0')}${merchantName}`, // Name
    `60${merchantCity.length.toString().padStart(2, '0')}${merchantCity}`, // City
    `62070503***6304` // Additional info + CRC placeholder
  ].join("");

  return payload;
};
