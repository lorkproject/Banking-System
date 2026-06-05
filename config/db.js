// config/db.js — MySQL connection pool
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 3306,
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '@Lork2005',
  database: process.env.DB_NAME     || 'khmerbank',
  waitForConnections: true,
  connectionLimit: 10,
});

// Test database connection
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Connected to MySQL database successfully!');
    connection.release();
  } catch (error) {
    console.error('❌ Failed to connect to MySQL database:');
    console.error(error.message);
  }
})();

module.exports = pool;
