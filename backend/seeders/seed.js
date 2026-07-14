const { Client: PgClient } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Auto-create database helper
async function ensureDatabaseExists() {
  const dbHost = process.env.DB_HOST || 'localhost';
  const dbPort = process.env.DB_PORT || 5432;
  const dbUser = process.env.DB_USER || 'postgres';
  const dbPassword = process.env.DB_PASSWORD || 'jayking46';
  const dbName = process.env.DB_NAME || 'asset_management';

  const client = new PgClient({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
    database: 'postgres', // connect to default postgres db
  });

  try {
    await client.connect();
    const checkDbQuery = `SELECT 1 FROM pg_database WHERE datname = '${dbName}'`;
    const res = await client.query(checkDbQuery);
    
    if (res.rowCount === 0) {
      console.log(`Database '${dbName}' not found. Creating it...`);
      await client.query(`CREATE DATABASE ${dbName}`);
      console.log(`Database '${dbName}' created successfully.`);
    } else {
      console.log(`Database '${dbName}' already exists.`);
    }
  } catch (error) {
    console.error('Error ensuring database exists:', error);
    throw error;
  } finally {
    await client.end();
  }
}

async function seed() {
  try {
    // 1. Ensure database exists
    await ensureDatabaseExists();

    // Import models after ensuring the database is created, so Sequelize doesn't crash on loading
    const {
      sequelize,
      User,
      Asset,
      Category,
      AssetImage,
      Client,
      Allocation,
      MaintenanceLog
    } = require('../models');

    console.log('Connecting to database and synchronizing models...');
    // Sync DB (drops existing tables and recreates them to ensure clean seed data)
    await sequelize.sync({ force: true });
    console.log('Database synced successfully.');

    // Seed default Categories
    const catLaptop = await Category.create({ name: 'Laptop', description: 'Portable workstations' });
    const catCpu = await Category.create({ name: 'CPU', description: 'Processors & servers' });
    const catMonitor = await Category.create({ name: 'Monitor', description: 'Display screens' });
    const catCpuMonitor = await Category.create({ name: 'CPU with Monitor', description: 'Bundled desktop system and monitor display' });
    console.log('Categories seeded successfully.');

    // 2. Create Super Admin User
    const adminPasswordHash = await bcrypt.hash('12345678', 10);
    const admin = await User.create({
      name: 'Super Admin',
      email: 'admin@gmail.com',
      passwordHash: adminPasswordHash,
      role: 'super_admin',
      isActive: true,
    });
    console.log('Admin user seeded successfully:', admin.email);

    // 3. Create Staff User
    const staffPasswordHash = await bcrypt.hash('staff123', 10);
    const staff = await User.create({
      name: 'John Staff',
      email: 'staff@gmail.com',
      passwordHash: staffPasswordHash,
      role: 'staff',
      isActive: true,
    });
    console.log('Staff user seeded successfully:', staff.email);

    // 4. Create Clients in various states
    const client1 = await Client.create({
      clientType: 'Company',
      name: 'Acme Corporation',
      contactName: 'John Doe',
      email: 'john.doe@acme.com',
      phone: '+1 (555) 019-2834',
      streetAddress: '123 Tech Way, Suite 400',
      city: 'San Francisco',
      state: 'California',
      zipCode: '94105',
    });

    const client2 = await Client.create({
      clientType: 'Company',
      name: 'TechLabs Inc',
      contactName: 'Sarah Connor',
      email: 'sconnor@techlabs.io',
      phone: '+1 (555) 043-9821',
      streetAddress: '789 Innovation Blvd',
      city: 'Austin',
      state: 'Texas',
      zipCode: '73301',
    });

    const client3 = await Client.create({
      clientType: 'Person',
      name: 'Jane Smith',
      contactName: 'Jane Smith',
      email: 'jsmith@gmail.com',
      phone: '+1 (555) 098-4321',
      streetAddress: '456 Avenue of the Americas',
      city: 'New York',
      state: 'New York',
      zipCode: '10011',
    });
    console.log('Clients seeded successfully.');

    // 5. Create Assets
    // Asset 1: Lenovo ThinkPad (Leased)
    const asset1 = await Asset.create({
      serialNumber: 'LSN-987654-A',
      macAddress: '00:1A:2B:3C:4D:5E',
      brand: 'Lenovo',
      model: 'ThinkPad X1 Carbon',
      categoryId: catLaptop.id,
      specifications: {
        cpu: 'Intel Core i7-12700H',
        ram: '32GB DDR5',
        storage: '1TB NVMe SSD (Upgraded)',
        os: 'Windows 11 Pro',
        display: '14" WUXGA IPS',
        warranty: 'Active until Jan 2027'
      },
      rentalPrice: 85.00,
      safetyDeposit: 200.00,
      currentStatus: 'Leased',
    });

    // Asset 2: Dell Precision (Available)
    const asset2 = await Asset.create({
      serialNumber: 'DSN-123456-B',
      macAddress: '00:1A:2B:6F:7G:8H',
      brand: 'Dell',
      model: 'Precision 5480',
      categoryId: catLaptop.id,
      specifications: {
        cpu: 'Intel Core i9-13900H',
        ram: '64GB DDR5',
        storage: '2TB NVMe SSD',
        os: 'Windows 11 Pro',
        gpu: 'NVIDIA RTX A1000',
        warranty: 'Active until Sep 2028'
      },
      rentalPrice: 120.00,
      safetyDeposit: 300.00,
      currentStatus: 'Available',
    });

    // Asset 3: Apple MacBook Pro (In Repair)
    const asset3 = await Asset.create({
      serialNumber: 'APL-112233-C',
      macAddress: 'F0:18:98:C2:B3:E1',
      brand: 'Apple',
      model: 'MacBook Pro M3 Max',
      categoryId: catLaptop.id,
      specifications: {
        cpu: 'Apple M3 Max 16-Core',
        ram: '48GB Unified Memory',
        storage: '1TB SSD',
        os: 'macOS Sequoia',
        display: '16.2" Liquid Retina XDR',
        warranty: 'Active until Nov 2026'
      },
      rentalPrice: 150.00,
      safetyDeposit: 400.00,
      currentStatus: 'In Repair',
    });

    // Asset 4: Intel Custom Server CPU (Available)
    const asset4 = await Asset.create({
      serialNumber: 'CPN-445566-D',
      macAddress: '12:34:56:78:9A:BC',
      brand: 'Intel',
      model: 'Xeon Gold 6430',
      categoryId: catCpu.id,
      specifications: {
        cores: '32 Cores, 64 Threads',
        frequency: '2.1 GHz Base',
        socket: 'FCLGA4677',
        cache: '60MB',
        tdp: '270W'
      },
      rentalPrice: 190.00,
      safetyDeposit: 500.00,
      currentStatus: 'Available',
    });
    console.log('Assets seeded successfully.');

    // 6. Create Asset Images (local placeholders)
    await AssetImage.create({
      assetId: asset1.id,
      imagePath: '/uploads/thinkpad.jpg',
      isPrimary: true,
    });
    await AssetImage.create({
      assetId: asset2.id,
      imagePath: '/uploads/dell.jpg',
      isPrimary: true,
    });
    await AssetImage.create({
      assetId: asset3.id,
      imagePath: '/uploads/macbook.jpg',
      isPrimary: true,
    });
    await AssetImage.create({
      assetId: asset4.id,
      imagePath: '/uploads/cpu.jpg',
      isPrimary: true,
    });
    console.log('Asset Images seeded successfully.');

    // 7. Create Allocations (Lease history)
    // Allocation 1: Current active lease for ThinkPad -> Acme Corp
    await Allocation.create({
      assetId: asset1.id,
      clientId: client1.id,
      handoverDate: new Date('2026-05-12'),
      expectedReturnDate: new Date('2026-11-12'),
      handoverCondition: 'Excellent',
      allocatedBy: admin.id,
    });

    // Allocation 2: Past returned lease for ThinkPad -> TechLabs
    await Allocation.create({
      assetId: asset1.id,
      clientId: client2.id,
      handoverDate: new Date('2025-12-05'),
      expectedReturnDate: new Date('2026-04-05'),
      actualReturnDate: new Date('2026-04-05'),
      handoverCondition: 'Excellent',
      returnCondition: 'Good',
      notes: 'Returned in good working order. Minor scratch on the top lid.',
      allocatedBy: admin.id,
    });

    // Allocation 3: Past returned lease for ThinkPad -> Jane Smith
    await Allocation.create({
      assetId: asset1.id,
      clientId: client3.id,
      handoverDate: new Date('2025-01-10'),
      expectedReturnDate: new Date('2025-11-01'),
      actualReturnDate: new Date('2025-11-01'),
      handoverCondition: 'Excellent',
      returnCondition: 'Fair',
      notes: 'Battery health degraded below 70%. Sent for maintenance afterwards.',
      allocatedBy: staff.id,
    });
    console.log('Allocations seeded successfully.');

    // 8. Create Maintenance Logs (Repair/Upgrade)
    // SSD upgrade for ThinkPad
    await MaintenanceLog.create({
      assetId: asset1.id,
      actionType: 'Upgrade',
      details: 'SSD upgraded from 512GB to 1TB NVMe PCIe 4.0.',
      cost: 120.00,
      status: 'Completed',
      date: new Date('2026-04-10'),
      loggedBy: admin.id,
    });

    // Battery replacement for ThinkPad (after returning from Jane Smith)
    await MaintenanceLog.create({
      assetId: asset1.id,
      actionType: 'Repair',
      details: 'Replaced degraded battery with a new OEM Lenovo 57Wh battery.',
      cost: 80.00,
      status: 'Completed',
      date: new Date('2025-11-05'),
      loggedBy: staff.id,
    });

    // Screen hinge repair for ThinkPad
    await MaintenanceLog.create({
      assetId: asset1.id,
      actionType: 'Repair',
      details: 'Tightened loose screen hinges and replaced the rubber bezel strip.',
      cost: 50.00,
      status: 'Completed',
      date: new Date('2025-08-12'),
      loggedBy: admin.id,
    });

    // Macbook keyboard repair (Pending)
    await MaintenanceLog.create({
      assetId: asset3.id,
      actionType: 'Repair',
      details: 'Keycap sticky on return. Cleaning and checking switches.',
      cost: 45.00,
      status: 'Pending',
      date: new Date('2026-07-10'),
      loggedBy: staff.id,
    });
    console.log('Maintenance Logs seeded successfully.');

    console.log('Database seeding process completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

seed();
