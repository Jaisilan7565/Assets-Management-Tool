const { sequelize, Asset, Allocation, Client, MaintenanceLog } = require('../models');
const { Op } = require('sequelize');

exports.getStats = async (req, res) => {
  try {
    // 1. Summary Counts
    const totalAssets = await Asset.count();
    const activeRentals = await Asset.count({ where: { currentStatus: 'Leased' } });
    const inRepair = await Asset.count({ where: { currentStatus: 'In Repair' } });
    const totalClients = await Client.count();

    // 2. Financial Insights & Outstanding calculations
    const allAllocations = await Allocation.findAll({
      attributes: ['id', 'rentalPrice', 'safetyDeposit', 'monthsPaid', 'handoverDate', 'actualReturnDate']
    });

    let totalRevenue = 0;
    let activeMRR = 0;
    let safetyDepositsHeld = 0;
    let totalOutstanding = 0;

    const now = new Date();

    allAllocations.forEach(alloc => {
      const price = parseFloat(alloc.rentalPrice || 0);
      const deposit = parseFloat(alloc.safetyDeposit || 0);
      const paid = parseInt(alloc.monthsPaid || 0);

      // Total collected revenue: rent * months paid
      totalRevenue += price * paid;

      if (!alloc.actualReturnDate) {
        // Active monthly recurring run rate
        activeMRR += price;
        // Total deposits currently held in reserve
        safetyDepositsHeld += deposit;

        // Calculate outstanding receivables for active leases
        const start = new Date(alloc.handoverDate);
        const monthsElapsed =
          (now.getFullYear() - start.getFullYear()) * 12 +
          (now.getMonth() - start.getMonth()) +
          1;
        const pending = Math.max(0, monthsElapsed - paid);
        totalOutstanding += pending * price;
      }
    });

    // 3. Status Distribution
    const statusCounts = await Asset.findAll({
      attributes: ['currentStatus', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['currentStatus'],
    });

    const statusMap = { Available: 0, Leased: 0, 'In Repair': 0, Retired: 0 };
    statusCounts.forEach(item => {
      statusMap[item.currentStatus] = parseInt(item.get('count'));
    });

    // 4. Overdue Allocations (Expected return date is in the past, and not yet returned)
    const overdueAllocations = await Allocation.findAll({
      where: {
        actualReturnDate: null,
        expectedReturnDate: { [Op.lt]: new Date() }
      },
      include: [
        { model: Asset, as: 'asset', attributes: ['id', 'brand', 'model', 'serialNumber', 'currentStatus'] },
        { model: Client, as: 'client', attributes: ['id', 'name', 'clientType', 'email', 'phone'] },
      ],
      order: [['expectedReturnDate', 'ASC']],
    });

    // 5. Monthly Activity (last 6 months) for chart
    const monthlyStats = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const startOfMonth = new Date(d.getFullYear(), d.getMonth(), 1);
      const endOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);

      const leaseCount = await Allocation.count({
        where: {
          handoverDate: {
            [Op.between]: [startOfMonth, endOfMonth],
          },
        },
      });

      const repairCount = await MaintenanceLog.count({
        where: {
          actionType: 'Repair',
          date: {
            [Op.between]: [startOfMonth, endOfMonth],
          },
        },
      });

      monthlyStats.push({
        month: months[d.getMonth()] + ' ' + d.getFullYear().toString().slice(-2),
        rentals: leaseCount,
        maintenance: repairCount,
      });
    }

    return res.status(200).json({
      summary: {
        totalAssets,
        activeRentals,
        inRepair,
        totalClients,
        revenue: totalRevenue,
        activeMRR,
        safetyDepositsHeld,
        totalOutstanding,
        overdueCount: overdueAllocations.length,
        utilizationRate: totalAssets > 0 ? Math.round((activeRentals / totalAssets) * 100) : 0,
      },
      statusDistribution: statusMap,
      overdueAllocations,
      monthlyStats,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return res.status(500).json({ message: 'Error compiling dashboard statistics' });
  }
};
