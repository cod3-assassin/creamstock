import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { collection, clearAllData, getMode, setMode as persistMode } from '../lib/storage';
import {
  stockStatus,
  stockValue,
  invoiceTotal,
  sum,
  yieldPercent,
  nextCode,
} from '../lib/calc';
import { today, addDays, daysLeft } from '../lib/format';
import { seedRawMaterials } from '../data/seedRawMaterials';
import { seedSuppliers } from '../data/seedSuppliers';
import { seedStorage } from '../data/seedStorage';
import { seedProduction } from '../data/seedProduction';
import { seedProducts } from '../data/seedProducts';
import { seedBoxes } from '../data/seedBoxes';
import { seedSales } from '../data/seedSales';
import { seedInvoices } from '../data/seedInvoices';
import { useSettings } from './SettingsContext';

const FactoryContext = createContext(null);

const SEED_ACTIVITY = [
  {
    id: 1,
    type: 'production',
    title: 'Batch B-2026-104 completed',
    detail: '+1,000 Mango Kulfi · Stored in Cold Room B',
    time: '2026-12-21T10:30:00Z',
  },
  {
    id: 2,
    type: 'billing',
    title: 'INV-2026-044 paid by Sunrise Cafe',
    detail: 'Linked to order SO-1045',
    time: '2026-12-21T14:15:00Z',
  },
  {
    id: 3,
    type: 'sale',
    title: 'Order SO-1043 dispatched',
    detail: '50 Chocolate Scoop, 30 Mango Kulfi deducted from stock',
    time: '2026-12-20T16:45:00Z',
  },
];

const persist = (key, data) => {
  collection.set(key, data);
  return data;
};

const makeId = () => Date.now() + Math.floor(Math.random() * 1000);

const shouldDeductSale = (status) => status === 'Dispatched' || status === 'Delivered';

// Pure helper: apply (+1) or revert (-1) a production batch's impact on products, rawMaterials, boxes, and storage
function applyBatchImpact(state, batch, direction) {
  const outputUnits = Number(batch.outputUnits || 0);
  const packagingQty = Number(batch.packagingQty || 0);
  const rawUsed = Array.isArray(batch.rawMaterialsUsed) ? batch.rawMaterialsUsed : [];

  let nextProducts = state.products;
  if (outputUnits > 0 && batch.product) {
    nextProducts = state.products.map((p) =>
      p.name === batch.product
        ? { ...p, stock: Math.max(0, Number(p.stock || 0) + outputUnits * direction) }
        : p
    );
  }

  let nextRawMaterials = state.rawMaterials;
  if (rawUsed.length > 0) {
    nextRawMaterials = state.rawMaterials.map((m) => {
      const match = rawUsed.find(
        (u) => (u.materialId && u.materialId === m.id) || u.name === m.name
      );
      if (!match) return m;
      const qty = Number(match.qty || 0);
      if (qty <= 0) return m;
      return { ...m, stock: Math.max(0, Number(m.stock || 0) - qty * direction) };
    });
  }

  let nextBoxes = state.boxes;
  if (packagingQty > 0 && (batch.packagingId || batch.packagingName)) {
    nextBoxes = state.boxes.map((b) => {
      const isMatch = batch.packagingId
        ? b.id === Number(batch.packagingId)
        : b.name === batch.packagingName;
      if (!isMatch) return b;
      return { ...b, stock: Math.max(0, Number(b.stock || 0) - packagingQty * direction) };
    });
  }

  let nextStorage = state.storage;
  if (outputUnits > 0 && batch.storageLocation) {
    nextStorage = state.storage.map((s) =>
      s.name === batch.storageLocation
        ? { ...s, used: Math.max(0, Number(s.used || 0) + outputUnits * direction) }
        : s
    );
  }

  return {
    products: nextProducts,
    rawMaterials: nextRawMaterials,
    boxes: nextBoxes,
    storage: nextStorage,
  };
}

