export interface Shop { name: string; address: string; owner: string; gstin?: string; drugLicense?: string; demoDate: string; demoTime: string; }

export interface Supplier {
  id: string; name: string; city: string; creditDays: number; minOrder: number;
  /** Supplier takes back stock expiring within this many days. */
  returnWindowDays: number;
  /** ...and stock that expired up to this many days ago. */
  acceptExpiredDays: number;
}

export type Schedule = '' | 'H' | 'H1';
export interface SupplierRate { supplierId: string; rate: number; paid: number; free: number; }
export interface Item {
  id: number; name: string; salt: string; maker: string; pack: string; hsn: string; gst: number;
  schedule: Schedule; mrp: number; rack: string; minStock: number; coldChain?: boolean; rates: SupplierRate[];
}
export interface Batch {
  id: string; itemId: number; batchNo: string; expiry: string; qty: number;
  receivedQty: number; receivedOn: string; cost: number; supplierId: string;
}
export interface SaleLine { itemId: number; batchId: string; qty: number; mrp: number; gst: number; }
export interface Rx { doctor: string; regNo: string; patient: string; age: number; address: string; }
export type Payment = 'cash' | 'upi' | 'card' | 'credit';
export interface Invoice {
  no: string; date: string; time: string; customerId: string | null; payment: Payment; settled: boolean;
  discountPct: number; total: number; lines: SaleLine[]; rx?: Rx;
}
export interface Customer { id: string; name: string; area: string; }
export interface PurchaseBill {
  no: string; supplierId: string; date: string; dueDate: string; paid: boolean; total: number;
  lines: { itemId: number; batchId: string; qty: number; rate: number }[];
}
