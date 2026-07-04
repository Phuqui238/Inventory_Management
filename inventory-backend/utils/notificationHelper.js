const db = require('../config/db');

/**
 * Tạo thông báo trong database
 * @param {number} userId - ID của user nhận thông báo
 * @param {string} title - Tiêu đề thông báo
 * @param {string} message - Nội dung thông báo
 * @param {string} type - Loại thông báo (AUDIT, TRANSFER, LOW_STOCK, SYSTEM, etc)
 * @param {string} referenceId - Reference ID (reference từ transaction, transfer, etc)
 */
const createNotification = async (userId, title, message, type = 'SYSTEM', reference = null) => {
    try {
        const query = `
            INSERT INTO notifications (user_id, title, message, type, reference, is_read, created_at)
            VALUES (?, ?, ?, ?, ?, 0, NOW())
        `;
        const [result] = await db.query(query, [userId, title, message, type, reference]);
        console.log(`Thông báo được tạo: ID=${result.insertId}, User=${userId}, Type=${type}`);
        return result.insertId;
    } catch (error) {
        console.error('Lỗi khi tạo thông báo:', error);
        throw error;
    }
};

/**
 * Lấy tất cả admin users
 */
const getAllAdminUsers = async () => {
    try {
        const query = 'SELECT id FROM users';
        const [users] = await db.query(query);
        return users;
    } catch (error) {
        console.error('Lỗi khi lấy danh sách users:', error);
        return [];
    }
};

/**
 * Tạo thông báo cho tất cả users
 */
const broadcastNotification = async (title, message, type, reference = null) => {
    try {
        const users = await getAllAdminUsers();
        for (const user of users) {
            await createNotification(user.id, title, message, type, reference);
        }
    } catch (error) {
        console.error('Lỗi khi broadcast thông báo:', error);
    }
};

/**
 * Tạo thông báo khi hoàn thành AUDIT
 */
const notifyAuditCompleted = async (reference, itemCount, discrepancies, userId = null) => {
    const title = 'Kiểm kê hoàn thành';
    const message = `Kiểm kê ${reference} với ${itemCount} sản phẩm đã hoàn thành. Chênh lệch: ${discrepancies}`;
    const type = 'AUDIT';
    
    if (userId) {
        await createNotification(userId, title, message, type, reference);
    } else {
        await broadcastNotification(title, message, type, reference);
    }
};

/**
 * Tạo thông báo khi có sản phẩm hết hàng
 */
const notifyLowStock = async (productName, currentStock, minStock, productId) => {
    const title = 'Cảnh báo tồn kho thấp';
    const message = `Sản phẩm "${productName}" chỉ còn ${currentStock} cái (tối thiểu: ${minStock})`;
    const type = 'LOW_STOCK';
    
    await broadcastNotification(title, message, type, `PRODUCT_${productId}`);
};

/**
 * Tạo thông báo khi có transfer
 */
const notifyTransferCreated = async (reference, fromWarehouse, toWarehouse, itemCount, userId = null) => {
    const title = 'Tạo phiếu chuyển kho';
    const message = `Phiếu chuyển kho ${reference} từ ${fromWarehouse} → ${toWarehouse} với ${itemCount} sản phẩm`;
    const type = 'TRANSFER';
    
    if (userId) {
        await createNotification(userId, title, message, type, reference);
    } else {
        await broadcastNotification(title, message, type, reference);
    }
};

/**
 * Tạo thông báo khi có nhập hàng
 */
const notifyInbound = async (reference, itemCount, userId = null) => {
    const title = 'Nhập hàng';
    const message = `Phiếu nhập hàng ${reference} với ${itemCount} sản phẩm`;
    const type = 'INBOUND';
    
    if (userId) {
        await createNotification(userId, title, message, type, reference);
    } else {
        await broadcastNotification(title, message, type, reference);
    }
};

/**
 * Tạo thông báo khi có xuất hàng
 */
const notifyOutbound = async (reference, itemCount, userId = null) => {
    const title = 'Xuất hàng';
    const message = `Phiếu xuất hàng ${reference} với ${itemCount} sản phẩm`;
    const type = 'OUTBOUND';
    
    if (userId) {
        await createNotification(userId, title, message, type, reference);
    } else {
        await broadcastNotification(title, message, type, reference);
    }
};

