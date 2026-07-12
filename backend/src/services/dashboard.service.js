import {
  getAssetsAvailableCount,
  getAssetsAllocatedCount,
  getMaintenanceTodayCount,
  getActiveBookingsCount,
  getPendingTransfersCount,
  getUpcomingReturnsCount,
  getOverdueReturns,
  getOverdueBookings,
  getOverdueMaintenance,
} from '../queries/dashboard.queries.js'


// Turns a role into the { departmentId, userId } scope the queries expect.
// admin / asset_manager -> org-wide (both null)
// department_head       -> everything in their department
// employee               -> only things tied to them personally
export const resolveScope = ({ role, userId, departmentId }) => {
  if (role === 'admin' || role === 'asset_manager') {
    return { departmentId: null, userId: null }
  }
  if (role === 'department_head') {
    return { departmentId: departmentId || null, userId: null }
  }
  // employee (default/fallback)
  return { departmentId: null, userId: userId || null }
}

export const getDashboardKpis = async (rawScope) => {
  const scope = resolveScope(rawScope)

  const [
    assetsAvailable,
    assetsAllocated,
    maintenanceToday,
    activeBookings,
    pendingTransfers,
    upcomingReturns,
  ] = await Promise.all([
    getAssetsAvailableCount(),
    getAssetsAllocatedCount(scope),
    getMaintenanceTodayCount(scope),
    getActiveBookingsCount(scope),
    getPendingTransfersCount(scope),
    getUpcomingReturnsCount(scope),
  ])

  return {
    assetsAvailable,
    assetsAllocated,
    maintenanceToday,
    activeBookings,
    pendingTransfers,
    upcomingReturns,
  }
}

export const getDashboardOverdue = async (rawScope) => {
  const scope = resolveScope(rawScope)

  const [overdueReturns, overdueBookings, overdueMaintenance] = await Promise.all([
    getOverdueReturns(scope),
    getOverdueBookings(scope),
    getOverdueMaintenance(scope),
  ])

  return { overdueReturns, overdueBookings, overdueMaintenance }
}