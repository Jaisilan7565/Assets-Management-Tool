const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const winston = require('winston');
const path = require('path');
const fs = require('fs');
const sequelize = require('./config/db');

// Import routes
const authRoutes = require('./routes/authRoutes');
const assetRoutes = require('./routes/assetRoutes');
const clientRoutes = require('./routes/clientRoutes');
const allocationRoutes = require('./routes/allocationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Configure Winston Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

// Create uploads and logs directory if not exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Http Request Logger (Morgan) combined with Winston
app.use(morgan('combined', {
  stream: {
    write: (message) => logger.info(message.trim())
  }
}));

// Static files route for asset images
app.use('/uploads', express.static(uploadsDir));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/allocations', allocationRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Root path test
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(`${err.message} - ${req.originalUrl} - ${req.method} - ${req.ip}`);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error'
  });
});

// Start Server & Sync Database
const startServer = async () => {
  let retries = 5;
  while (retries > 0) {
    try {
      // Database connection test
      await sequelize.authenticate();
      logger.info('Database connection established successfully.');
      break;
    } catch (err) {
      retries -= 1;
      logger.warn(`Database connection failed. Retries remaining: ${retries}. Error: ${err.message}`);
      if (retries === 0) {
        logger.error('Unable to connect to the database after maximum retries. Exiting.');
        process.exit(1);
      }
      // Wait for 3 seconds before next retry
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }

  try {
    // Sync database (Note: In production we use migrations, force: false is safe for regular starts)
    await sequelize.sync({ force: false });
    logger.info('Database models synced.');

    // Auto-seed if database is empty (no users found)
    const { User } = require('./models');
    const userCount = await User.count();
    if (userCount === 0) {
      logger.info('No users found in database. Spawning auto-seed script...');
      const { exec } = require('child_process');
      await new Promise((resolve, reject) => {
        exec('node seeders/seed.js', { cwd: __dirname }, (error, stdout, stderr) => {
          if (error) {
            logger.error(`Database seeding failed: ${error.message}`);
            logger.error(`Seeding stderr: ${stderr}`);
            reject(error);
          } else {
            logger.info(`Database seeded successfully:\n${stdout}`);
            resolve();
          }
        });
      });
    }

    app.listen(PORT, () => {
      logger.info(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Unable to sync/seed database or start the server:', error);
    process.exit(1);
  }
};

startServer();