// Pure helper: apply (+1) or revert (-1) a sale order's impact on products, boxes, and storage
function applySaleImpact(state, sale, direction) {
  const items = Array.isArray(sale.items) ? sale.items : [];
  const totalQty = sum(items, 'qty');
  const boxQty = Number(sale.boxUsedQty || 0);

  let nextProducts = state.products;
  if (items.length > 0) {
    nextProducts = state.products.map((p) => {
      const soldQty = items
        .filter((it) => it.product === p.name)
        .reduce((acc, it) => acc + Number(it.qty || 0), 0);
      if (soldQty <= 0) return p;
      return { ...p, stock: Math.max(0, Number(p.stock || 0) - soldQty * direction) };
    });
  }

  let nextBoxes = state.boxes;
  if (boxQty > 0 && (sale.boxUsedId || sale.boxUsedName)) {
    nextBoxes = state.boxes.map((b) => {
      const isMatch = sale.boxUsedId
        ? b.id === Number(sale.boxUsedId)
        : b.name === sale.boxUsedName;
      if (!isMatch) return b;
      return { ...b, stock: Math.max(0, Number(b.stock || 0) - boxQty * direction) };
    });
  }

  let nextStorage = state.storage;
  if (totalQty > 0 && sale.storageLocation) {
    nextStorage = state.storage.map((s) =>
      s.name === sale.storageLocation
        ? { ...s, used: Math.max(0, Number(s.used || 0) - totalQty * direction) }
        : s
    );
  }

  return {
    products: nextProducts,
    boxes: nextBoxes,
    storage: nextStorage,
  };
}

