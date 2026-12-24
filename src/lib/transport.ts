export const TRANSPORT_RATE_PROBLEM = "Enter a transport charge per item, or remove the transport charge.";

type TransportLine = { quantity: number };

export function calculateTransport(rateKobo: number, lines: TransportLine[]) {
  return rateKobo * lines.reduce((sum, line) => sum + line.quantity, 0);
}