/**
 * Tạo thông báo khi điều chỉnh tồn kho
 */
const notifyAdjustment = async (reference, adjustments, userId = null) => {
    const title = 'Điều chỉnh tồn kho';
    const message = `Điều chỉnh tồn kho ${reference} với ${adjustments} mục`;
    const type = 'ADJUSTMENT';
    
    if (userId) {
        await createNotification(userId, title, message, type, reference);
    } else {
        await broadcastNotification(title, message, type, reference);
    }
};

/**
 * Tạo thông báo khi thêm sản phẩm mới
 */
const notifyProductCreated = async (productName, productSku, userId = null) => {
    const title = 'Sản phẩm mới được thêm';
    const message = `Sản phẩm "${productName}" (SKU: ${productSku}) đã được thêm vào hệ thống`;
    const type = 'PRODUCT_CREATED';
    
    if (userId) {
        await createNotification(userId, title, message, type, `PRODUCT_${productSku}`);
    } else {
        await broadcastNotification(title, message, type, `PRODUCT_${productSku}`);
    }
};

/**
 * Tạo thông báo khi tạo đơn vận chuyển
 */
const notifyTransferOrder = async (transferCode, fromWarehouse, toWarehouse, itemCount, userId = null) => {
    const title = 'Đơn vận chuyển mới';
    const message = `Đơn vận chuyển ${transferCode} từ ${fromWarehouse} → ${toWarehouse} với ${itemCount} mục được tạo`;
    const type = 'TRANSFER_ORDER';

    if (userId) {
        await createNotification(userId, title, message, type, transferCode);
    } else {
        await broadcastNotification(title, message, type, transferCode);
    }
};

/**
 * Tạo thông báo khi bắt đầu điều chuyển (IN_TRANSIT) — tồn kho nguồn đã bị trừ
 */
const notifyTransferStarted = async (transferCode, fromWarehouse, toWarehouse, totalQty, userId = null) => {
    const title = 'Bắt đầu vận chuyển';
    const message = `Đơn ${transferCode}: ${totalQty} sản phẩm đã xuất khỏi ${fromWarehouse}, đang trên đường đến ${toWarehouse}`;
    const type = 'TRANSFER';
    if (userId) {
        await createNotification(userId, title, message, type, transferCode);
    } else {
        await broadcastNotification(title, message, type, transferCode);
    }
};

/**
 * Tạo thông báo khi hoàn tất điều chuyển (COMPLETED) — tồn kho đích đã được cộng
 */
const notifyTransferCompleted = async (transferCode, fromWarehouse, toWarehouse, totalQty, userId = null) => {
    const title = 'Hàng đã đến kho đích';
    const message = `Đơn ${transferCode}: ${totalQty} sản phẩm từ ${fromWarehouse} đã nhận tại ${toWarehouse} và được cập nhật vào tồn kho`;
    const type = 'TRANSFER';
    if (userId) {
        await createNotification(userId, title, message, type, transferCode);
    } else {
        await broadcastNotification(title, message, type, transferCode);
    }
};

/**
 * Tạo thông báo khi hủy điều chuyển — tồn kho nguồn đã được hoàn lại
 */
const notifyTransferCancelled = async (transferCode, fromWarehouse, totalQty, userId = null) => {
    const title = 'Điều chuyển bị hủy';
    const message = `Đơn ${transferCode} đã hủy. ${totalQty} sản phẩm đã được hoàn lại tồn kho tại ${fromWarehouse}`;
    const type = 'TRANSFER';
    if (userId) {
        await createNotification(userId, title, message, type, transferCode);
    } else {
        await broadcastNotification(title, message, type, transferCode);
    }
};

module.exports = {
    createNotification,
    getAllAdminUsers,
    broadcastNotification,
    notifyAuditCompleted,
    notifyLowStock,
    notifyTransferCreated,
    notifyInbound,
    notifyOutbound,
    notifyAdjustment,
    notifyProductCreated,
    notifyTransferOrder,
    notifyTransferStarted,
    notifyTransferCompleted,
    notifyTransferCancelled,
};
