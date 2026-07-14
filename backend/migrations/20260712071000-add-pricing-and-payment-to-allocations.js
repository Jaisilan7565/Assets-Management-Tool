'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('allocations', 'rental_price', {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: true,
    });
    await queryInterface.addColumn('allocations', 'safety_deposit', {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: true,
    });
    await queryInterface.addColumn('allocations', 'months_paid', {
      type: Sequelize.INTEGER,
      defaultValue: 0,
      allowNull: false,
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('allocations', 'rental_price');
    await queryInterface.removeColumn('allocations', 'safety_deposit');
    await queryInterface.removeColumn('allocations', 'months_paid');
  }
};
