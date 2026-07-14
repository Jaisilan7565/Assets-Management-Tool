const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Asset = sequelize.define('Asset', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  serialNumber: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    field: 'serial_number',
  },
  macAddress: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    field: 'mac_address',
  },
  brand: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  model: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  categoryId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'category_id',
  },
  specifications: {
    type: DataTypes.JSONB,
    defaultValue: {},
  },
  rentalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
    field: 'rental_price',
  },
  safetyDeposit: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
    field: 'safety_deposit',
  },
  currentStatus: {
    type: DataTypes.ENUM('Available', 'Leased', 'In Repair', 'Retired'),
    defaultValue: 'Available',
    field: 'current_status',
  },
}, {
  tableName: 'assets',
});

module.exports = Asset;
