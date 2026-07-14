const { Asset, Category, AssetImage, MaintenanceLog, Allocation, Client, User } = require('../models');
const { Op } = require('sequelize');

// Create a new Asset
exports.createAsset = async (req, res) => {
  try {
    const { serialNumber, macAddress, brand, model, category, specifications, rentalPrice, safetyDeposit, currentStatus } = req.body;

    // Check unique constraints
    const existingSerial = await Asset.findOne({ where: { serialNumber } });
    if (existingSerial) {
      return res.status(400).json({ message: 'Serial number already exists' });
    }

    const existingMac = await Asset.findOne({ where: { macAddress } });
    if (existingMac) {
      return res.status(400).json({ message: 'MAC address already exists' });
    }

    // Find or create normalized Category
    let cat = await Category.findOne({ where: { name: category || 'Laptop' } });
    if (!cat) {
      cat = await Category.create({ name: category || 'Laptop' });
    }

    const asset = await Asset.create({
      serialNumber,
      macAddress,
      brand,
      model,
      categoryId: cat.id,
      specifications: typeof specifications === 'string' ? JSON.parse(specifications) : specifications || {},
      rentalPrice: rentalPrice ? parseFloat(rentalPrice) : 0.00,
      safetyDeposit: safetyDeposit ? parseFloat(safetyDeposit) : 0.00,
      currentStatus: currentStatus || 'Available',
    });

    // Check if there are uploaded files
    if (req.files && req.files.length > 0) {
      for (let i = 0; i < req.files.length; i++) {
        await AssetImage.create({
          assetId: asset.id,
          imagePath: `/uploads/${req.files[i].filename}`,
          isPrimary: i === 0,
        });
      }
    }

    const fullyLoadedAsset = await Asset.findByPk(asset.id, {
      include: [
        { model: AssetImage, as: 'images' },
        { model: Category, as: 'category' }
      ]
    });

    const json = fullyLoadedAsset.toJSON();
    json.category = fullyLoadedAsset.category?.name || 'Laptop';
    return res.status(201).json(json);
  } catch (error) {
    console.error('Create asset error:', error);
    return res.status(500).json({ message: 'Error creating asset' });
  }
};

// Get all Assets with filters
exports.getAssets = async (req, res) => {
  try {
    const { category, status, search, state, page, limit, sortBy, sortOrder } = req.query;

    const pageNum = page ? parseInt(page) : 1;
    const limitNum = limit ? parseInt(limit) : 10;
    const offsetNum = (pageNum - 1) * limitNum;

    const whereClause = {};

    if (category && category !== 'All') {
      const cat = await Category.findOne({ where: { name: category } });
      if (cat) {
        whereClause.categoryId = cat.id;
      } else {
        return res.status(200).json({
          success: true,
          data: [],
          pagination: {
            totalItems: 0,
            totalPages: 0,
            currentPage: pageNum,
            limit: limitNum,
          },
        });
      }
    }

    if (status && status !== 'All') {
      whereClause.currentStatus = status;
    }

    if (search) {
      whereClause[Op.or] = [
        { serialNumber: { [Op.iLike]: `%${search}%` } },
        { macAddress: { [Op.iLike]: `%${search}%` } },
        { brand: { [Op.iLike]: `%${search}%` } },
        { model: { [Op.iLike]: `%${search}%` } },
      ];
    }

    if (state && state !== 'All') {
      whereClause['$allocations.client.state$'] = state;
    }

    const sortCol = sortBy || 'createdAt';
    const orderDir = sortOrder === 'ASC' ? 'ASC' : 'DESC';
    const sortFieldMap = {
      brand: 'brand',
      model: 'model',
      serialNumber: 'serial_number',
      macAddress: 'mac_address',
      rentalPrice: 'rental_price',
      currentStatus: 'current_status',
      createdAt: 'created_at'
    };

    const orderClause = [];
    if (sortFieldMap[sortCol]) {
      orderClause.push([sortFieldMap[sortCol], orderDir]);
    } else {
      orderClause.push(['created_at', 'DESC']);
    }

    const { count, rows } = await Asset.findAndCountAll({
      where: whereClause,
      include: [
        { model: AssetImage, as: 'images' },
        { model: Category, as: 'category' },
        {
          model: Allocation,
          as: 'allocations',
          where: { actualReturnDate: null },
          required: state && state !== 'All' ? true : false,
          include: [{ model: Client, as: 'client' }],
        },
      ],
      order: orderClause,
      limit: limitNum,
      offset: offsetNum,
      distinct: true,
    });

    const mappedAssets = rows.map(r => {
      const json = r.toJSON();
      json.category = r.category?.name || 'Laptop';
      return json;
    });

    return res.status(200).json({
      success: true,
      data: mappedAssets,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limitNum),
        currentPage: pageNum,
        limit: limitNum,
      },
    });
  } catch (error) {
    console.error('Fetch assets error:', error);
    return res.status(500).json({ message: 'Error fetching assets' });
  }
};

