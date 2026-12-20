export const SCENARIOS = [
  'received',
  'matching',
  'proposal',
  'in_progress',
] as const;

export type ScenarioId = (typeof SCENARIOS)[number];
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

export interface OfferData {
  supplierName: string;
  supplierSku: string;
  unitPriceKopecks: number;
  lineTotalKopecks: number;
  shippingEta: string;
}

export interface StoredOrderItem {
  id: number;
  clientName: string;
  quantity: number;
  unit: string;
  base: OfferData | null;
  completion: OfferData | null;
}

export interface StoredInvoice {
  kind: InvoiceKind;
  number: string;
  createdAt: string;
  isTraining: boolean;
}

export interface StoredOrder {
  number: string;
  createdAt: string;
  currency: string;
  scenario: ScenarioId;
  payer: Payer;
  items: StoredOrderItem[];
  payment: {
    state: PaymentState;
    paidAt: string | null;
  };
  events: Partial<Record<ScenarioId, string>>;
  invoices: StoredInvoice[];
  updatedAt: string;
}

export interface OrderItemView {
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

export interface StageInfoView {
  index: number;
  total: number;
  current: StageView;
  stages: StageView[];
}

export interface ProcessingView {
  description: string;
  nextStep: string;
  requiresAction: boolean;
  actionText: string | null;
  buyerNote: string | null;
}

export interface SummaryView {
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

export interface InvoiceView {
  kind: InvoiceKind;
  number: string;
  title: string;
  createdAt: string;
  createdAtLabel: string;
  downloadName: string;
  downloadLabel: string;
  isTraining: boolean;
}

export interface PaymentView {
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
  stage: StageInfoView;
  processing: ProcessingView;
  items: OrderItemView[];
  summary: SummaryView;
  invoice: InvoiceView | null;
  payment: PaymentView;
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
