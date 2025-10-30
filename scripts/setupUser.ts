// scripts/setupUser.ts
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import 'dotenv/config';

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'nov',
  });

  console.log('✅ Connected to MySQL');

  // 1️⃣ Create table if it doesn't exist
//   await connection.execute(`
//     CREATE TABLE IF NOT EXISTS users (
//       id INT AUTO_INCREMENT PRIMARY KEY,
//       email VARCHAR(255) NOT NULL UNIQUE,
//       password_hash VARCHAR(255) NOT NULL,
//       full_name VARCHAR(255),
//       role VARCHAR(50) DEFAULT 'user',
//       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//     )
//   `);

//   await connection.execute(`

// -- Drop existing tables if they exist
// DROP TABLE IF EXISTS users;
// DROP TABLE IF EXISTS companies;

// -- Create companies table
// CREATE TABLE companies (
//   id INT AUTO_INCREMENT PRIMARY KEY,
//   name VARCHAR(255) NOT NULL,
//   contact_email VARCHAR(255) NOT NULL,
//   subscription_type ENUM('Monthly','Yearly','One Time') NOT NULL,
//   subscription_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
//   created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
//   created_by INT NULL,
//   note VARCHAR(500) DEFAULT NULL,
//   UNIQUE KEY ux_companies_contact_email (contact_email)
// );

// -- Create users table
// CREATE TABLE users (
//   id INT AUTO_INCREMENT PRIMARY KEY,
//   email VARCHAR(255) NOT NULL UNIQUE,
//   password_hash VARCHAR(255) NOT NULL,
//   full_name VARCHAR(255) NOT NULL,
//   role ENUM('Admin', 'Company_Admin', 'Monitor', 'User') NOT NULL DEFAULT 'User',
//   company_id INT NULL,
//   created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
//   FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
// );

//    `);
 

  console.log('✅ users table created or already exists');

  // 2️⃣ Define first user
  const email = 'admin@example.com';
  const plainPassword = 'Admin@123'; // change this after first login
  const fullName = 'System Admin';
  const role = 'admin';

  // 3️⃣ Generate bcrypt hash
  const passwordHash = await bcrypt.hash(plainPassword, 10);
// 
//   4️⃣ Insert admin user (ignore if already exists)
  await connection.execute(
    `
    INSERT INTO users (email, password_hash, full_name, role)
    VALUES (?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE email=email;
  `,
    [email, passwordHash, fullName, role]
  );

  console.log(`✅ Admin user created:
  Email: ${email}
  Password: ${plainPassword}`);

  await connection.end();
  console.log('✅ Setup complete. Connection closed.');
}

main().catch((err) => {
  console.error('❌ Setup failed:', err);
  process.exit(1);
});