// Get single Asset by ID with logs & allocations history
exports.getAssetById = async (req, res) => {
  try {
    const { id } = req.params;

    const asset = await Asset.findByPk(id, {
      include: [
        { model: Category, as: 'category' },
        { model: AssetImage, as: 'images' },
        {
          model: MaintenanceLog,
          as: 'maintenanceLogs',
          order: [['date', 'DESC']],
          include: [{ model: User, as: 'logger', attributes: ['id', 'name', 'email'] }],
        },
        {
          model: Allocation,
          as: 'allocations',
          order: [['handoverDate', 'DESC']],
          include: [
            { model: Client, as: 'client' },
            { model: User, as: 'allocator', attributes: ['id', 'name', 'email'] },
          ],
        },
      ],
    });

    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }

    const json = asset.toJSON();
    json.category = asset.category?.name || 'Laptop';
    return res.status(200).json(json);
  } catch (error) {
    console.error('Fetch asset detail error:', error);
    return res.status(500).json({ message: 'Error fetching asset details' });
  }
};

// Update Asset specs / status
exports.updateAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { brand, model, category, specifications, rentalPrice, safetyDeposit, currentStatus } = req.body;

    const asset = await Asset.findByPk(id);
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }

    let categoryId = asset.categoryId;
    if (category) {
      let cat = await Category.findOne({ where: { name: category } });
      if (!cat) {
        cat = await Category.create({ name: category });
      }
      categoryId = cat.id;
    }

    await asset.update({
      brand: brand || asset.brand,
      model: model || asset.model,
      categoryId,
      specifications: specifications ? (typeof specifications === 'string' ? JSON.parse(specifications) : specifications) : asset.specifications,
      rentalPrice: rentalPrice !== undefined ? parseFloat(rentalPrice) : asset.rentalPrice,
      safetyDeposit: safetyDeposit !== undefined ? parseFloat(safetyDeposit) : asset.safetyDeposit,
      currentStatus: currentStatus || asset.currentStatus,
    });

    // Check if we need to clean up removed images
    const { retainedImageIds } = req.body;
    if (retainedImageIds) {
      const retainedIds = typeof retainedImageIds === 'string' ? JSON.parse(retainedImageIds) : retainedImageIds;
      if (Array.isArray(retainedIds)) {
        const currentImages = await AssetImage.findAll({ where: { assetId: id } });
        const fs = require('fs');
        const path = require('path');
        for (const img of currentImages) {
          if (!retainedIds.includes(img.id)) {
            const filePath = path.join(__dirname, '..', img.imagePath);
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }
            await img.destroy();
          }
        }
      }
    }

    // Check if new images are uploaded
    if (req.files && req.files.length > 0) {
      // Check if there are already primary images
      const hasPrimary = await AssetImage.findOne({ where: { assetId: id, isPrimary: true } });

      for (let i = 0; i < req.files.length; i++) {
        await AssetImage.create({
          assetId: id,
          imagePath: `/uploads/${req.files[i].filename}`,
          isPrimary: !hasPrimary && i === 0,
        });
      }
    }

    // Ensure there is at least one primary image if images exist
    const remainingImages = await AssetImage.findAll({ where: { assetId: id } });
    if (remainingImages.length > 0) {
      const hasPrimary = remainingImages.some(img => img.isPrimary);
      if (!hasPrimary) {
        await remainingImages[0].update({ isPrimary: true });
      }
    }

    const updatedAsset = await Asset.findByPk(id, {
      include: [
        { model: AssetImage, as: 'images' },
        { model: Category, as: 'category' }
      ],
    });

    const json = updatedAsset.toJSON();
    json.category = updatedAsset.category?.name || 'Laptop';
    return res.status(200).json(json);
  } catch (error) {
    console.error('Update asset error:', error);
    return res.status(500).json({ message: 'Error updating asset' });
  }
};

