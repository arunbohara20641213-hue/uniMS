import type { FeeStructure, Fees } from "./types";

export function totalDue(structure: FeeStructure): number {
  return structure.tuitionFee
    + structure.labFee
    + structure.libraryFee
    + structure.sportsFee
    + structure.otherFees;
}

export function calculateBalance(fees: Fees): number {
  return totalDue(fees.structure) - fees.payments.reduce((sum, payment) => sum + payment.amount, 0);
}
