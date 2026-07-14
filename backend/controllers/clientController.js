const { Client, Allocation, Asset } = require('../models');
const { Op } = require('sequelize');

// Create Client
exports.createClient = async (req, res) => {
  try {
    const { clientType, name, contactName, email, phone, streetAddress, city, state, zipCode, specifications } = req.body;

    const client = await Client.create({
      clientType,
      name,
      contactName,
      email,
      phone,
      streetAddress,
      city,
      state,
      zipCode,
      specifications: specifications ? (typeof specifications === 'string' ? JSON.parse(specifications) : specifications) : null
    });

    return res.status(201).json(client);
  } catch (error) {
    console.error('Create client error:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'A client with this email address is already registered.' });
    }
    if (error.name === 'SequelizeValidationError') {
      const messages = error.errors.map(err => err.message).join(', ');
      return res.status(400).json({ message: messages });
    }
    return res.status(500).json({ message: 'Error creating client.' });
  }
};

// Get Clients with search, sorting, and pagination
exports.getClients = async (req, res) => {
  try {
    const { search, sortBy, sortOrder, page, limit, all, clientType } = req.query;

    const whereClause = {};
    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { contactName: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
        { phone: { [Op.iLike]: `%${search}%` } },
      ];
    }

    if (clientType && clientType !== 'All') {
      whereClause.clientType = clientType;
    }

    const sortCol = sortBy || 'name';
    const orderDir = sortOrder === 'DESC' ? 'DESC' : 'ASC';

    const sortFieldMap = {
      name: 'name',
      clientType: 'clientType',
      contactName: 'contactName',
      email: 'email',
      phone: 'phone',
    };

    const orderClause = [];
    if (sortFieldMap[sortCol]) {
      orderClause.push([sortFieldMap[sortCol], orderDir]);
    } else {
      orderClause.push(['name', 'ASC']);
    }

    const isPaginated = (page !== undefined || limit !== undefined) && all !== 'true';

    if (isPaginated) {
      const pageNum = page ? parseInt(page) : 1;
      const limitNum = limit ? parseInt(limit) : 8;
      const offsetNum = (pageNum - 1) * limitNum;

      const { count, rows } = await Client.findAndCountAll({
        where: whereClause,
        order: orderClause,
        limit: limitNum,
        offset: offsetNum,
      });

      return res.status(200).json({
        success: true,
        data: rows,
        pagination: {
          totalItems: count,
          totalPages: Math.ceil(count / limitNum),
          currentPage: pageNum,
          limit: limitNum,
        }
      });
    } else {
      const clients = await Client.findAll({
        where: whereClause,
        order: orderClause,
      });
      return res.status(200).json(clients);
    }
  } catch (error) {
    console.error('Fetch clients error:', error);
    return res.status(500).json({ message: 'Error fetching clients' });
  }
};

// Get Client by ID with allocation history
exports.getClientById = async (req, res) => {
  try {
    const { id } = req.params;

    const client = await Client.findByPk(id, {
      include: [
        {
          model: Allocation,
          as: 'allocations',
          include: [{ model: Asset, as: 'asset' }],
        },
      ],
    });

    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    return res.status(200).json(client);
  } catch (error) {
    console.error('Fetch client detail error:', error);
    return res.status(500).json({ message: 'Error fetching client details' });
  }
};

// Update Client
exports.updateClient = async (req, res) => {
  try {
    const { id } = req.params;
    const { clientType, name, contactName, email, phone, streetAddress, city, state, zipCode, specifications } = req.body;

    const client = await Client.findByPk(id);
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    await client.update({
      clientType: clientType || client.clientType,
      name: name || client.name,
      contactName: contactName !== undefined ? contactName : client.contactName,
      email: email || client.email,
      phone: phone || client.phone,
      streetAddress: streetAddress || client.streetAddress,
      city: city || client.city,
      state: state || client.state,
      zipCode: zipCode || client.zipCode,
      specifications: specifications !== undefined ? (typeof specifications === 'string' ? JSON.parse(specifications) : specifications) : client.specifications,
    });

    return res.status(200).json(client);
  } catch (error) {
    console.error('Update client error:', error);
    return res.status(500).json({ message: 'Error updating client' });
  }
};

// Delete Client
exports.deleteClient = async (req, res) => {
  try {
    const { id } = req.params;
    const client = await Client.findByPk(id);

    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    await client.destroy();
    return res.status(200).json({ message: 'Client deleted successfully' });
  } catch (error) {
    console.error('Delete client error:', error);
    return res.status(500).json({ message: 'Error deleting client' });
  }
};
