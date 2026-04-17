const mysql = require('mysql2/promise');

async function getFullDetails() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'gym_booking'
  });

  try {
    // Get all users
    const [users] = await connection.execute(
      'SELECT id, full_name, email, role, is_active FROM users ORDER BY id'
    );
    
    // Get all trainers with user details
    const [trainers] = await connection.execute(`
      SELECT u.id, u.full_name, u.email, t.specialization, t.hourly_rate, t.experience_years
      FROM users u
      JOIN trainers t ON u.id = t.user_id
      ORDER BY u.id
    `);

    console.log('\n═════════════════════════════════════════════════════════════════\n');
    console.log('📋 ALL CREATED USER CREDENTIALS\n');
    console.log('═════════════════════════════════════════════════════════════════\n');
    
    console.log('📊 SUMMARY: Total Users Created\n');
    const memberCount = users.filter(u => u.role === 'member').length;
    const trainerCount = users.filter(u => u.role === 'trainer').length;
    const adminCount = users.filter(u => u.role === 'admin').length;
    
    console.log(`  • Members:  ${memberCount}`);
    console.log(`  • Trainers: ${trainerCount}`);
    console.log(`  • Admins:   ${adminCount}`);
    console.log(`  • TOTAL:    ${users.length}\n`);

    console.log('─────────────────────────────────────────────────────────────────\n');
    
    console.log('👥 MEMBERS:\n');
    users.filter(u => u.role === 'member').forEach((user, idx) => {
      console.log(`  ${idx + 1}. Name:  ${user.full_name}`);
      console.log(`     Email: ${user.email}`);
      console.log(`     ID:    ${user.id}`);
      console.log(`     Note:  Password is hashed in database (use login form to test)\n`);
    });

    console.log('─────────────────────────────────────────────────────────────────\n');
    
    console.log('🏋️  TRAINERS:\n');
    users.filter(u => u.role === 'trainer').forEach((user, idx) => {
      const trainer = trainers.find(t => t.id === user.id);
      console.log(`  ${idx + 1}. Name:  ${user.full_name}`);
      console.log(`     Email: ${user.email}`);
      console.log(`     ID:    ${user.id}`);
      if (trainer) {
        console.log(`     Specialization: ${trainer.specialization}`);
        const rate = trainer.hourly_rate ? parseFloat(trainer.hourly_rate).toFixed(2) : 'N/A';
        console.log(`     Hourly Rate: RM ${rate}`);
        console.log(`     Experience: ${trainer.experience_years} years`);
      }
      console.log(`     Note:  Password is hashed in database (use login form to test)\n`);
    });

    console.log('─────────────────────────────────────────────────────────────────\n');
    
    console.log('🔐 ADMINS:\n');
    users.filter(u => u.role === 'admin').forEach((user, idx) => {
      console.log(`  ${idx + 1}. Name:  ${user.full_name}`);
      console.log(`     Email: ${user.email}`);
      console.log(`     ID:    ${user.id}`);
      console.log(`     Note:  Password is hashed in database (use login form to test)\n`);
    });

    console.log('═════════════════════════════════════════════════════════════════\n');
    console.log('ℹ️  IMPORTANT NOTES:\n');
    console.log('  • Passwords are securely hashed using bcryptjs');
    console.log('  • To test a credential, use the login form at:');
    console.log('    - Members:  http://localhost:5000/frontend/member/login.html');
    console.log('    - Trainers: http://localhost:5000/frontend/trainer/login.html');
    console.log('    - Admins:   http://localhost:5000/frontend/admin/login.html');
    console.log('  • You can use the email and your password to login');
    console.log('  • Or create a new account via registration form\n');
    console.log('═════════════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('Error querying database:', error.message);
  } finally {
    await connection.end();
  }
}

getFullDetails();
