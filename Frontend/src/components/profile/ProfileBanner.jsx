import React, { useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext';

const ProfileBanner = ({ onEditClick }) => {
  const { user } = useContext(AuthContext);
  if (!user) return null;

  const nameParts  = user.full_name?.split(' ') || ['U'];
  const initial    = nameParts[nameParts.length - 1]?.charAt(0).toUpperCase() || 'U';
  const roleLabel  = user.role === 'ADMIN' ? 'Quản trị viên' : 'Nhân viên';

  const avatarColors = [
    'from-blue-500 to-blue-700',
    'from-indigo-500 to-indigo-700',
    'from-emerald-500 to-emerald-700',
    'from-rose-500 to-rose-700',
    'from-amber-500 to-amber-600',
  ];
  const avatarGradient = avatarColors[user.id % avatarColors.length];

  return (
    <section className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      {/* Banner */}
      <div className="h-36 bg-gradient-to-r from-[#1E56A0] to-[#003E80] relative">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)', backgroundSize: '40px 40px' }}
        />
      </div>

      {/* Avatar + info row */}
      <div className="pt-0 pb-5 px-8 flex flex-col md:flex-row justify-between items-end gap-4">
        {/* Avatar */}
        <div className="flex items-end gap-5 -mt-12">
          <div className="relative flex-shrink-0">
            <div className={`w-24 h-24 rounded-2xl border-4 border-white shadow-lg bg-gradient-to-br ${avatarGradient} flex items-center justify-center`}>
              <span className="text-3xl font-black text-white">{initial}</span>
            </div>
          </div>

          {/* Name + role */}
          <div className="mb-1">
            <h2 className="text-xl font-bold text-slate-900 font-manrope leading-tight">{user.full_name}</h2>
            <p className="text-sm text-slate-500 font-medium mt-0.5">
              {roleLabel}
              <span className="mx-2 text-slate-300">•</span>
              <span className="font-mono text-xs">@{user.username}</span>
            </p>
          </div>
        </div>

        {/* Meta + Edit button */}
        <div className="flex flex-col md:flex-row items-end md:items-center gap-4 pb-1">
          <div className="flex gap-6">
            <div className="text-right">
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Mã nhân viên</p>
              <p className="text-sm font-bold text-slate-700">ID-{user.id}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Email</p>
              <p className="text-sm font-bold text-slate-700 max-w-[200px] truncate">{user.email || 'Chưa cập nhật'}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Trạng thái</p>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                user.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'ACTIVE' ? 'bg-green-500' : 'bg-red-500'}`} />
                {user.status || 'ACTIVE'}
              </span>
            </div>
          </div>

          <button
            onClick={onEditClick}
            className="flex items-center gap-2 px-4 py-2 bg-[#1E56A0] text-white rounded-xl text-sm font-bold hover:bg-blue-800 transition-all active:scale-95 shadow-md shadow-blue-100 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[17px]">edit</span>
            Chỉnh sửa hồ sơ
          </button>
        </div>
      </div>
    </section>
  );
};

export default ProfileBanner;
