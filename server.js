const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');
const session = require('express-session');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: 'taller-motos-secret-key', // En producción usar variable de entorno
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // En producción true con HTTPS
}));

// Base de datos SQLite
const db = new sqlite3.Database('./taller.db', (err) => {
    if (err) {
        console.error('Error al conectar con la base de datos:', err.message);
    } else {
        console.log('Conectado a la base de datos SQLite.');
        crearTablas();
    }
});

function crearTablas() {
    // Tabla Usuarios (Talleres)
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        workshop_name TEXT
    )`);

    // Tabla Clientes
    db.run(`CREATE TABLE IF NOT EXISTS clients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        nombre TEXT NOT NULL,
        email TEXT,
        telefono TEXT,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    // Tabla Motos (Actualizada)
    db.run(`CREATE TABLE IF NOT EXISTS motos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        client_id INTEGER,
        patente TEXT NOT NULL,
        marca TEXT,
        modelo TEXT,
        cliente TEXT,
        telefono TEXT,
        descripcion_falla TEXT,
        trabajo_realizado TEXT,
        fecha_ingreso DATETIME DEFAULT CURRENT_TIMESTAMP,
        fecha_entrega DATETIME,
        estado TEXT DEFAULT 'Pendiente',
        FOREIGN KEY(user_id) REFERENCES users(id),
        FOREIGN KEY(client_id) REFERENCES clients(id)
    )`, (err) => {
        if (!err) {
            // Migraciones para tablas existentes
            const columnsToAdd = [
                { name: 'trabajo_realizado', type: 'TEXT' },
                { name: 'fecha_entrega', type: 'DATETIME' },
                { name: 'user_id', type: 'INTEGER' },
                { name: 'client_id', type: 'INTEGER' }
            ];

            columnsToAdd.forEach(col => {
                db.run(`ALTER TABLE motos ADD COLUMN ${col.name} ${col.type}`, (err) => {
                    if (err && !err.message.includes("duplicate column name")) {
                        // Ignorar error si columna existe
                    }
                });
            });
        }
    });
}

// Middleware de Autenticación
const requireAuth = (req, res, next) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'No autorizado' });
    }
    next();
};

// Endpoints de Autenticación

// Registro
app.post('/api/auth/register', async (req, res) => {
    const { username, password, workshop_name } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        db.run(`INSERT INTO users (username, password, workshop_name) VALUES (?, ?, ?)`,
            [username, hashedPassword, workshop_name],
            function (err) {
                if (err) {
                    return res.status(400).json({ error: 'Usuario ya existe o error en datos' });
                }
                req.session.userId = this.lastID;
                res.json({ message: 'Registro exitoso', user: { id: this.lastID, username, workshop_name } });
            }
        );
    } catch (e) {
        res.status(500).json({ error: 'Error en servidor' });
    }
});

