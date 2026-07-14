const { Allocation, Asset, Client, User, Category } = require('../models');
const { Op } = require('sequelize');

// Allocate an Asset (Checkout)
exports.allocateAsset = async (req, res) => {
  try {
    const { assetId, clientId, handoverDate, expectedReturnDate, handoverCondition, notes, rentalPrice, safetyDeposit, monthsPaid } = req.body;

    // Validate asset exists and is available
    const asset = await Asset.findByPk(assetId);
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }

    if (asset.currentStatus !== 'Available') {
      return res.status(400).json({ message: `Asset is not available for leasing. Current status: ${asset.currentStatus}` });
    }

    // Validate client exists
    const client = await Client.findByPk(clientId);
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    // Create allocation
    const allocation = await Allocation.create({
      assetId,
      clientId,
      handoverDate: handoverDate || new Date(),
      expectedReturnDate: expectedReturnDate || null,
      handoverCondition: handoverCondition || 'Excellent',
      notes,
      allocatedBy: req.user.id,
      rentalPrice: rentalPrice !== undefined && rentalPrice !== '' ? parseFloat(rentalPrice) : asset.rentalPrice,
      safetyDeposit: safetyDeposit !== undefined && safetyDeposit !== '' ? parseFloat(safetyDeposit) : asset.safetyDeposit,
      monthsPaid: monthsPaid !== undefined && monthsPaid !== '' ? parseInt(monthsPaid) : 0,
    });

    // Update asset status to Leased
    await asset.update({ currentStatus: 'Leased' });

    const fullyLoaded = await Allocation.findByPk(allocation.id, {
      include: [
        { model: Asset, as: 'asset' },
        { model: Client, as: 'client' },
      ],
    });

    return res.status(201).json(fullyLoaded);
  } catch (error) {
    console.error('Allocate asset error:', error);
    if (error.name === 'SequelizeForeignKeyConstraintError' && error.index === 'allocations_allocated_by_fkey') {
      return res.status(401).json({ 
        message: 'Your current login session belongs to a user ID that no longer exists in the database (usually due to a database reset or reseed). Please sign out of the application and log back in to refresh your token.' 
      });
    }
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({ 
        message: 'Database relationship error. Please verify that the client and asset IDs exist.' 
      });
    }
    return res.status(500).json({ 
      message: 'Error allocating asset', 
      error: error.message,
      stack: error.stack 
    });
  }
};

// Return an Asset
exports.returnAsset = async (req, res) => {
  try {
    const { id } = req.params; // allocation ID
    const { returnCondition, notes } = req.body;

    const allocation = await Allocation.findByPk(id, {
      include: [{ model: Asset, as: 'asset' }]
    });

    if (!allocation) {
      return res.status(404).json({ message: 'Allocation record not found' });
    }

    if (allocation.actualReturnDate) {
      return res.status(400).json({ message: 'Asset has already been returned' });
    }

    // Update allocation
    await allocation.update({
      actualReturnDate: new Date(),
      returnCondition: returnCondition || 'Excellent',
      notes: notes ? `${allocation.notes || ''}\nReturn Notes: ${notes}` : allocation.notes,
    });

    const asset = allocation.asset;
    let nextStatus = 'Available';

    if (returnCondition === 'Damaged') {
      nextStatus = 'In Repair';

      // Auto-create a Pending repair maintenance log so it appears on Maintenance page
      const { MaintenanceLog } = require('../models');
      await MaintenanceLog.create({
        assetId: asset.id,
        actionType: 'Repair',
        details: `Asset returned in Damaged condition. ${notes ? 'Return notes: ' + notes : 'Needs inspection and repair before next lease.'}`,
        cost: 0.00,
        status: 'Pending',
        date: new Date(),
        loggedBy: req.user.id,
      });
    }

    await asset.update({ currentStatus: nextStatus });

    const updated = await Allocation.findByPk(id, {
      include: [
        { model: Asset, as: 'asset' },
        { model: Client, as: 'client' },
      ],
    });

    return res.status(200).json(updated);
  } catch (error) {
    console.error('Return asset error:', error);
    return res.status(500).json({ message: 'Error returning asset' });
  }
};


