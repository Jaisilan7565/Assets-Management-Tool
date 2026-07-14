const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const AssetImage = sequelize.define('AssetImage', {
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
  imagePath: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'image_path',
  },
  isPrimary: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_primary',
  },
}, {
  tableName: 'asset_images',
});

module.exports = AssetImage;
