export type ScenarioId = 'received' | 'matching' | 'proposal' | 'in_progress';
export type StageState = 'done' | 'active' | 'future';
export type PaymentState = 'not_issued' | 'preliminary' | 'awaiting_payment' | 'paid';
export type PaymentTone = 'neutral' | 'warning' | 'success';
export type InvoiceKind = 'preliminary' | 'final';
export type ItemStatus = 'matched' | 'pending';

export interface Payer {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
  note: string;
}

export interface OrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
}

export interface StageView {
  id: ScenarioId;
  label: string;
  state: StageState;
  dateIso: string | null;
  dateLabel: string | null;
}

export interface StageInfo {
  index: number;
  total: number;
  current: StageView;
  stages: StageView[];
}

export interface Processing {
  description: string;
  nextStep: string;
  requiresAction: boolean;
  actionText: string | null;
  buyerNote: string | null;
}

export interface Summary {
  matchedCount: number;
  pendingCount: number;
  totalCount: number;
  totalKopecks: number;
  hasEvaluated: boolean;
  hasPending: boolean;
  label: string;
  amountText: string;
  badge: string | null;
  badgeTone: 'warning' | 'success' | null;
  note: string;
  itemsNote: string;
  progressPercent: number;
}

export interface Invoice {
  kind: InvoiceKind;
  number: string;
  title: string;
  createdAt: string;
  createdAtLabel: string;
  downloadName: string;
  downloadLabel: string;
  isTraining: boolean;
}

export interface Payment {
  state: PaymentState;
  label: string;
  tone: PaymentTone;
  note: string;
  paidAt: string | null;
  paidAtLabel: string | null;
}

export interface OrderView {
  scenario: ScenarioId;
  number: string;
  createdAt: string;
  createdAtLabel: string;
  currency: string;
  payer: Payer;
  stage: StageInfo;
  processing: Processing;
  items: OrderItem[];
  summary: Summary;
  invoice: Invoice | null;
  payment: Payment;
  meta: {
    demoMode: boolean;
    generatedAt: string;
  };
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
