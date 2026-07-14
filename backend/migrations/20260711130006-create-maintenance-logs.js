'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('maintenance_logs', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      asset_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'assets',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      action_type: {
        type: Sequelize.ENUM('Repair', 'Upgrade'),
        defaultValue: 'Repair',
      },
      details: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      cost: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0.00,
      },
      status: {
        type: Sequelize.ENUM('Pending', 'Completed'),
        defaultValue: 'Completed',
      },
      date: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      logged_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('maintenance_logs');
  }
};
