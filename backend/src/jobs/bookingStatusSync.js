import cron from 'node-cron';
import { pool } from '../config/db.js';

const syncBookingStatuses = async () => {
    console.log('Running booking status synchronization...');
    try {
        // Begin Transaction
        await pool.query('BEGIN');

        // 1. Transition 'upcoming' to 'ongoing' if start_time <= NOW() and status is 'upcoming'
        const upcomingToOngoing = await pool.query(`
            UPDATE resource_bookings
            SET status = 'ongoing'
            WHERE status = 'upcoming' AND start_time <= NOW()
            RETURNING id, asset_id
        `);

        if (upcomingToOngoing.rowCount > 0) {
            console.log(`Booking status: Transitioned ${upcomingToOngoing.rowCount} booking(s) to 'ongoing'.`);
            
            // Also, update the assets status to 'reserved' or 'allocated' if required?
            // In the schema, asset status has a 'reserved' value:
            // CREATE TYPE asset_status AS ENUM ('available', 'allocated', 'reserved', 'under_maintenance', 'lost', 'retired', 'disposed');
            // If booking becomes ongoing, the asset is currently in use (reserved).
            // Let's update the assets table status to 'reserved' for active bookings.
            const assetIds = upcomingToOngoing.rows.map(r => r.asset_id);
            await pool.query(`
                UPDATE assets
                SET status = 'reserved'
                WHERE id = ANY($1) AND status = 'available'
            `, [assetIds]);
        }

        // 2. Transition 'ongoing' to 'completed' if end_time <= NOW() and status is 'ongoing'
        const ongoingToCompleted = await pool.query(`
            UPDATE resource_bookings
            SET status = 'completed'
            WHERE status = 'ongoing' AND end_time <= NOW()
            RETURNING id, asset_id
        `);

        if (ongoingToCompleted.rowCount > 0) {
            console.log(`Booking status: Completed ${ongoingToCompleted.rowCount} booking(s).`);
            
            // Revert asset status back to 'available' if there is no other ongoing booking or active allocation.
            const assetIds = ongoingToCompleted.rows.map(r => r.asset_id);
            for (const assetId of assetIds) {
                // Check if there are other ongoing bookings for this asset
                const activeBooking = await pool.query(`
                    SELECT id FROM resource_bookings 
                    WHERE asset_id = $1 AND status = 'ongoing'
                `, [assetId]);
                
                // Check if there are active allocations for this asset
                const activeAlloc = await pool.query(`
                    SELECT id FROM asset_allocations 
                    WHERE asset_id = $1 AND status = 'active'
                `, [assetId]);

                if (activeBooking.rowCount === 0 && activeAlloc.rowCount === 0) {
                    await pool.query(`
                        UPDATE assets
                        SET status = 'available'
                        WHERE id = $1 AND status = 'reserved'
                    `, [assetId]);
                }
            }
        }

        await pool.query('COMMIT');
    } catch (error) {
        await pool.query('ROLLBACK');
        console.error('Error running booking status sync job:', error.message);
    }
};

// Expose initialize function that registers the cron job
export const initBookingStatusSyncJob = () => {
    // Run once at startup, then every 5 minutes
    syncBookingStatuses();
    cron.schedule('*/5 * * * *', syncBookingStatuses);
    console.log('Cron Job: Booking status sync scheduled every 5 minutes.');
};