// Delete Asset
exports.deleteAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const asset = await Asset.findByPk(id);

    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }

    await asset.destroy();
    return res.status(200).json({ message: 'Asset deleted successfully' });
  } catch (error) {
    console.error('Delete asset error:', error);
    return res.status(500).json({ message: 'Error deleting asset' });
  }
};

// Add Maintenance Log for an Asset
exports.addMaintenanceLog = async (req, res) => {
  try {
    const { id } = req.params;
    const { actionType, details, cost, status, date } = req.body;

    const asset = await Asset.findByPk(id);
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }

    const log = await MaintenanceLog.create({
      assetId: id,
      actionType,
      details,
      cost: cost || 0.00,
      status: status || 'Completed',
      date: date || new Date(),
      loggedBy: req.user.id,
    });

    // If status is 'Completed' and actionType is 'Upgrade', let's reflect it in specifications
    if (status === 'Completed' && actionType === 'Upgrade') {
      // e.g. Detail says "SSD upgraded to 1TB". The specifications can be updated in frontend or backend
      // But we can also set the status to Available (if it was In Repair)
      if (asset.currentStatus === 'In Repair') {
        await asset.update({ currentStatus: 'Available' });
      }
    } else if (actionType === 'Repair' && status === 'Pending') {
      // Put in Repair
      await asset.update({ currentStatus: 'In Repair' });
    } else if (actionType === 'Repair' && status === 'Completed') {
      if (asset.currentStatus === 'In Repair') {
        await asset.update({ currentStatus: 'Available' });
      }
    }

    return res.status(201).json(log);
  } catch (error) {
    console.error('Add maintenance log error:', error);
    if (error.name === 'SequelizeForeignKeyConstraintError' && error.index === 'maintenance_logs_logged_by_fkey') {
      return res.status(401).json({ 
        message: 'Your current login session belongs to a user ID that no longer exists in the database (usually due to a database reset or reseed). Please sign out of the application and log back in to refresh your token.' 
      });
    }
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({ 
        message: 'Database relationship error. Please verify that the asset ID exists.' 
      });
    }
    return res.status(500).json({ message: 'Error adding maintenance log', error: error.message });
  }
};

