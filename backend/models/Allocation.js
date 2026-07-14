const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Allocation = sequelize.define('Allocation', {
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
  clientId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'client_id',
  },
  handoverDate: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'handover_date',
  },
  expectedReturnDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'expected_return_date',
  },
  actualReturnDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'actual_return_date',
  },
  handoverCondition: {
    type: DataTypes.ENUM('Excellent', 'Good', 'Fair', 'Damaged'),
    defaultValue: 'Excellent',
    field: 'handover_condition',
  },
  returnCondition: {
    type: DataTypes.ENUM('Excellent', 'Good', 'Fair', 'Damaged'),
    allowNull: true,
    field: 'return_condition',
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  allocatedBy: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'allocated_by',
  },
  rentalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    field: 'rental_price',
  },
  safetyDeposit: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    field: 'safety_deposit',
  },
  monthsPaid: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'months_paid',
  },
}, {
  tableName: 'allocations',
});

module.exports = Allocation;
