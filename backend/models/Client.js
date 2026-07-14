const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Client = sequelize.define('Client', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  clientType: {
    type: DataTypes.ENUM('Company', 'Person'),
    allowNull: false,
    field: 'client_type',
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  contactName: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'contact_name',
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      isEmail: true,
    },
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  streetAddress: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'street_address',
  },
  city: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  state: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  country: {
    type: DataTypes.STRING,
    defaultValue: 'USA',
  },
  zipCode: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'zip_code',
  },
  specifications: {
    type: DataTypes.JSON,
    allowNull: true,
  },
}, {
  tableName: 'clients',
});

module.exports = Client;
