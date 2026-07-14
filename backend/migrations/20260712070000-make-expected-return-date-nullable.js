'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn('allocations', 'expected_return_date', {
      type: Sequelize.DATE,
      allowNull: true,
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn('allocations', 'expected_return_date', {
      type: Sequelize.DATE,
      allowNull: false,
    });
  }
};
