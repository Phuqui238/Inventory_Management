import React, { useState, useEffect, useCallback } from 'react';
import ReportFilters from '../components/reports/ReportFilters';
import ReportTable   from '../components/reports/ReportTable';
import ReportSummary from '../components/reports/ReportSummary';
import { useWarehouse } from '../contexts/WarehouseContext';

const API = 'http://localhost:5000/api';

const today      = new Date().toISOString().split('T')[0];
const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  .toISOString().split('T')[0];

const ReportsScreen = () => {
  const { currentWarehouse, warehouses } = useWarehouse();

  const [filters, setFilters] = useState({
    reportType:  'inventory_value',
    warehouseId: currentWarehouse?.db_id || '',
    start:       monthStart,
    end:         today,
  });

  const [reportData,   setReportData]   = useState([]);
  const [summaryData,  setSummaryData]  = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [loadingSummary, setLoadingSummary] = useState(true);

  /* Sync warehouse khi đổi kho ở TopHeader */
  useEffect(() => {
    if (currentWarehouse?.db_id) {
      setFilters(f => ({ ...f, warehouseId: currentWarehouse.db_id }));
    }
  }, [currentWarehouse?.db_id]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        type:         filters.reportType,
        warehouse_id: filters.warehouseId,
        start:        filters.start,
        end:          filters.end,
      }).toString();
      const res  = await fetch(`${API}/reports?${q}`);
      const data = await res.json();
      setReportData(Array.isArray(data) ? data : []);
    } catch {
      setReportData([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const q   = filters.warehouseId ? `?warehouse_id=${filters.warehouseId}` : '';
      const res = await fetch(`${API}/reports/summary${q}`);
      setSummaryData(await res.json());
    } catch {
      setSummaryData(null);
    } finally {
      setLoadingSummary(false);
    }
  }, [filters.warehouseId]);

  useEffect(() => { fetchReport(); },  [fetchReport]);
  useEffect(() => { fetchSummary(); }, [fetchSummary]);

  /* Lắng nghe đổi kho */
  useEffect(() => {
    const handler = () => { fetchReport(); fetchSummary(); };
    window.addEventListener('warehouse:changed', handler);
    return () => window.removeEventListener('warehouse:changed', handler);
  }, [fetchReport, fetchSummary]);

  const exportCSV = () => {
    if (!reportData.length) return;
    const REPORT_LABELS = {
      in_out_stock:    ['SKU','Tên sản phẩm','Tồn đầu','Nhập','Xuất','Tồn cuối','Giá trị (₫)'],
      inventory_value: ['SKU','Tên sản phẩm','Danh mục','Tồn kho','Đơn giá (₫)','Giá trị (₫)'],
      low_stock:       ['SKU','Tên sản phẩm','Danh mục','Tồn kho','Tồn tối thiểu','Thiếu'],
    };
    const headers = REPORT_LABELS[filters.reportType] || [];
    const rows = reportData.map(r => {
      if (filters.reportType === 'in_out_stock')
        return [r.sku, r.name, r.open_stock, r.total_in, r.total_out, r.close_stock, r.total_value];
      if (filters.reportType === 'inventory_value')
        return [r.sku, r.name, r.category_name||'', r.stock_count, r.price, r.total_value];
      return [r.sku, r.name, r.category_name||'', r.stock_count, r.min_stock_level, Math.max(0, r.min_stock_level - r.stock_count)];
    });

    const csv = [headers, ...rows]
      .map(row => row.map(c => `"${c ?? ''}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bao_cao_${filters.reportType}_${filters.start}_${filters.end}.csv`;
    a.click();
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      <ReportFilters
        filters={filters}
        setFilters={setFilters}
        warehouses={warehouses}
        onApply={fetchReport}
        onExportCSV={exportCSV}
        onPrint={() => window.print()}
        loading={loading}
      />
      <ReportTable
        reportType={filters.reportType}
        data={reportData}
        loading={loading}
      />
      <ReportSummary
        data={summaryData}
        loading={loadingSummary}
      />
    </div>
  );
};

export default ReportsScreen;
