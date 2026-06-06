const API_BASE = 'http://localhost:5000/api';

const qs = (warehouseId) => warehouseId ? `?warehouse_id=${warehouseId}` : '';

export const getAudits = async (warehouseId) => {
  const sep = warehouseId ? `?warehouse_id=${warehouseId}&` : '?';
  const response = await fetch(`${API_BASE}/transactions${sep}type=AUDIT`);
  return response.json();
};

export const getProductBySku = async (sku, warehouseId) => {
  const response = await fetch(`${API_BASE}/products${qs(warehouseId)}`);
  const products = await response.json();
  return products.find(p => p.sku === sku);
};

export const getProducts = async (warehouseId) => {
  const response = await fetch(`${API_BASE}/products${qs(warehouseId)}`);
  return response.json();
};

export const saveAuditDraft = async (auditData) => {
  const response = await fetch(`${API_BASE}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...auditData,
      type: 'AUDIT_DRAFT',
      reference: `DRAFT_${Date.now()}`,
    }),
  });
  return response.json();
};

export const completeAudit = async (auditData) => {
  const response = await fetch(`${API_BASE}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...auditData,
      type: 'AUDIT',
      reference: `AUDIT_${Date.now()}`,
    }),
  });
  return response.json();
};

export const updateProductStock = async (productId, stockCount, warehouseId) => {
  const response = await fetch(`${API_BASE}/products/${productId}/stock`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stock_count: stockCount, warehouse_id: warehouseId }),
  });
  return response.json();
};

export const getProductHistory = async (warehouseId) => {
  const response = await fetch(`${API_BASE}/transactions${qs(warehouseId)}`);
  return response.json();
};