// Get Allocations with filters (by State/Location, Category, status)
exports.getAllocations = async (req, res) => {
  try {
    const { state, city, category, status, search, page, limit, all } = req.query;

    const allocationWhere = {};
    const clientWhere = {};
    const assetWhere = {};

    // Filter by return status
    if (status === 'Active') {
      allocationWhere.actualReturnDate = null;
    } else if (status === 'Returned') {
      allocationWhere.actualReturnDate = { [Op.ne]: null };
    } else if (status === 'Overdue') {
      allocationWhere.actualReturnDate = null;
      allocationWhere.expectedReturnDate = { [Op.lt]: new Date() };
    }

    // Filter by client address state/city
    if (state && state !== 'All') {
      clientWhere.state = state;
    }
    if (city && city !== 'All') {
      clientWhere.city = city;
    }

    // Filter by asset category
    if (category && category !== 'All') {
      assetWhere.category = category;
    }

    // Search across client (name, email, phone) AND asset (brand, model, serialNumber)
    if (search) {
      allocationWhere[Op.or] = [
        { '$client.name$':         { [Op.iLike]: `%${search}%` } },
        { '$client.email$':        { [Op.iLike]: `%${search}%` } },
        { '$client.phone$':        { [Op.iLike]: `%${search}%` } },
        { '$asset.brand$':         { [Op.iLike]: `%${search}%` } },
        { '$asset.model$':         { [Op.iLike]: `%${search}%` } },
        { '$asset.serial_number$': { [Op.iLike]: `%${search}%` } },
      ];
    }

    const isPaginated = (page !== undefined || limit !== undefined) && all !== 'true';

    const queryOptions = {
      where: allocationWhere,
      include: [
        {
          model: Asset,
          as: 'asset',
          where: Object.keys(assetWhere).length > 0 ? assetWhere : undefined,
          required: Object.keys(assetWhere).length > 0,
          include: [{ model: Category, as: 'category', attributes: ['id', 'name'] }],
        },
        {
          model: Client,
          as: 'client',
          where: Object.keys(clientWhere).length > 0 ? clientWhere : undefined,
          required: Object.keys(clientWhere).length > 0,
        },
        {
          model: User,
          as: 'allocator',
          attributes: ['id', 'name', 'email'],
          required: false,
        },
      ],
      order: [['createdAt', 'DESC']],
      subQuery: false,
    };

    if (isPaginated) {
      const pageNum = page ? parseInt(page) : 1;
      const limitNum = limit ? parseInt(limit) : 8;
      const offsetNum = (pageNum - 1) * limitNum;

      queryOptions.limit = limitNum;
      queryOptions.offset = offsetNum;
      queryOptions.distinct = true;

      const { count, rows } = await Allocation.findAndCountAll(queryOptions);

      return res.status(200).json({
        success: true,
        data: rows,
        pagination: {
          totalItems: count,
          totalPages: Math.ceil(count / limitNum),
          currentPage: pageNum,
          limit: limitNum,
        }
      });
    } else {
      const allocations = await Allocation.findAll(queryOptions);
      return res.status(200).json(allocations);
    }
  } catch (error) {
    console.error('Fetch allocations error:', error);
    return res.status(500).json({ message: 'Error fetching allocations' });
  }
};


// Update an Allocation (pricing / payments / expected return)
exports.updateAllocation = async (req, res) => {
  try {
    const { id } = req.params;
    const { expectedReturnDate, notes, rentalPrice, safetyDeposit, monthsPaid, actualReturnDate, handoverCondition, returnCondition } = req.body;

    const allocation = await Allocation.findByPk(id);
    if (!allocation) {
      return res.status(404).json({ message: 'Allocation record not found' });
    }

    await allocation.update({
      expectedReturnDate: expectedReturnDate !== undefined ? (expectedReturnDate || null) : allocation.expectedReturnDate,
      notes: notes !== undefined ? notes : allocation.notes,
      rentalPrice: rentalPrice !== undefined ? (rentalPrice !== '' ? parseFloat(rentalPrice) : null) : allocation.rentalPrice,
      safetyDeposit: safetyDeposit !== undefined ? (safetyDeposit !== '' ? parseFloat(safetyDeposit) : null) : allocation.safetyDeposit,
      monthsPaid: monthsPaid !== undefined ? (monthsPaid !== '' ? parseInt(monthsPaid) : 0) : allocation.monthsPaid,
      actualReturnDate: actualReturnDate !== undefined ? (actualReturnDate || null) : allocation.actualReturnDate,
      handoverCondition: handoverCondition || allocation.handoverCondition,
      returnCondition: returnCondition !== undefined ? returnCondition : allocation.returnCondition,
    });

    const fullyLoaded = await Allocation.findByPk(id, {
      include: [
        { model: Asset, as: 'asset' },
        { model: Client, as: 'client' },
      ],
    });

    return res.status(200).json(fullyLoaded);
  } catch (error) {
    console.error('Update allocation error:', error);
    return res.status(500).json({ message: 'Error updating allocation' });
  }
};

// Delete an Allocation record
exports.deleteAllocation = async (req, res) => {
  try {
    const { id } = req.params;
    const allocation = await Allocation.findByPk(id, {
      include: [{ model: Asset, as: 'asset' }],
    });
    if (!allocation) {
      return res.status(404).json({ message: 'Allocation record not found' });
    }

    // If the lease was still active, free up the asset
    if (!allocation.actualReturnDate && allocation.asset) {
      await allocation.asset.update({ currentStatus: 'Available' });
    }

    await allocation.destroy();

    return res.status(200).json({ message: 'Allocation deleted successfully' });
  } catch (error) {
    console.error('Delete allocation error:', error);
    return res.status(500).json({ message: 'Error deleting allocation' });
  }
};
