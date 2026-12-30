export const seedInvoices = [
  {
    id: 1, invoiceNo: 'INV-2026-041', customer: 'FreshMart Retail',
    saleId: 1, orderNo: 'SO-1042',
    date: '2026-12-19', dueDate: '2026-12-26',
    status: 'Paid', taxPercent: 5,
    items: [
      { product: 'Vanilla Scoop', qty: 60, rate: 180 },
      { product: 'Mango Scoop', qty: 40, rate: 190 },
      { product: 'Vanilla Family Pack', qty: 20, rate: 320 },
    ],
    notes: 'Paid via NEFT on 22 Dec.',
  },
  {
    id: 2, invoiceNo: 'INV-2026-042', customer: 'City Cold Store',
    saleId: 2, orderNo: 'SO-1043',
    date: '2026-12-20', dueDate: '2026-12-27',
    status: 'Pending', taxPercent: 5,
    items: [
      { product: 'Chocolate Scoop', qty: 50, rate: 200 },
      { product: 'Mango Kulfi', qty: 30, rate: 45 },
    ],
    notes: '',
  },
  {
    id: 3, invoiceNo: 'INV-2026-043', customer: 'Metro Distributors',
    saleId: 3, orderNo: 'SO-1044',
    date: '2026-12-21', dueDate: '2026-12-28',
    status: 'Pending', taxPercent: 5,
    items: [
      { product: 'Vanilla Scoop', qty: 100, rate: 180 },
      { product: 'Mango Scoop', qty: 100, rate: 190 },
      { product: 'Chocolate Scoop', qty: 50, rate: 200 },
      { product: 'Vanilla Family Pack', qty: 50, rate: 320 },
    ],
    notes: '',
  },
  {
    id: 4, invoiceNo: 'INV-2026-044', customer: 'Sunrise Cafe',
    saleId: 4, orderNo: 'SO-1045',
    date: '2026-12-21', dueDate: '2026-12-28',
    status: 'Paid', taxPercent: 5,
    items: [
      { product: 'Mango Kulfi', qty: 40, rate: 45 },
    ],
    notes: 'Paid in cash.',
  },
];
