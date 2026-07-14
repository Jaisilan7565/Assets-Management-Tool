const sequelize = require('../config/db');
const User = require('./User');
const Asset = require('./Asset');
const Category = require('./Category');
const AssetImage = require('./AssetImage');
const Client = require('./Client');
const Allocation = require('./Allocation');
const MaintenanceLog = require('./MaintenanceLog');

// Define Relationships

// Asset <-> Category
Category.hasMany(Asset, { foreignKey: 'categoryId', as: 'assets' });
Asset.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

// Asset <-> AssetImage
Asset.hasMany(AssetImage, { foreignKey: 'assetId', as: 'images', onDelete: 'CASCADE' });
AssetImage.belongsTo(Asset, { foreignKey: 'assetId', as: 'asset' });

// Asset <-> Allocation
Asset.hasMany(Allocation, { foreignKey: 'assetId', as: 'allocations', onDelete: 'CASCADE' });
Allocation.belongsTo(Asset, { foreignKey: 'assetId', as: 'asset' });

// Client <-> Allocation
Client.hasMany(Allocation, { foreignKey: 'clientId', as: 'allocations', onDelete: 'CASCADE' });
Allocation.belongsTo(Client, { foreignKey: 'clientId', as: 'client' });

// User <-> Allocation
User.hasMany(Allocation, { foreignKey: 'allocatedBy', as: 'allocations' });
Allocation.belongsTo(User, { foreignKey: 'allocatedBy', as: 'allocator' });

// Asset <-> MaintenanceLog
Asset.hasMany(MaintenanceLog, { foreignKey: 'assetId', as: 'maintenanceLogs', onDelete: 'CASCADE' });
MaintenanceLog.belongsTo(Asset, { foreignKey: 'assetId', as: 'asset' });

// User <-> MaintenanceLog
User.hasMany(MaintenanceLog, { foreignKey: 'loggedBy', as: 'maintenanceLogs' });
MaintenanceLog.belongsTo(User, { foreignKey: 'loggedBy', as: 'logger' });

module.exports = {
  sequelize,
  User,
  Asset,
  Category,
  AssetImage,
  Client,
  Allocation,
  MaintenanceLog,
};
