const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const MaintenanceLog = sequelize.define('MaintenanceLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  assetId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'asset_id',
  },
  actionType: {
    type: DataTypes.ENUM('Repair', 'Upgrade'),
    allowNull: false,
    field: 'action_type',
  },
  details: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  cost: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
  },
  status: {
    type: DataTypes.ENUM('Pending', 'Completed'),
    defaultValue: 'Completed',
  },
  date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  loggedBy: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'logged_by',
  },
}, {
  tableName: 'maintenance_logs',
});

module.exports = MaintenanceLog;
