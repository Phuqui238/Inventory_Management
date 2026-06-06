import React, { useState, useEffect, useRef } from 'react';
import { getNotifications, markAsRead, deleteNotification, clearAllNotifications,markAllAsRead } from '../../api/notificationApi';

const NotificationDropdown = ({ userId, isOpen, onClose }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  // Fetch thông báo khi mở dropdown
  useEffect(() => {
    if (isOpen && userId) {
      fetchNotifications();
    }
  }, [isOpen, userId]);

  // Fetch thông báo
  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const data = await getNotifications(userId);
      setNotifications(data);
      // Tính số thông báo chưa đọc
      const unread = data.filter(n => !n.is_read).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle click outside dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen, onClose]);

  // Đánh dấu thông báo là đã đọc
  const handleMarkAsRead = async (notificationId) => {
    try {
      await markAsRead(notificationId);
      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Xóa thông báo
  const handleDeleteNotification = async (notificationId) => {
    try {
      await deleteNotification(notificationId);
      const deleted = notifications.find(n => n.id === notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      if (deleted && !deleted.is_read) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  // Đánh dấu tất cả là đã đọc
  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead(userId);
      setNotifications(prev =>
        prev.map(n => ({ ...n, is_read: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  // Xóa tất cả thông báo
  const handleClearAll = async () => {
    if (window.confirm('Bạn có chắc muốn xóa tất cả thông báo?')) {
      try {
        await clearAllNotifications(userId);
        setNotifications([]);
        setUnreadCount(0);
      } catch (error) {
        console.error('Error clearing all notifications:', error);
      }
    }
  };

  // Định dạng thời gian
  const formatTime = (createdAt) => {
    const now = new Date();
    const time = new Date(createdAt);
    const diff = now - time;

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Vừa xong';
    if (minutes < 60) return `${minutes}m trước`;
    if (hours < 24) return `${hours}h trước`;
    if (days < 7) return `${days}d trước`;
    return time.toLocaleDateString('vi-VN');
  };

  // Map icon theo loại thông báo
  const getNotificationIcon = (type) => {
    const icons = {
      'AUDIT': 'check_circle',
      'TRANSFER': 'compare_arrows',
      'TRANSFER_ORDER': 'local_shipping',
      'LOW_STOCK': 'warning',
      'SYSTEM': 'info',
      'INBOUND': 'file_download',
      'OUTBOUND': 'file_upload',
      'ADJUSTMENT': 'edit',
      'PRODUCT_CREATED': 'add_circle'
    };
    return icons[type] || 'notifications';
  };

  // Map màu theo loại thông báo
  const getNotificationColor = (type) => {
    const colors = {
      'AUDIT': 'bg-green-50 border-l-4 border-green-400',
      'TRANSFER': 'bg-blue-50 border-l-4 border-blue-400',
      'TRANSFER_ORDER': 'bg-indigo-50 border-l-4 border-indigo-400',
      'LOW_STOCK': 'bg-yellow-50 border-l-4 border-yellow-400',
      'SYSTEM': 'bg-slate-50 border-l-4 border-slate-400',
      'INBOUND': 'bg-cyan-50 border-l-4 border-cyan-400',
      'OUTBOUND': 'bg-orange-50 border-l-4 border-orange-400',
      'ADJUSTMENT': 'bg-purple-50 border-l-4 border-purple-400',
      'PRODUCT_CREATED': 'bg-emerald-50 border-l-4 border-emerald-400'
    };
    return colors[type] || 'bg-slate-50 border-l-4 border-slate-400';
  };

  if (!isOpen) return null;

  return (
    <div
      ref={dropdownRef}
      className="absolute top-16 right-0 w-96 bg-white rounded-lg shadow-xl border border-slate-200 z-50"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-slate-900">Thông báo</h3>
          {unreadCount > 0 && (
            <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <span className="material-symbols-outlined text-slate-400">close</span>
        </button>
      </div>

      {/* Content */}
      <div className="max-h-96 overflow-y-auto">
        {loading ? (
          <div className="p-8 text-center text-slate-500">
            <div className="animate-spin mb-2">
              <span className="material-symbols-outlined">refresh</span>
            </div>
            Đang tải...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <span className="material-symbols-outlined text-4xl mb-2 block">notifications_none</span>
            Không có thông báo nào
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 hover:bg-slate-50 transition-colors cursor-pointer ${
                  notification.is_read ? '' : 'bg-blue-50'
                } ${getNotificationColor(notification.type)}`}
                onClick={() => !notification.is_read && handleMarkAsRead(notification.id)}
              >
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className="flex-shrink-0 mt-1">
                    <span className="material-symbols-outlined text-slate-600">
                      {getNotificationIcon(notification.type)}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {notification.title}
                      </p>
                      {!notification.is_read && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5"></div>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                      {notification.message}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-xs text-slate-500">
                        {formatTime(notification.created_at)}
                      </p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNotification(notification.id);
                        }}
                        className="p-1 hover:bg-slate-200 rounded transition-colors"
                      >
                        <span className="material-symbols-outlined text-xs text-slate-500">close</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="flex items-center justify-between p-3 border-t border-slate-200 bg-slate-50">
          <button
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:text-slate-400 transition-colors"
          >
            Đánh dấu tất cả đã đọc
          </button>
          <button
            onClick={handleClearAll}
            className="text-xs font-semibold text-red-600 hover:text-red-700 transition-colors"
          >
            Xóa tất cả
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
