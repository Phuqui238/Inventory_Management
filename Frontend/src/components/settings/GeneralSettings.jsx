import React, { useState } from 'react';
import { useSettings } from '../../contexts/SettingsContext';

const accentColors = [
  { id: 'blue',   label: 'Xanh dương', bg: 'bg-[#1E56A0]', ring: 'ring-[#1E56A0]' },
  { id: 'indigo', label: 'Tím',        bg: 'bg-indigo-600', ring: 'ring-indigo-600' },
  { id: 'green',  label: 'Xanh lá',   bg: 'bg-emerald-600', ring: 'ring-emerald-600' },
  { id: 'rose',   label: 'Hồng đỏ',   bg: 'bg-rose-600',   ring: 'ring-rose-600'   },
  { id: 'amber',  label: 'Vàng',       bg: 'bg-amber-500',  ring: 'ring-amber-500'  },
];

/* ─── Sub-components ─────────────────────────────────────────── */
const ToggleSwitch = ({ checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none ${
      checked ? 'bg-[#1E56A0]' : 'bg-slate-200'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

const SectionCard = ({ title, description, icon, children }) => (
  <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
    <div className="px-6 py-4 border-b border-slate-50 flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
        <span className="material-symbols-outlined text-[18px] text-[#1E56A0]">{icon}</span>
      </div>
      <div>
        <h3 className="font-bold text-slate-800 text-sm">{title}</h3>
        {description && <p className="text-xs text-slate-400 mt-0.5">{description}</p>}
      </div>
    </div>
    <div className="divide-y divide-slate-50">{children}</div>
  </div>
);

const SettingRow = ({ label, hint, children, liveTag }) => (
  <div className="px-6 py-4 flex items-center justify-between gap-4">
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        {liveTag && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-green-50 text-green-600 border border-green-100">
            LIVE
          </span>
        )}
      </div>
      {hint && <p className="text-xs text-slate-400 mt-0.5">{hint}</p>}
    </div>
    <div className="flex-shrink-0">{children}</div>
  </div>
);

const SelectInput = ({ value, onChange, options }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 bg-white outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer"
  >
    {options.map((opt) => (
      <option key={opt.value} value={opt.value}>{opt.label}</option>
    ))}
  </select>
);

/* ─── Confirm reset modal ────────────────────────────────────── */
const ResetModal = ({ onConfirm, onCancel }) => (
  <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-[20px] text-orange-500">restart_alt</span>
        </div>
        <div>
          <h3 className="font-bold text-slate-800">Đặt lại mặc định?</h3>
          <p className="text-slate-500 text-sm mt-1">Tất cả cài đặt giao diện sẽ về giá trị ban đầu và không thể hoàn tác.</p>
        </div>
      </div>
      <div className="flex gap-3 mt-5">
        <button
          onClick={onCancel}
          className="flex-1 py-2.5 border border-slate-200 rounded-xl font-semibold text-sm text-slate-600 hover:bg-slate-50 transition-colors"
        >
          Hủy
        </button>
        <button
          onClick={onConfirm}
          className="flex-1 py-2.5 bg-orange-500 text-white rounded-xl font-bold text-sm hover:bg-orange-600 transition-colors active:scale-95"
        >
          Đặt lại
        </button>
      </div>
    </div>
  </div>
);

/* ─── Main component ─────────────────────────────────────────── */
const GeneralSettings = () => {
  const { settings, hasUnsaved, updateSetting, saveSettings, resetSettings } = useSettings();
  const [saved, setSaved] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  const handleSave = () => {
    saveSettings();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleReset = () => setShowResetModal(true);

  const handleConfirmReset = () => {
    resetSettings();
    setShowResetModal(false);
    setSaved(false);
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">

      {showResetModal && (
        <ResetModal onConfirm={handleConfirmReset} onCancel={() => setShowResetModal(false)} />
      )}

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-manrope">Tổng quan cài đặt</h2>
          <p className="text-slate-500 text-sm mt-1">
            Thay đổi có hiệu lực ngay — nhấn{' '}
            <span className="font-semibold text-slate-700">Lưu thay đổi</span> để giữ sau khi tải lại.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleReset}
            className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Đặt lại mặc định
          </button>
          <button
            onClick={handleSave}
            disabled={!hasUnsaved && !saved}
            className={`flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg transition-all ${
              saved
                ? 'bg-green-500 text-white'
                : hasUnsaved
                ? 'bg-[#1E56A0] text-white hover:bg-blue-800 shadow-md active:scale-95'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              {saved ? 'check_circle' : 'save'}
            </span>
            {saved ? 'Đã lưu!' : 'Lưu thay đổi'}
          </button>
        </div>
      </div>

      {/* Unsaved banner */}
      {hasUnsaved && (
        <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 animate-in slide-in-from-top-1 duration-200">
          <div className="flex items-center gap-2 text-amber-700">
            <span className="material-symbols-outlined text-[18px]">info</span>
            <span className="text-sm font-medium">Có thay đổi chưa được lưu — sẽ mất khi tải lại trang</span>
          </div>
          <button
            onClick={handleSave}
            className="text-sm font-bold text-amber-700 hover:text-amber-900 underline underline-offset-2"
          >
            Lưu ngay
          </button>
        </div>
      )}

      {/* ── Ngôn ngữ & Vùng ─────────────────────────────────── */}
      <SectionCard
        title="Ngôn ngữ & Định dạng vùng"
        description="Thiết lập ngôn ngữ hiển thị, định dạng ngày giờ và tiền tệ"
        icon="translate"
      >
        <SettingRow label="Ngôn ngữ hiển thị" hint="Ngôn ngữ dùng trong toàn bộ giao diện">
          <SelectInput
            value={settings.language}
            onChange={(v) => updateSetting('language', v)}
            options={[
              { value: 'vi', label: '🇻🇳  Tiếng Việt' },
              { value: 'en', label: '🇺🇸  English' },
            ]}
          />
        </SettingRow>
        <SettingRow label="Định dạng ngày" hint="Cách hiển thị ngày tháng trên toàn hệ thống">
          <SelectInput
            value={settings.dateFormat}
            onChange={(v) => updateSetting('dateFormat', v)}
            options={[
              { value: 'dd/mm/yyyy', label: 'DD/MM/YYYY' },
              { value: 'mm/dd/yyyy', label: 'MM/DD/YYYY' },
              { value: 'yyyy-mm-dd', label: 'YYYY-MM-DD' },
            ]}
          />
        </SettingRow>
        <SettingRow label="Đơn vị tiền tệ" hint="Ký hiệu tiền tệ mặc định cho giá trị hàng hóa">
          <SelectInput
            value={settings.currency}
            onChange={(v) => updateSetting('currency', v)}
            options={[
              { value: 'VND', label: 'VND — Việt Nam Đồng' },
              { value: 'USD', label: 'USD — US Dollar' },
              { value: 'EUR', label: 'EUR — Euro' },
            ]}
          />
        </SettingRow>
      </SectionCard>

      {/* ── Giao diện ────────────────────────────────────────── */}
      <SectionCard
        title="Giao diện"
        description="Chủ đề màu sắc, chế độ hiển thị và mật độ bố cục"
        icon="palette"
      >
        <SettingRow label="Chủ đề màu" hint="Chế độ sáng, tối hoặc theo hệ thống" liveTag>
          <div className="flex items-center gap-2">
            {[
              { id: 'light',  icon: 'light_mode',      label: 'Sáng' },
              { id: 'dark',   icon: 'dark_mode',        label: 'Tối' },
              { id: 'system', icon: 'brightness_auto',  label: 'Hệ thống' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => updateSetting('theme', t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  settings.theme === t.id
                    ? 'bg-blue-50 border-[#1E56A0] text-[#1E56A0]'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        </SettingRow>

        <SettingRow label="Màu nhấn" hint="Màu chủ đạo dùng cho nút bấm và trạng thái active" liveTag>
          <div className="flex items-center gap-2.5">
            {accentColors.map((c) => (
              <button
                key={c.id}
                onClick={() => updateSetting('accentColor', c.id)}
                title={c.label}
                className={`w-7 h-7 rounded-full ${c.bg} transition-all ${
                  settings.accentColor === c.id
                    ? `ring-2 ring-offset-2 ${c.ring} scale-110`
                    : 'opacity-70 hover:opacity-100 hover:scale-105'
                }`}
              />
            ))}
          </div>
        </SettingRow>

        <SettingRow label="Mật độ hiển thị" hint="Điều chỉnh khoảng cách giữa các phần tử giao diện" liveTag>
          <div className="flex items-center gap-2">
            {[
              { id: 'compact',     label: 'Thu gọn' },
              { id: 'normal',      label: 'Bình thường' },
              { id: 'comfortable', label: 'Rộng rãi' },
            ].map((d) => (
              <button
                key={d.id}
                onClick={() => updateSetting('density', d.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  settings.density === d.id
                    ? 'bg-blue-50 border-[#1E56A0] text-[#1E56A0]'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </SettingRow>
      </SectionCard>

      {/* ── Bố cục & Điều hướng ──────────────────────────────── */}
      <SectionCard
        title="Bố cục & Điều hướng"
        description="Tùy chỉnh các thành phần điều hướng và bố cục màn hình"
        icon="view_sidebar"
      >
        <SettingRow label="Thu gọn thanh bên mặc định" hint="Thanh menu bên trái sẽ thu lại khi mở ứng dụng">
          <ToggleSwitch
            checked={settings.sidebarCollapsed}
            onChange={(v) => updateSetting('sidebarCollapsed', v)}
          />
        </SettingRow>
        <SettingRow label="Hiển thị đường dẫn (Breadcrumb)" hint="Hiện vị trí trang hiện tại trên đầu màn hình">
          <ToggleSwitch
            checked={settings.showBreadcrumb}
            onChange={(v) => updateSetting('showBreadcrumb', v)}
          />
        </SettingRow>
        <SettingRow label="Hiệu ứng chuyển trang" hint="Bật/tắt animation khi chuyển giữa các màn hình" liveTag>
          <ToggleSwitch
            checked={settings.animationsEnabled}
            onChange={(v) => updateSetting('animationsEnabled', v)}
          />
        </SettingRow>
      </SectionCard>

      {/* ── Dữ liệu & Hiệu suất ─────────────────────────────── */}
      <SectionCard
        title="Dữ liệu & Hiệu suất"
        description="Cài đặt liên quan đến phân trang và đồng bộ dữ liệu"
        icon="sync"
      >
        <SettingRow label="Số dòng mỗi trang" hint="Số lượng mục hiển thị trong các bảng dữ liệu">
          <SelectInput
            value={settings.itemsPerPage}
            onChange={(v) => updateSetting('itemsPerPage', v)}
            options={[
              { value: '10',  label: '10 dòng' },
              { value: '20',  label: '20 dòng' },
              { value: '50',  label: '50 dòng' },
              { value: '100', label: '100 dòng' },
            ]}
          />
        </SettingRow>
        <SettingRow label="Tự động làm mới dữ liệu" hint="Tần suất tải lại dữ liệu dashboard tự động" liveTag>
          <SelectInput
            value={settings.autoRefresh}
            onChange={(v) => updateSetting('autoRefresh', v)}
            options={[
              { value: 'off', label: 'Tắt' },
              { value: '30',  label: 'Mỗi 30 giây' },
              { value: '60',  label: 'Mỗi 1 phút' },
              { value: '300', label: 'Mỗi 5 phút' },
            ]}
          />
        </SettingRow>
      </SectionCard>

      {/* ── Bottom save card ─────────────────────────────────── */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl p-5 text-white flex items-center justify-between shadow-lg shadow-blue-200">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px]">tips_and_updates</span>
          </div>
          <div>
            <p className="font-bold text-sm">
              {hasUnsaved ? 'Chưa lưu — thay đổi sẽ mất khi tải lại trang' : 'Tất cả thay đổi đã được lưu'}
            </p>
            <p className="text-blue-200 text-xs mt-0.5">
              {hasUnsaved
                ? 'Nhấn "Lưu ngay" để lưu vào bộ nhớ trình duyệt'
                : 'Cài đặt sẽ tự động áp dụng khi mở lại ứng dụng'}
            </p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={!hasUnsaved}
          className={`px-5 py-2 rounded-lg text-sm font-bold transition-all ${
            hasUnsaved
              ? 'bg-white text-[#1E56A0] hover:bg-blue-50 active:scale-95'
              : 'bg-white/20 text-white/50 cursor-not-allowed'
          }`}
        >
          {saved ? '✓ Đã lưu' : 'Lưu ngay'}
        </button>
      </div>
    </div>
  );
};

export default GeneralSettings;
