export function effectivePaymentStatus(payment: {
  paidAt: Date | null;
  dueDate: Date;
}): "PAID" | "LATE" | "PENDING" {
  if (payment.paidAt) return "PAID";
  if (payment.dueDate.getTime() < Date.now()) return "LATE";
  return "PENDING";
}
