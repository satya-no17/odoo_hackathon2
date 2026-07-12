import cron from 'node-cron';
import { pool } from '../config/db.js';
import { createNotification } from './notify.js';

// Hourly Check for Overdue items and Upcoming Booking reminders
const runOverdueCheck = async () => {
    console.log('Running hourly overdue and reminder checks...');
    try {
        // 1. Overdue Allocations: expected_return_date < CURRENT_DATE and status is 'active'
        const overdueAllocationsRes = await pool.query(`
            SELECT a.id, a.employee_id, a.asset_id, ast.name as asset_name, a.expected_return_date
            FROM asset_allocations a
            JOIN assets ast ON a.asset_id = ast.id
            WHERE a.expected_return_date < CURRENT_DATE AND a.status = 'active'
        `);

        for (const alloc of overdueAllocationsRes.rows) {
            if (alloc.employee_id) {
                await createNotification(
                    alloc.employee_id,
                    'overdue_allocation',
                    'Overdue Asset Allocation Reminder',
                    `The asset "${alloc.asset_name}" was expected to be returned by ${alloc.expected_return_date}. Please return it or contact the manager.`,
                    'asset',
                    alloc.asset_id
                );
            }
        }

        // 2. Booking Reminders: upcoming bookings starting in the next 1 hour
        const upcomingBookingsRes = await pool.query(`
            SELECT b.id, b.booked_by, b.start_time, ast.name as asset_name
            FROM resource_bookings b
            JOIN assets ast ON b.asset_id = ast.id
            WHERE b.status = 'upcoming' 
              AND b.start_time > NOW() 
              AND b.start_time <= NOW() + INTERVAL '1 hour'
        `);

        for (const booking of upcomingBookingsRes.rows) {
            await createNotification(
                booking.booked_by,
                'booking_reminder',
                'Upcoming Booking Reminder',
                `Reminder: Your booking for "${booking.asset_name}" starts at ${booking.start_time}.`,
                'booking',
                booking.id
            );
        }

        // 3. Overdue Maintenance: pending or in_progress maintenance requests older than 48 hours
        const overdueMaintenanceRes = await pool.query(`
            SELECT m.id, m.raised_by, ast.name as asset_name, m.priority, m.status
            FROM maintenance_requests m
            JOIN assets ast ON m.asset_id = ast.id
            WHERE m.status IN ('pending', 'approved', 'technician_assigned', 'in_progress')
              AND m.created_at < NOW() - INTERVAL '2 days'
        `);

        for (const maint of overdueMaintenanceRes.rows) {
            await createNotification(
                maint.raised_by,
                'overdue_maintenance',
                'Unresolved Maintenance Request Alert',
                `Your ${maint.priority} priority maintenance request for "${maint.asset_name}" is currently in "${maint.status}" status for more than 48 hours.`,
                'maintenance_request',
                maint.id
            );
        }

    } catch (error) {
        console.error('Error running overdue check job:', error.message);
    }
};

// Expose initialize function that registers the cron job
export const initOverdueCheckJob = () => {
    // Run once at startup, then every hour
    runOverdueCheck();
    cron.schedule('0 * * * *', runOverdueCheck);
    console.log('Cron Job: Overdue Check Scheduled hourly.');
};
