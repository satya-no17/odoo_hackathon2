import { pool } from '../config/db.js';

/**
 * Creates a notification in the database for a user.
 * 
 * @param {string} userId - UUID of the user to notify
 * @param {string} type - Notification type, e.g. 'asset_assigned', 'maintenance_approved', 'booking_reminder', 'overdue_allocation'
 * @param {string} title - Heading of notification
 * @param {string} message - Content body
 * @param {string|null} relatedEntityType - Entity table name/concept (e.g., 'asset', 'booking', 'maintenance_request')
 * @param {string|null} relatedEntityId - UUID of the related entity record
 */
export const createNotification = async (userId, type, title, message, relatedEntityType = null, relatedEntityId = null) => {
    try {
        const queryText = `
            INSERT INTO notifications (user_id, type, title, message, related_entity_type, related_entity_id)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id
        `;
        const values = [userId, type, title, message, relatedEntityType, relatedEntityId];
        const res = await pool.query(queryText, values);
        return res.rows[0];
    } catch (error) {
        console.error('Failed to create notification:', error.message);
    }
};