// Get all Maintenance Logs globally
exports.getMaintenanceLogs = async (req, res) => {
  try {
    // Find all assets currently In Repair that have NO pending maintenance log
    // and auto-create placeholder logs for them so they appear on the Maintenance page
    const inRepairAssets = await Asset.findAll({
      where: { currentStatus: 'In Repair' },
    });

    for (const asset of inRepairAssets) {
      const pendingLog = await MaintenanceLog.findOne({
        where: { assetId: asset.id, status: 'Pending' },
      });
      if (!pendingLog) {
        await MaintenanceLog.create({
          assetId: asset.id,
          actionType: 'Repair',
          details: 'Asset is marked In Repair — awaiting maintenance log details.',
          cost: 0.00,
          status: 'Pending',
          date: new Date(),
          loggedBy: req.user.id,
        });
      }
    }

    const logs = await MaintenanceLog.findAll({
      include: [
        { 
          model: Asset, 
          as: 'asset', 
          attributes: ['id', 'brand', 'model', 'serialNumber', 'currentStatus'],
          include: [{ model: AssetImage, as: 'images' }]
        },
        { model: User, as: 'logger', attributes: ['id', 'name'] }
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.status(200).json(logs);
  } catch (error) {
    console.error('Fetch maintenance logs error:', error);
    return res.status(500).json({ message: 'Error fetching maintenance logs' });
  }
};


// Complete a pending Maintenance Log
exports.completeMaintenanceLog = async (req, res) => {
  try {
    const { logId } = req.params;
    const log = await MaintenanceLog.findByPk(logId, {
      include: [{ model: Asset, as: 'asset' }]
    });

    if (!log) {
      return res.status(404).json({ message: 'Maintenance log not found' });
    }

    await log.update({ status: 'Completed' });

    // Revert asset status to Available if it was in repair
    if (log.asset && log.asset.currentStatus === 'In Repair') {
      await log.asset.update({ currentStatus: 'Available' });
    }

    return res.status(200).json(log);
  } catch (error) {
    console.error('Complete maintenance log error:', error);
    return res.status(500).json({ message: 'Error completing maintenance log' });
  }
};

// Delete specific Asset Image
exports.deleteAssetImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;
    const img = await AssetImage.findOne({ where: { id: imageId, assetId: id } });
    if (!img) {
      return res.status(404).json({ message: 'Image not found' });
    }

    // Delete image from storage disk
    const fs = require('fs');
    const path = require('path');
    const filePath = path.join(__dirname, '..', img.imagePath);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await img.destroy();

    // If this was a primary image and we have other images, make the first one primary
    if (img.isPrimary) {
      const nextImg = await AssetImage.findOne({ where: { assetId: id } });
      if (nextImg) {
        await nextImg.update({ isPrimary: true });
      }
    }

    return res.status(200).json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Delete image error:', error);
    return res.status(500).json({ message: 'Error deleting image' });
  }
};

// Update a Maintenance Log
exports.updateMaintenanceLog = async (req, res) => {
  try {
    const { logId } = req.params;
    const { actionType, details, cost, status, date } = req.body;

    const log = await MaintenanceLog.findByPk(logId, {
      include: [{ model: Asset, as: 'asset' }]
    });

    if (!log) {
      return res.status(404).json({ message: 'Maintenance log not found' });
    }

    const oldStatus = log.status;

    await log.update({
      actionType: actionType || log.actionType,
      details: details || log.details,
      cost: cost !== undefined ? (cost !== '' ? parseFloat(cost) : 0.00) : log.cost,
      status: status || log.status,
      date: date || log.date,
    });

    // Check if status transitioned
    if (log.asset) {
      // Transition from Pending to Completed
      if (oldStatus === 'Pending' && log.status === 'Completed') {
        if (log.asset.currentStatus === 'In Repair') {
          // Check if there are other pending repairs for this asset
          const otherPending = await MaintenanceLog.findOne({
            where: {
              assetId: log.asset.id,
              status: 'Pending',
              id: { [Op.ne]: log.id }
            }
          });
          if (!otherPending) {
            await log.asset.update({ currentStatus: 'Available' });
          }
        }
      }
      // Transition from Completed to Pending, or actionType is Repair
      else if (log.status === 'Pending' && log.actionType === 'Repair') {
        await log.asset.update({ currentStatus: 'In Repair' });
      }
    }

    return res.status(200).json(log);
  } catch (error) {
    console.error('Update maintenance log error:', error);
    return res.status(500).json({ message: 'Error updating maintenance log' });
  }
};

// Delete a Maintenance Log
exports.deleteMaintenanceLog = async (req, res) => {
  try {
    const { logId } = req.params;
    const log = await MaintenanceLog.findByPk(logId, {
      include: [{ model: Asset, as: 'asset' }]
    });

    if (!log) {
      return res.status(404).json({ message: 'Maintenance log not found' });
    }

    const asset = log.asset;
    const wasPending = log.status === 'Pending';
    const wasRepair = log.actionType === 'Repair';

    await log.destroy();

    // If we deleted a pending repair log, check if we need to release the asset back to Available
    if (asset && wasPending && wasRepair && asset.currentStatus === 'In Repair') {
      const otherPending = await MaintenanceLog.findOne({
        where: {
          assetId: asset.id,
          status: 'Pending'
        }
      });
      if (!otherPending) {
        await asset.update({ currentStatus: 'Available' });
      }
    }

    return res.status(200).json({ message: 'Maintenance log deleted successfully' });
  } catch (error) {
    console.error('Delete maintenance log error:', error);
    return res.status(500).json({ message: 'Error deleting maintenance log' });
  }
};


