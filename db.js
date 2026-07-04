const fs = require('fs');
const path = require('path');

class JSONDatabase {
  constructor() {
    this.dbPath = path.join(__dirname, 'database.json');
    this.users = [];
    this.init();
  }

  init() {
    if (fs.existsSync(this.dbPath)) {
      try {
        this.users = JSON.parse(fs.readFileSync(this.dbPath, 'utf8'));
      } catch (e) {
        console.error('Error reading JSON DB, resetting:', e);
        this.users = [];
      }
    }
    if (this.users.length === 0) {
      this.users = this.getSeedData();
      this.save();
    }
    console.log('JSON Database initialized with', this.users.length, 'users.');
  }

  save() {
    fs.writeFileSync(this.dbPath, JSON.stringify(this.users, null, 2));
  }

  getSeedData() {
    return [
      { id: 1, name: 'Alice Vance', email: 'alice@company.com', role: 'Lead Designer', department: 'Design', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', is_available: 1, last_active: new Date().toISOString() },
      { id: 2, name: 'Bob Miller', email: 'bob@company.com', role: 'Frontend Engineer', department: 'Engineering', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', is_available: 0, last_active: new Date().toISOString() },
      { id: 3, name: 'Charlie Chen', email: 'charlie@company.com', role: 'Product Manager', department: 'Product', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', is_available: 1, last_active: new Date().toISOString() },
      { id: 4, name: 'Diana Prince', email: 'diana@company.com', role: 'Security Analyst', department: 'Security', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', is_available: 1, last_active: new Date().toISOString() },
      { id: 5, name: 'Evan Wright', email: 'evan@company.com', role: 'DevOps Engineer', department: 'Engineering', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150', is_available: 0, last_active: new Date().toISOString() }
    ];
  }

  async getAllUsers() {
    return this.users;
  }

  async updateAvailability(id, isAvailable) {
    const user = this.users.find(u => u.id === parseInt(id));
    if (!user) throw new Error('User not found');
    user.is_available = isAvailable ? 1 : 0;
    user.last_active = new Date().toISOString();
    this.save();
    return user;
  }

  async createUser(user) {
    const newId = this.users.length > 0 ? Math.max(...this.users.map(u => u.id)) + 1 : 1;
    const newUser = {
      id: newId,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      avatar: user.avatar || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150`,
      is_available: user.is_available !== undefined ? (user.is_available ? 1 : 0) : 1,
      last_active: new Date().toISOString()
    };
    this.users.push(newUser);
    this.save();
    return newUser;
  }

  async deleteUser(id) {
    const index = this.users.findIndex(u => u.id === parseInt(id));
    if (index === -1) throw new Error('User not found');
    this.users.splice(index, 1);
    this.save();
    return { success: true };
  }
}

class SQLiteDatabase {
  constructor() {
    this.dbPath = path.join(__dirname, 'database.db');
    this.db = null;
  }

  init() {
    return new Promise((resolve, reject) => {
      const sqlite3 = require('sqlite3').verbose();
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) return reject(err);
        
        this.db.serialize(() => {
          this.db.run(`
            CREATE TABLE IF NOT EXISTS users (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              name TEXT NOT NULL,
              email TEXT NOT NULL,
              role TEXT NOT NULL,
              department TEXT NOT NULL,
              avatar TEXT NOT NULL,
              is_available INTEGER DEFAULT 1,
              last_active TEXT
            )
          `, (err) => {
            if (err) return reject(err);

            this.db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
              if (err) return reject(err);

              if (row.count === 0) {
                const seedData = [
                  ['Alice Vance', 'alice@company.com', 'Lead Designer', 'Design', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', 1, new Date().toISOString()],
                  ['Bob Miller', 'bob@company.com', 'Frontend Engineer', 'Engineering', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 0, new Date().toISOString()],
                  ['Charlie Chen', 'charlie@company.com', 'Product Manager', 'Product', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', 1, new Date().toISOString()],
                  ['Diana Prince', 'diana@company.com', 'Security Analyst', 'Security', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 1, new Date().toISOString()],
                  ['Evan Wright', 'evan@company.com', 'DevOps Engineer', 'Engineering', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150', 0, new Date().toISOString()]
                ];

                const stmt = this.db.prepare(`
                  INSERT INTO users (name, email, role, department, avatar, is_available, last_active)
                  VALUES (?, ?, ?, ?, ?, ?, ?)
                `);
                for (const user of seedData) {
                  stmt.run(user);
                }
                stmt.finalize((err) => {
                  if (err) return reject(err);
                  console.log('SQLite Database initialized & seeded.');
                  resolve();
                });
              } else {
                console.log('SQLite Database initialized with existing data.');
                resolve();
              }
            });
          });
        });
      });
    });
  }

  getAllUsers() {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM users', [], (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });
  }

  updateAvailability(id, isAvailable) {
    return new Promise((resolve, reject) => {
      const isAvailableVal = isAvailable ? 1 : 0;
      const lastActive = new Date().toISOString();
      this.db.run(
        'UPDATE users SET is_available = ?, last_active = ? WHERE id = ?',
        [isAvailableVal, lastActive, id],
        function(err) {
          if (err) return reject(err);
          if (this.changes === 0) return reject(new Error('User not found'));
          resolve({ id: parseInt(id), is_available: isAvailableVal, last_active: lastActive });
        }
      );
    });
  }

  createUser(user) {
    return new Promise((resolve, reject) => {
      const isAvailableVal = user.is_available !== undefined ? (user.is_available ? 1 : 0) : 1;
      const lastActive = new Date().toISOString();
      const avatar = user.avatar || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150`;
      
      this.db.run(
        `INSERT INTO users (name, email, role, department, avatar, is_available, last_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [user.name, user.email, user.role, user.department, avatar, isAvailableVal, lastActive],
        function(err) {
          if (err) return reject(err);
          resolve({
            id: this.lastID,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            avatar,
            is_available: isAvailableVal,
            last_active: lastActive
          });
        }
      );
    });
  }

  deleteUser(id) {
    return new Promise((resolve, reject) => {
      this.db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('User not found'));
        resolve({ success: true });
      });
    });
  }
}

// Load and export active database helper
let activeDb;

try {
  // Check if sqlite3 package can be resolved
  require.resolve('sqlite3');
  activeDb = new SQLiteDatabase();
} catch (e) {
  console.warn('WARNING: sqlite3 npm package is missing or failed to resolve. Falling back to JSON file database.');
  activeDb = new JSONDatabase();
}

module.exports = activeDb;
