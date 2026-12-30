export const seedSales = [
  {
    id: 1, orderNo: 'SO-1042', customer: 'FreshMart Retail', date: '2026-12-19',
    status: 'Delivered', taxPercent: 5, storageLocation: 'Cold Room A',
    boxUsedId: 3, boxUsedName: '6-Pack Carton (500ml)', boxUsedQty: 20,
    stockDeducted: true, invoiceId: 1, invoiceNo: 'INV-2026-041',
    items: [
      { product: 'Vanilla Scoop', qty: 60, rate: 180 },
      { product: 'Mango Scoop', qty: 40, rate: 190 },
      { product: 'Vanilla Family Pack', qty: 20, rate: 320 },
    ],
  },
  {
    id: 2, orderNo: 'SO-1043', customer: 'City Cold Store', date: '2026-12-20',
    status: 'Dispatched', taxPercent: 5, storageLocation: 'Cold Room B',
    boxUsedId: 3, boxUsedName: '6-Pack Carton (500ml)', boxUsedQty: 9,
    stockDeducted: true, invoiceId: 2, invoiceNo: 'INV-2026-042',
    items: [
      { product: 'Chocolate Scoop', qty: 50, rate: 200 },
      { product: 'Mango Kulfi', qty: 30, rate: 45 },
    ],
  },
  {
    id: 3, orderNo: 'SO-1044', customer: 'Metro Distributors', date: '2026-12-21',
    status: 'Pending', taxPercent: 5, storageLocation: 'Export Bay',
    boxUsedId: 5, boxUsedName: 'Export Master Carton', boxUsedQty: 13,
    stockDeducted: false, invoiceId: 3, invoiceNo: 'INV-2026-043',
    items: [
      { product: 'Vanilla Scoop', qty: 100, rate: 180 },
      { product: 'Mango Scoop', qty: 100, rate: 190 },
      { product: 'Chocolate Scoop', qty: 50, rate: 200 },
      { product: 'Vanilla Family Pack', qty: 50, rate: 320 },
    ],
  },
  {
    id: 4, orderNo: 'SO-1045', customer: 'Sunrise Cafe', date: '2026-12-21',
    status: 'Delivered', taxPercent: 5, storageLocation: 'Cold Room B',
    boxUsedId: 4, boxUsedName: 'Kulfi Carry Bag (24 pcs)', boxUsedQty: 2,
    stockDeducted: true, invoiceId: 4, invoiceNo: 'INV-2026-044',
    items: [
      { product: 'Mango Kulfi', qty: 40, rate: 45 },
    ],
  },
];