// Login
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ?`, [username], async (err, user) => {
        if (err || !user) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }
        const match = await bcrypt.compare(password, user.password);
        if (match) {
            req.session.userId = user.id;
            res.json({ message: 'Login exitoso', user: { id: user.id, username: user.username, workshop_name: user.workshop_name } });
        } else {
            res.status(401).json({ error: 'Credenciales inválidas' });
        }
    });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: 'Logout exitoso' });
});

// Check Session
app.get('/api/auth/me', (req, res) => {
    if (req.session.userId) {
        db.get(`SELECT id, username, workshop_name FROM users WHERE id = ?`, [req.session.userId], (err, user) => {
            if (user) res.json({ user });
            else res.status(401).json({ error: 'Sesión inválida' });
        });
    } else {
        res.status(401).json({ error: 'No autenticado' });
    }
});

// Endpoints de Motos (Protegidos)

// Obtener todas las motos del usuario actual
app.get('/api/motos', requireAuth, (req, res) => {
    db.all(`SELECT m.*, c.email as client_email 
            FROM motos m 
            LEFT JOIN clients c ON m.client_id = c.id 
            WHERE m.user_id = ? 
            ORDER BY m.fecha_ingreso DESC`,
        [req.session.userId], (err, rows) => {
            if (err) {
                res.status(400).json({ "error": err.message });
                return;
            }
            res.json({
                "message": "success",
                "data": rows
            });
        });
});

// Registrar nueva moto
app.post('/api/motos', requireAuth, (req, res) => {
    const { patente, marca, modelo, cliente, telefono, descripcion_falla, email } = req.body;
    const userId = req.session.userId;

    // 1. Buscar o Crear Cliente
    db.get(`SELECT id FROM clients WHERE user_id = ? AND (nombre = ? OR email = ?)`,
        [userId, cliente, email], (err, row) => {

            if (err) return res.status(500).json({ error: err.message });

            let clientId = row ? row.id : null;

            const proceedToCreateMoto = (cId) => {
                const sql = `INSERT INTO motos (user_id, client_id, patente, marca, modelo, cliente, telefono, descripcion_falla) VALUES (?,?,?,?,?,?,?,?)`;
                const params = [userId, cId, patente, marca, modelo, cliente, telefono, descripcion_falla];

                db.run(sql, params, function (err, result) {
                    if (err) {
                        res.status(400).json({ "error": err.message });
                        return;
                    }
                    res.json({
                        "message": "success",
                        "data": { id: this.lastID },
                        "id": this.lastID
                    });
                });
            };

            if (!clientId) {
                // Crear nuevo cliente
                db.run(`INSERT INTO clients (user_id, nombre, email, telefono) VALUES (?, ?, ?, ?)`,
                    [userId, cliente, email, telefono],
                    function (err) {
                        if (err) return res.status(500).json({ error: err.message });
                        proceedToCreateMoto(this.lastID);
                    }
                );
            } else {
                // Actualizar cliente existente si es necesario (opcional, por ahora solo usamos el ID)
                proceedToCreateMoto(clientId);
            }
        });
});

// Obtener una moto específica por ID (Verificar propiedad)
app.get('/api/motos/:id', requireAuth, (req, res) => {
    db.get(`SELECT m.*, c.email as client_email 
            FROM motos m 
            LEFT JOIN clients c ON m.client_id = c.id 
            WHERE m.id = ? AND m.user_id = ?`,
        [req.params.id, req.session.userId], (err, row) => {
            if (err) {
                res.status(400).json({ "error": err.message });
                return;
            }
            if (!row) {
                res.status(404).json({ "error": "Moto no encontrada o acceso denegado" });
                return;
            }
            res.json({
                "message": "success",
                "data": row
            });
        });
});

// Actualizar estado y trabajo realizado
app.put('/api/motos/:id', requireAuth, (req, res) => {
    const { estado, trabajo_realizado } = req.body;
    const userId = req.session.userId;

    // Verificar propiedad antes de actualizar
    db.get(`SELECT id FROM motos WHERE id = ? AND user_id = ?`, [req.params.id, userId], (err, row) => {
        if (!row) return res.status(404).json({ error: 'Moto no encontrada o acceso denegado' });

        let sql, params;
        if (estado === 'Entregado') {
            sql = `UPDATE motos SET estado = ?, trabajo_realizado = ?, fecha_entrega = CURRENT_TIMESTAMP WHERE id = ?`;
            params = [estado, trabajo_realizado, req.params.id];
        } else {
            sql = `UPDATE motos SET estado = ?, trabajo_realizado = ? WHERE id = ?`;
            params = [estado, trabajo_realizado, req.params.id];
        }

        db.run(sql, params, function (err, result) {
            if (err) {
                res.status(400).json({ "error": err.message });
                return;
            }
            res.json({
                message: "success",
                data: req.body,
                changes: this.changes
            });
        });
    });
});

// Eliminar una moto
app.delete('/api/motos/:id', requireAuth, (req, res) => {
    const userId = req.session.userId;
    db.run("DELETE FROM motos WHERE id = ? AND user_id = ?", [req.params.id, userId], function (err) {
        if (err) {
            res.status(400).json({ "error": err.message });
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ "error": "Moto no encontrada o acceso denegado" });
            return;
        }
        res.json({
            message: "deleted",
            changes: this.changes
        });
    });
});

// Endpoints de Clientes
app.get('/api/clients', requireAuth, (req, res) => {
    db.all(`SELECT * FROM clients WHERE user_id = ?`, [req.session.userId], (err, rows) => {
        if (err) return res.status(400).json({ error: err.message });
        res.json({ data: rows });
    });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