export function FactoryProvider({ children }) {
  const { config, resetSettings } = useSettings();

  const [rawMaterials, setRawMaterials] = useState(() => collection.get('rawMaterials', seedRawMaterials));
  const [suppliers, setSuppliers] = useState(() => collection.get('suppliers', seedSuppliers));
  const [storage, setStorage] = useState(() => collection.get('storage', seedStorage));
  const [production, setProduction] = useState(() => collection.get('production', seedProduction));
  const [products, setProducts] = useState(() => collection.get('products', seedProducts));
  const [boxes, setBoxes] = useState(() => collection.get('boxes', seedBoxes));
  const [sales, setSales] = useState(() => collection.get('sales', seedSales));
  const [invoices, setInvoices] = useState(() => collection.get('invoices', seedInvoices));
  const [activity, setActivity] = useState(() => collection.get('activity', SEED_ACTIVITY));
  const [dataMode, setDataModeState] = useState(() => getMode());

  const logActivity = useCallback((type, title, detail = '') => {
    setActivity((prev) => {
      const next = [
        { id: makeId(), type, title, detail, time: new Date().toISOString() },
        ...prev,
      ].slice(0, 20);
      return persist('activity', next);
    });
  }, []);

  // ─── Raw Materials ────────────────────────────────────
  const addRawMaterial = useCallback((payload) => {
    const item = { ...payload, id: makeId() };
    setRawMaterials((prev) => persist('rawMaterials', [item, ...prev]));
    logActivity('inventory', `Added ${item.name}`, `${item.stock} ${item.unit} from ${item.supplier || 'supplier'}`);
    return item;
  }, [logActivity]);

  const updateRawMaterial = useCallback((id, patch) => {
    setRawMaterials((prev) => persist('rawMaterials', prev.map((m) => (m.id === id ? { ...m, ...patch } : m))));
    logActivity('inventory', `Updated ${patch.name || 'raw material'}`, patch.location ? `Stored in ${patch.location}` : '');
  }, [logActivity]);

  const deleteRawMaterial = useCallback((id) => {
    setRawMaterials((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target) logActivity('inventory', `Removed ${target.name}`, 'Raw material deleted');
      return persist('rawMaterials', prev.filter((m) => m.id !== id));
    });
  }, [logActivity]);

  const restockRawMaterial = useCallback((id, addQty, newUnitCost) => {
    const qty = Number(addQty || 0);
    if (qty <= 0) return;
    setRawMaterials((prev) => {
      const next = prev.map((m) => {
        if (m.id !== id) return m;
        const updatedCost = newUnitCost !== undefined && newUnitCost !== '' ? Number(newUnitCost) : m.unitCost;
        logActivity('inventory', `Restocked ${m.name}`, `+${qty} ${m.unit} (now ${Number(m.stock) + qty} ${m.unit})`);
        return { ...m, stock: Number(m.stock || 0) + qty, unitCost: updatedCost };
      });
      return persist('rawMaterials', next);
    });
  }, [logActivity]);

  // ─── Suppliers ────────────────────────────────────────
  const addSupplier = useCallback((payload) => {
    const item = { ...payload, id: makeId() };
    setSuppliers((prev) => persist('suppliers', [item, ...prev]));
    logActivity('supplier', `Added supplier ${item.name}`, item.city || '');
    return item;
  }, [logActivity]);

  const updateSupplier = useCallback((id, patch) => {
    let oldName = null;
    setSuppliers((prev) => {
      const existing = prev.find((s) => s.id === id);
      oldName = existing?.name;
      return persist('suppliers', prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    });
    if (oldName && patch.name && oldName !== patch.name) {
      setRawMaterials((prev) =>
        persist('rawMaterials', prev.map((m) => (m.supplier === oldName ? { ...m, supplier: patch.name } : m)))
      );
    }
    logActivity('supplier', `Updated supplier ${patch.name || ''}`, oldName && patch.name && oldName !== patch.name ? 'Linked raw materials updated' : '');
  }, [logActivity]);

  const deleteSupplier = useCallback((id) => {
    setSuppliers((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target) logActivity('supplier', `Removed supplier ${target.name}`, '');
      return persist('suppliers', prev.filter((s) => s.id !== id));
    });
  }, [logActivity]);

  // ─── Storage ──────────────────────────────────────────
  const addStorage = useCallback((payload) => {
    const item = { ...payload, id: makeId() };
    setStorage((prev) => persist('storage', [item, ...prev]));
    logActivity('storage', `Added storage ${item.name}`, `Capacity: ${item.capacity} units`);
    return item;
  }, [logActivity]);

  const updateStorage = useCallback((id, patch) => {
    let oldName = null;
    setStorage((prev) => {
      const existing = prev.find((s) => s.id === id);
      oldName = existing?.name;
      return persist('storage', prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    });
    if (oldName && patch.name && oldName !== patch.name) {
      setRawMaterials((prev) =>
        persist('rawMaterials', prev.map((m) => (m.location === oldName ? { ...m, location: patch.name } : m)))
      );
      setProduction((prev) =>
        persist('production', prev.map((p) => (p.storageLocation === oldName ? { ...p, storageLocation: patch.name } : p)))
      );
      setSales((prev) =>
        persist('sales', prev.map((s) => (s.storageLocation === oldName ? { ...s, storageLocation: patch.name } : s)))
      );
    }
    logActivity('storage', `Updated storage ${patch.name || ''}`, patch.temp !== undefined ? `Target ${patch.temp}°C` : '');
  }, [logActivity]);

  const deleteStorage = useCallback((id) => {
    setStorage((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target) logActivity('storage', `Removed storage ${target.name}`, '');
      return persist('storage', prev.filter((s) => s.id !== id));
    });
  }, [logActivity]);

  // ─── Products ─────────────────────────────────────────
  const addProduct = useCallback((payload) => {
    const item = { ...payload, id: makeId() };
    setProducts((prev) => persist('products', [item, ...prev]));
    logActivity('product', `Added SKU ${item.name}`, `${item.sku} · ${item.stock} ${item.unit}`);
    return item;
  }, [logActivity]);

  const updateProduct = useCallback((id, patch) => {
    let oldName = null;
    setProducts((prev) => {
      const existing = prev.find((p) => p.id === id);
      oldName = existing?.name;
      return persist('products', prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    });
    if (oldName && patch.name && oldName !== patch.name) {
      setProduction((prev) =>
        persist('production', prev.map((b) => (b.product === oldName ? { ...b, product: patch.name } : b)))
      );
      setSales((prev) =>
        persist(
          'sales',
          prev.map((s) => ({
            ...s,
            items: (s.items || []).map((it) => (it.product === oldName ? { ...it, product: patch.name } : it)),
          }))
        )
      );
      setInvoices((prev) =>
        persist(
          'invoices',
          prev.map((inv) => ({
            ...inv,
            items: (inv.items || []).map((it) => (it.product === oldName ? { ...it, product: patch.name } : it)),
          }))
        )
      );
    }
    logActivity('product', `Updated ${patch.name || 'product'}`, patch.sku || '');
  }, [logActivity]);

  const deleteProduct = useCallback((id) => {
    setProducts((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) logActivity('product', `Removed product ${target.name}`, '');
      return persist('products', prev.filter((p) => p.id !== id));
    });
  }, [logActivity]);

  const adjustProductStock = useCallback((id, delta) => {
    const d = Number(delta || 0);
    if (d === 0) return;
    setProducts((prev) =>
      persist(
        'products',
        prev.map((p) => {
          if (p.id !== id) return p;
          const nextStock = Math.max(0, Number(p.stock || 0) + d);
          logActivity('product', `${d > 0 ? 'Added' : 'Removed'} ${Math.abs(d)} ${p.unit} of ${p.name}`, `Stock now ${nextStock}`);
          return { ...p, stock: nextStock };
        })
      )
    );
  }, [logActivity]);

  // ─── Packaging / Boxes ────────────────────────────────
  const addBox = useCallback((payload) => {
    const item = { ...payload, id: makeId() };
    setBoxes((prev) => persist('boxes', [item, ...prev]));
    logActivity('packaging', `Added ${item.name}`, `${item.stock} pcs in stock`);
    return item;
  }, [logActivity]);

  const updateBox = useCallback((id, patch) => {
    setBoxes((prev) => persist('boxes', prev.map((b) => (b.id === id ? { ...b, ...patch } : b))));
    logActivity('packaging', `Updated ${patch.name || 'packaging'}`, '');
  }, [logActivity]);

  const deleteBox = useCallback((id) => {
    setBoxes((prev) => {
      const target = prev.find((b) => b.id === id);
      if (target) logActivity('packaging', `Removed ${target.name}`, '');
      return persist('boxes', prev.filter((b) => b.id !== id));
    });
  }, [logActivity]);

  const restockBox = useCallback((id, addQty) => {
    const qty = Number(addQty || 0);
    if (qty <= 0) return;
    setBoxes((prev) =>
      persist(
        'boxes',
        prev.map((b) => {
          if (b.id !== id) return b;
          const nextStock = Number(b.stock || 0) + qty;
          logActivity('packaging', `Restocked ${b.name}`, `+${qty} pcs (now ${nextStock})`);
          return { ...b, stock: nextStock };
        })
      )
    );
  }, [logActivity]);

  // ─── Production (Connected to Products, Raw Materials, Boxes & Storage) ──
  const addBatch = useCallback((payload) => {
    const willApply = payload.status === 'Completed';
    const batch = {
      ...payload,
      id: makeId(),
      stockApplied: willApply,
    };

    if (willApply) {
      const updated = applyBatchImpact(
        { products, rawMaterials, boxes, storage },
        batch,
        +1
      );
      setProducts(persist('products', updated.products));
      setRawMaterials(persist('rawMaterials', updated.rawMaterials));
      setBoxes(persist('boxes', updated.boxes));
      setStorage(persist('storage', updated.storage));

      const effects = [`+${batch.outputUnits} ${batch.product}`];
      if (batch.rawMaterialsUsed?.length) effects.push(`-${batch.rawMaterialsUsed.length} ingredient(s)`);
      if (batch.packagingQty > 0 && batch.packagingName) effects.push(`-${batch.packagingQty} ${batch.packagingName}`);
      if (batch.storageLocation) effects.push(`stored in ${batch.storageLocation}`);
      logActivity('production', `Batch ${batch.batchNo} completed`, effects.join(' · '));
    } else {
      logActivity('production', `Batch ${batch.batchNo} logged (${batch.status})`, `${batch.product} · ${batch.inputKg} kg mix`);
    }

    setProduction((prev) => persist('production', [batch, ...prev]));
    return batch;
  }, [products, rawMaterials, boxes, storage, logActivity]);

  const updateBatch = useCallback((id, patch) => {
    const oldBatch = production.find((b) => b.id === id);
    if (!oldBatch) return;

    const merged = { ...oldBatch, ...patch };
    const wasApplied = Boolean(oldBatch.stockApplied);
    const shouldApply = merged.status === 'Completed';

    let working = { products, rawMaterials, boxes, storage };
    if (wasApplied) {
      working = applyBatchImpact(working, oldBatch, -1);
    }
    if (shouldApply) {
      working = applyBatchImpact(working, merged, +1);
    }

    if (wasApplied || shouldApply) {
      setProducts(persist('products', working.products));
      setRawMaterials(persist('rawMaterials', working.rawMaterials));
      setBoxes(persist('boxes', working.boxes));
      setStorage(persist('storage', working.storage));
    }

    const updatedBatch = { ...merged, stockApplied: shouldApply };
    setProduction((prev) => persist('production', prev.map((b) => (b.id === id ? updatedBatch : b))));

    if (!wasApplied && shouldApply) {
      logActivity('production', `Batch ${updatedBatch.batchNo} completed`, `+${updatedBatch.outputUnits} ${updatedBatch.product} synced across stock`);
    } else if (wasApplied && !shouldApply) {
      logActivity('production', `Batch ${updatedBatch.batchNo} reverted to ${updatedBatch.status}`, `Inventory impact reversed`);
    } else {
      logActivity('production', `Updated batch ${updatedBatch.batchNo}`, updatedBatch.product);
    }
  }, [production, products, rawMaterials, boxes, storage, logActivity]);

  const deleteBatch = useCallback((id) => {
    const target = production.find((b) => b.id === id);
    if (!target) return;

    if (target.stockApplied) {
      const reverted = applyBatchImpact({ products, rawMaterials, boxes, storage }, target, -1);
      setProducts(persist('products', reverted.products));
      setRawMaterials(persist('rawMaterials', reverted.rawMaterials));
      setBoxes(persist('boxes', reverted.boxes));
      setStorage(persist('storage', reverted.storage));
      logActivity('production', `Deleted batch ${target.batchNo}`, 'Product, material & storage stock reverted');
    } else {
      logActivity('production', `Deleted batch ${target.batchNo}`, '');
    }

    setProduction((prev) => persist('production', prev.filter((b) => b.id !== id)));
  }, [production, products, rawMaterials, boxes, storage, logActivity]);

  // ─── Sales (Connected to Products, Boxes, Storage & Billing) ────────────
  const addSale = useCallback((payload) => {
    const willDeduct = shouldDeductSale(payload.status);
    const sale = {
      ...payload,
      id: makeId(),
      taxPercent: payload.taxPercent !== undefined ? Number(payload.taxPercent) : config.taxPercent,
      stockDeducted: willDeduct,
    };

    if (willDeduct) {
      const updated = applySaleImpact({ products, boxes, storage }, sale, +1);
      setProducts(persist('products', updated.products));
      setBoxes(persist('boxes', updated.boxes));
      setStorage(persist('storage', updated.storage));
      logActivity(
        'sale',
        `Order ${sale.orderNo} ${sale.status.toLowerCase()}`,
        `${sum(sale.items, 'qty')} units deducted for ${sale.customer}`
      );
    } else {
      logActivity('sale', `New order ${sale.orderNo}`, `${sale.customer} · ${sum(sale.items, 'qty')} units (Pending)`);
    }

    setSales((prev) => persist('sales', [sale, ...prev]));
    return sale;
  }, [products, boxes, storage, config.taxPercent, logActivity]);

  const updateSale = useCallback((id, patch) => {
    const oldSale = sales.find((s) => s.id === id);
    if (!oldSale) return;

    const merged = {
      ...oldSale,
      ...patch,
      taxPercent: patch.taxPercent !== undefined ? Number(patch.taxPercent) : (oldSale.taxPercent ?? config.taxPercent),
    };
    const wasDeducted = Boolean(oldSale.stockDeducted);
    const willDeduct = shouldDeductSale(merged.status);

    let working = { products, boxes, storage };
    if (wasDeducted) {
      working = applySaleImpact(working, oldSale, -1);
    }
    if (willDeduct) {
      working = applySaleImpact(working, merged, +1);
    }

    if (wasDeducted || willDeduct) {
      setProducts(persist('products', working.products));
      setBoxes(persist('boxes', working.boxes));
      setStorage(persist('storage', working.storage));
    }

    const updatedSale = { ...merged, stockDeducted: willDeduct };
    setSales((prev) => persist('sales', prev.map((s) => (s.id === id ? updatedSale : s))));

    if (!wasDeducted && willDeduct) {
      logActivity('sale', `Order ${updatedSale.orderNo} ${updatedSale.status.toLowerCase()}`, `${sum(updatedSale.items, 'qty')} units deducted from inventory`);
    } else if (wasDeducted && !willDeduct) {
      logActivity('sale', `Order ${updatedSale.orderNo} reverted to Pending`, 'Stock restored to inventory');
    } else {
      logActivity('sale', `Updated order ${updatedSale.orderNo}`, updatedSale.customer);
    }
  }, [sales, products, boxes, storage, config.taxPercent, logActivity]);

  const deleteSale = useCallback((id) => {
    const target = sales.find((s) => s.id === id);
    if (!target) return;

    if (target.stockDeducted) {
      const reverted = applySaleImpact({ products, boxes, storage }, target, -1);
      setProducts(persist('products', reverted.products));
      setBoxes(persist('boxes', reverted.boxes));
      setStorage(persist('storage', reverted.storage));
      logActivity('sale', `Deleted order ${target.orderNo}`, 'Deducted stock restored');
    } else {
      logActivity('sale', `Deleted order ${target.orderNo}`, '');
    }

    setSales((prev) => persist('sales', prev.filter((s) => s.id !== id)));
  }, [sales, products, boxes, storage, logActivity]);

  // ─── Billing / Invoices ───────────────────────────────
  const addInvoice = useCallback((payload) => {
    const inv = {
      ...payload,
      id: makeId(),
      taxPercent: payload.taxPercent !== undefined ? Number(payload.taxPercent) : config.taxPercent,
    };
    setInvoices((prev) => persist('invoices', [inv, ...prev]));
    if (inv.saleId) {
      setSales((prev) =>
        persist('sales', prev.map((s) => (s.id === inv.saleId ? { ...s, invoiceId: inv.id, invoiceNo: inv.invoiceNo } : s)))
      );
    }
    logActivity('billing', `Created invoice ${inv.invoiceNo}`, `${inv.customer} · ${inv.status}`);
    return inv;
  }, [config.taxPercent, logActivity]);

  const generateInvoiceFromSale = useCallback((saleId) => {
    const sale = sales.find((s) => s.id === saleId);
    if (!sale) return null;
    if (sale.invoiceId) {
      const existing = invoices.find((i) => i.id === sale.invoiceId);
      if (existing) return existing;
    }

    const invoiceNo = nextCode(invoices, 'invoiceNo', 'INV-2026-', 45);
    const invDate = sale.date || today();
    const inv = {
      id: makeId(),
      invoiceNo,
      customer: sale.customer,
      saleId: sale.id,
      orderNo: sale.orderNo,
      date: invDate,
      dueDate: addDays(invDate, 7),
      status: 'Pending',
      taxPercent: sale.taxPercent ?? config.taxPercent,
      items: (sale.items || []).map((i) => ({ ...i })),
      notes: `Generated from sales order ${sale.orderNo}.`,
    };
    setInvoices((prev) => persist('invoices', [inv, ...prev]));
    setSales((prev) =>
      persist('sales', prev.map((s) => (s.id === sale.id ? { ...s, invoiceId: inv.id, invoiceNo: inv.invoiceNo } : s)))
    );
    logActivity('billing', `Generated ${invoiceNo}`, `Linked to order ${sale.orderNo} (${sale.customer})`);
    return inv;
  }, [sales, invoices, config.taxPercent, logActivity]);

  const updateInvoice = useCallback((id, patch) => {
    setInvoices((prev) => persist('invoices', prev.map((i) => (i.id === id ? { ...i, ...patch } : i))));
    logActivity('billing', `Updated ${patch.invoiceNo || 'invoice'}`, patch.status ? `Status: ${patch.status}` : '');
  }, [logActivity]);

  const markInvoicePaid = useCallback((id) => {
    setInvoices((prev) =>
      persist(
        'invoices',
        prev.map((i) => {
          if (i.id !== id) return i;
          logActivity('billing', `${i.invoiceNo} marked as Paid`, `${i.customer}`);
          return { ...i, status: 'Paid' };
        })
      )
    );
  }, [logActivity]);

  const deleteInvoice = useCallback((id) => {
    const target = invoices.find((i) => i.id === id);
    if (!target) return;
    setInvoices((prev) => persist('invoices', prev.filter((i) => i.id !== id)));
    if (target.saleId) {
      setSales((prev) =>
        persist('sales', prev.map((s) => (s.id === target.saleId ? { ...s, invoiceId: null, invoiceNo: '' } : s)))
      );
    }
    logActivity('billing', `Deleted invoice ${target.invoiceNo}`, '');
  }, [invoices, logActivity]);

  // ─── Data Management (no jarring reload needed!) ──────
  const resetDemoData = useCallback(() => {
    persistMode('demo');
    setDataModeState('demo');
    setRawMaterials(persist('rawMaterials', seedRawMaterials));
    setSuppliers(persist('suppliers', seedSuppliers));
    setStorage(persist('storage', seedStorage));
    setProduction(persist('production', seedProduction));
    setProducts(persist('products', seedProducts));
    setBoxes(persist('boxes', seedBoxes));
    setSales(persist('sales', seedSales));
    setInvoices(persist('invoices', seedInvoices));
    setActivity(persist('activity', SEED_ACTIVITY));
    resetSettings();
  }, [resetSettings]);

  const switchDataMode = useCallback((nextMode) => {
    clearAllData();
    persistMode(nextMode);
    setDataModeState(nextMode);
    if (nextMode === 'live') {
      setRawMaterials(persist('rawMaterials', []));
      setSuppliers(persist('suppliers', []));
      setStorage(persist('storage', []));
      setProduction(persist('production', []));
      setProducts(persist('products', []));
      setBoxes(persist('boxes', []));
      setSales(persist('sales', []));
      setInvoices(persist('invoices', []));
      setActivity(persist('activity', []));
    } else {
      setRawMaterials(persist('rawMaterials', seedRawMaterials));
      setSuppliers(persist('suppliers', seedSuppliers));
      setStorage(persist('storage', seedStorage));
      setProduction(persist('production', seedProduction));
      setProducts(persist('products', seedProducts));
      setBoxes(persist('boxes', seedBoxes));
      setSales(persist('sales', seedSales));
      setInvoices(persist('invoices', seedInvoices));
      setActivity(persist('activity', SEED_ACTIVITY));
    }
    resetSettings();
  }, [resetSettings]);

  // ─── Derived Factory-Wide Metrics (single source of truth) ─────────────
  const derived = useMemo(() => {
    const rawMaterialValue = rawMaterials.reduce((s, m) => s + stockValue(m.stock, m.unitCost), 0);
    const productStockValue = products.reduce((s, p) => s + stockValue(p.stock, p.cost), 0);
    const productPotentialRevenue = products.reduce((s, p) => s + stockValue(p.stock, p.price), 0);
    const packagingValue = boxes.reduce((s, b) => s + stockValue(b.stock, b.cost), 0);
    const totalInventoryValue = rawMaterialValue + productStockValue + packagingValue;

    const totalProducedUnits = sum(production, 'outputUnits');
    const totalWastage = sum(production, 'wastage');
    const completedBatches = production.filter((p) => p.status === 'Completed');
    const activeBatches = production.filter((p) => p.status === 'In Progress').length;
    const yieldSamples = production.filter((p) => Number(p.inputKg) > 0 && Number(p.outputUnits) > 0);
    const avgYield = yieldSamples.length
      ? Math.round(yieldSamples.reduce((s, p) => s + yieldPercent(p.outputUnits, p.inputKg), 0) / yieldSamples.length)
      : 0;

    const totalSalesRevenue = sales.reduce(
      (s, o) => s + invoiceTotal(o.items, o.taxPercent ?? config.taxPercent).total,
      0
    );
    const pendingOrders = sales.filter((o) => o.status === 'Pending');
    const pendingOrdersValue = pendingOrders.reduce(
      (s, o) => s + invoiceTotal(o.items, o.taxPercent ?? config.taxPercent).total,
      0
    );
    const dispatchedOrdersCount = sales.filter((o) => o.status === 'Dispatched').length;

    const totalInvoiced = invoices.reduce((s, i) => s + invoiceTotal(i.items, i.taxPercent).total, 0);
    const paidInvoices = invoices.filter((i) => i.status === 'Paid');
    const paidRevenue = paidInvoices.reduce((s, i) => s + invoiceTotal(i.items, i.taxPercent).total, 0);
    const unpaidInvoices = invoices.filter((i) => i.status !== 'Paid');
    const outstandingRevenue = unpaidInvoices.reduce((s, i) => s + invoiceTotal(i.items, i.taxPercent).total, 0);
    const overdueCount = invoices.filter((i) => i.status === 'Overdue').length;

    // Estimated gross profit across invoiced line items using product cost lookup
    const costByProduct = {};
    products.forEach((p) => { costByProduct[p.name] = Number(p.cost || 0); });
    const estimatedGrossProfit = invoices.reduce((acc, inv) => {
      const invProfit = (inv.items || []).reduce((s, it) => {
        const unitCost = costByProduct[it.product] ?? 0;
        return s + (Number(it.rate || 0) - unitCost) * Number(it.qty || 0);
      }, 0);
      return acc + invProfit;
    }, 0);

    const totalStorageCapacity = sum(storage, 'capacity');
    const totalStorageUsed = sum(storage, 'used');
    const storageUtilization = totalStorageCapacity > 0 ? Math.round((totalStorageUsed / totalStorageCapacity) * 100) : 0;
    const nearFullLocations = storage.filter((s) => s.capacity > 0 && s.used >= s.capacity * 0.9).length;

    const avgMargin = products.length
      ? Math.round(
          products.reduce((s, p) => s + (p.price > 0 ? ((p.price - p.cost) / p.price) * 100 : 0), 0) /
            products.length
        )
      : 0;

    // Unified Low Stock List across all 3 inventory types
    const lowStockItems = [
      ...rawMaterials
        .filter((m) => stockStatus(m.stock, m.reorder) !== 'ok')
        .map((m) => ({
          id: m.id,
          key: `raw-${m.id}`,
          name: m.name,
          type: 'Raw Material',
          qty: m.stock,
          reorder: m.reorder,
          unit: m.unit,
          status: stockStatus(m.stock, m.reorder),
          route: '/raw-materials',
        })),
      ...products
        .filter((p) => stockStatus(p.stock, p.reorder) !== 'ok')
        .map((p) => ({
          id: p.id,
          key: `prod-${p.id}`,
          name: p.name,
          type: 'Product',
          qty: p.stock,
          reorder: p.reorder,
          unit: p.unit,
          status: stockStatus(p.stock, p.reorder),
          route: '/products',
        })),
      ...boxes
        .filter((b) => stockStatus(b.stock, b.reorder) !== 'ok')
        .map((b) => ({
          id: b.id,
          key: `box-${b.id}`,
          name: b.name,
          type: 'Packaging',
          qty: b.stock,
          reorder: b.reorder,
          unit: 'pcs',
          status: stockStatus(b.stock, b.reorder),
          route: '/boxes',
        })),
    ].sort((a, b) => (a.status === 'out' ? -1 : 1) - (b.status === 'out' ? -1 : 1));

    const expiringMaterials = rawMaterials
      .map((m) => ({ ...m, daysLeft: daysLeft(m.expiry) }))
      .filter((m) => m.daysLeft !== null && m.daysLeft <= 21)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    return {
      rawMaterialValue,
      productStockValue,
      productPotentialRevenue,
      packagingValue,
      totalInventoryValue,
      totalProducedUnits,
      totalWastage,
      completedBatchesCount: completedBatches.length,
      activeBatches,
      avgYield,
      totalSalesRevenue,
      pendingOrdersCount: pendingOrders.length,
      pendingOrdersValue,
      dispatchedOrdersCount,
      totalInvoiced,
      paidRevenue,
      outstandingRevenue,
      pendingInvoicesCount: unpaidInvoices.length,
      overdueCount,
      estimatedGrossProfit,
      totalStorageCapacity,
      totalStorageUsed,
      storageUtilization,
      nearFullLocations,
      avgMargin,
      lowStockItems,
      expiringMaterials,
    };
  }, [rawMaterials, products, boxes, production, sales, invoices, storage, config.taxPercent]);

  const value = useMemo(() => ({
    // Raw collections
    rawMaterials,
    suppliers,
    storage,
    production,
    products,
    boxes,
    sales,
    invoices,
    activity,
    dataMode,

    // Derived metrics & alerts
    stats: derived,
    lowStockItems: derived.lowStockItems,
    expiringMaterials: derived.expiringMaterials,

    // Actions — Raw Materials
    addRawMaterial,
    updateRawMaterial,
    deleteRawMaterial,
    restockRawMaterial,

    // Actions — Suppliers
    addSupplier,
    updateSupplier,
    deleteSupplier,

    // Actions — Storage
    addStorage,
    updateStorage,
    deleteStorage,

    // Actions — Products
    addProduct,
    updateProduct,
    deleteProduct,
    adjustProductStock,

    // Actions — Boxes
    addBox,
    updateBox,
    deleteBox,
    restockBox,

    // Actions — Production
    addBatch,
    updateBatch,
    deleteBatch,

    // Actions — Sales
    addSale,
    updateSale,
    deleteSale,

    // Actions — Billing
    addInvoice,
    generateInvoiceFromSale,
    updateInvoice,
    markInvoicePaid,
    deleteInvoice,

    // Data mode
    resetDemoData,
    switchDataMode,
  }), [
    rawMaterials, suppliers, storage, production, products, boxes, sales, invoices, activity, dataMode,
    derived,
    addRawMaterial, updateRawMaterial, deleteRawMaterial, restockRawMaterial,
    addSupplier, updateSupplier, deleteSupplier,
    addStorage, updateStorage, deleteStorage,
    addProduct, updateProduct, deleteProduct, adjustProductStock,
    addBox, updateBox, deleteBox, restockBox,
    addBatch, updateBatch, deleteBatch,
    addSale, updateSale, deleteSale,
    addInvoice, generateInvoiceFromSale, updateInvoice, markInvoicePaid, deleteInvoice,
    resetDemoData, switchDataMode,
  ]);

  return (
    <FactoryContext.Provider value={value}>
      {children}
    </FactoryContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useFactory = () => {
  const ctx = useContext(FactoryContext);
  if (!ctx) throw new Error('useFactory must be used within FactoryProvider');
  return ctx;
};
