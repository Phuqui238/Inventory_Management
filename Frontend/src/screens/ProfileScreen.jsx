import React, { useState, useRef } from 'react';
import ProfileBanner    from '../components/profile/ProfileBanner';
import AccountSettings  from '../components/profile/AccountSettings';
import ActivityLog      from '../components/profile/ActivityLog';

/* ─── Shared Toast ───────────────────────────────────────── */
const Toast = ({ toast, onClose }) => {
  if (!toast) return null;
  const styles = { success: 'bg-green-600', error: 'bg-red-600', info: 'bg-[#1E56A0]' };
  return (
    <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl animate-in slide-in-from-top-2 duration-300 ${styles[toast.type] || styles.info} text-white`}>
      <span className="material-symbols-outlined text-[18px]">
        {toast.type === 'error' ? 'error' : toast.type === 'success' ? 'check_circle' : 'info'}
      </span>
      <span className="font-semibold text-sm">{toast.message}</span>
      <button onClick={onClose} className="ml-1 opacity-70 hover:opacity-100">
        <span className="material-symbols-outlined text-[15px]">close</span>
      </button>
    </div>
  );
};

const ProfileScreen = () => {
  const formRef    = useRef(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = (message, type = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  };

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10 animate-in fade-in duration-300">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <ProfileBanner onEditClick={scrollToForm} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div ref={formRef} className="lg:col-span-2">
          <AccountSettings onToast={showToast} />
        </div>
        <div className="lg:col-span-1">
          <ActivityLog />
        </div>
      </div>
    </div>
  );
};

export default ProfileScreen;
