const API_BASE = 'http://localhost:5000/api';

// Lấy danh sách thông báo
export const getNotifications = async (userId) => {
  try {
    const response = await fetch(`${API_BASE}/notifications?user_id=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch notifications');
    return await response.json();
  } catch (error) {
    console.error('Lỗi khi lấy thông báo:', error);
    throw error;
  }
};

// Lấy số lượng thông báo chưa đọc
export const getUnreadCount = async (userId) => {
  try {
    const response = await fetch(`${API_BASE}/notifications/unread-count?user_id=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch unread count');
    const data = await response.json();
    return data.count;
  } catch (error) {
    console.error('Lỗi khi lấy số thông báo chưa đọc:', error);
    throw error;
  }
};

// Đánh dấu thông báo là đã đọc
export const markAsRead = async (notificationId) => {
  try {
    const response = await fetch(`${API_BASE}/notifications/${notificationId}/read`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    if (!response.ok) throw new Error('Failed to mark notification as read');
    return await response.json();
  } catch (error) {
    console.error('Lỗi khi đánh dấu thông báo đã đọc:', error);
    throw error;
  }
};

// Xóa thông báo
export const deleteNotification = async (notificationId) => {
  try {
    const response = await fetch(`${API_BASE}/notifications/${notificationId}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete notification');
    return await response.json();
  } catch (error) {
    console.error('Lỗi khi xóa thông báo:', error);
    throw error;
  }
};

// Xóa tất cả thông báo
export const clearAllNotifications = async (userId) => {
  try {
    const response = await fetch(`${API_BASE}/notifications/clear-all?user_id=${userId}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to clear notifications');
    return await response.json();
  } catch (error) {
    console.error('Lỗi khi xóa tất cả thông báo:', error);
    throw error;
  }
};

// Đánh dấu tất cả thông báo là đã đọc
export const markAllAsRead = async (userId) => {
  try {
    const response = await fetch(`${API_BASE}/notifications/mark-all-read?user_id=${userId}`, {
      method: 'PATCH'
    });
    if (!response.ok) throw new Error('Failed to mark all as read');
    return await response.json();
  } catch (error) {
    console.error('Lỗi khi đánh dấu tất cả thông báo đã đọc:', error);
    throw error;
  }
};
