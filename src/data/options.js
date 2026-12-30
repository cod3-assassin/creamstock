// ─── Shared units ─────────────────────────────────────
export const UNITS = ['kg', 'litre', 'piece', 'box', 'packet'];

// ─── Raw Materials ────────────────────────────────────
export const RAW_MATERIAL_CATEGORIES = [
  'Dairy', 'Sweetener', 'Flavour', 'Additive', 'Packaging', 'Other',
];

// ─── Products ─────────────────────────────────────────
export const PRODUCT_FLAVOURS = [
  'Vanilla', 'Mango', 'Chocolate', 'Strawberry', 'Butterscotch', 'Kulfi', 'Other',
];

export const PRODUCT_SIZES = [
  '100ml', '250ml', '500ml', '1L', '2L', 'Family Pack',
];

export const PRODUCT_UNITS = ['tub', 'piece', 'box', 'carton'];

// ─── Packaging / Boxes ────────────────────────────────
export const PACKAGING_TYPES = [
  'Single Box', 'Carton', 'Carry Bag', 'Tray', 'Master Box', 'Other',
];

export const PACKAGING_MATERIALS = [
  'Paperboard', 'Corrugated', 'Plastic', 'Glass', 'Foam', 'Other',
];

export const PACKAGING_SIZES = [
  '100ml', '250ml', '500ml', '1L', '2L', 'Mixed',
];

// ─── Storage ──────────────────────────────────────────
export const STORAGE_TYPES = ['Cold Room', 'Freezer', 'Dry Store', 'Warehouse', 'Tank'];

// ─── Statuses ─────────────────────────────────────────
export const PRODUCTION_STATUSES = ['Draft', 'In Progress', 'Completed'];
export const SALE_STATUSES = ['Pending', 'Dispatched', 'Delivered'];
export const INVOICE_STATUSES = ['Pending', 'Paid', 'Overdue'];

// ─── Settings ─────────────────────────────────────────
export const CURRENCIES = [
  { value: '₹', label: '₹ — Indian Rupee' },
  { value: '$', label: '$ — US Dollar' },
  { value: '€', label: '€ — Euro' },
  { value: '£', label: '£ — Pound' },
];

export const DATE_FORMATS = [
  { value: 'DD MMM YYYY', label: 'DD MMM YYYY — 22 Dec 2026' },
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY — 12/22/2026' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD — 2026-12-22' },
];