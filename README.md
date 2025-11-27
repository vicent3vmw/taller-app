# Aplicación Taller de Motos

Sistema de gestión para talleres de motocicletas con autenticación, multi-tenancy y gestión de clientes.

## Características

- 🔐 Autenticación de usuarios
- 👥 Multi-tenancy (cada taller tiene sus propios datos)
- 📋 Gestión de fichas de trabajo
- 👤 Gestión de clientes
- 📊 Exportación a Excel
- 🖨️ Fichas imprimibles

## Instalación

```bash
# Clonar el repositorio
git clone https://github.com/TU-USUARIO/taller-motos.git
cd taller-motos

# Instalar dependencias
npm install

# Iniciar el servidor
npm start
```

## Configuración

La aplicación usa SQLite por defecto. Para producción, considera migrar a PostgreSQL.

### Variables de Entorno (Producción)

Crea un archivo `.env`:

```env
PORT=3000
NODE_ENV=production
SESSION_SECRET=tu-clave-secreta-muy-larga
```

## Uso

1. Accede a `http://localhost:3000`
2. Regístrate con tu taller
3. Comienza a registrar motos y clientes

## Tecnologías

- Node.js + Express
- SQLite3
- Vanilla JavaScript
- CSS personalizado

## Licencia

MIT
