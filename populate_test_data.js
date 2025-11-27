const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./taller.db');

// Marcas y modelos reales de motos
const motorcycles = [
    { marca: 'Honda', modelos: ['CB190R', 'CBR250R', 'XR150L', 'Wave 110', 'CRF250L', 'CB500X', 'Africa Twin', 'PCX150', 'CB650R', 'CBR600RR'] },
    { marca: 'Yamaha', modelos: ['MT-03', 'MT-07', 'MT-09', 'YZF-R3', 'YZF-R6', 'XTZ125', 'FZ16', 'Fazer 250', 'Tenere 700', 'NMAX'] },
    { marca: 'Suzuki', modelos: ['GSX-R150', 'GSX-S150', 'Gixxer 250', 'V-Strom 650', 'Hayabusa', 'DR650', 'GSX-R1000', 'Boulevard M109R', 'SV650', 'GN125'] },
    { marca: 'Kawasaki', modelos: ['Ninja 400', 'Ninja 650', 'Z400', 'Z650', 'Versys 650', 'KLX150', 'Ninja ZX-6R', 'Z900', 'Vulcan S', 'KX250'] },
    { marca: 'Bajaj', modelos: ['Pulsar NS200', 'Pulsar RS200', 'Dominar 400', 'Avenger 220', 'Pulsar 150', 'CT100', 'Platina 100', 'Boxer 150'] },
    { marca: 'KTM', modelos: ['Duke 200', 'Duke 390', 'RC 390', 'Adventure 390', '690 Duke', '790 Duke', '1290 Super Duke R', 'EXC 500'] },
    { marca: 'Royal Enfield', modelos: ['Classic 350', 'Meteor 350', 'Himalayan', 'Interceptor 650', 'Continental GT 650', 'Bullet 350'] },
    { marca: 'BMW', modelos: ['G310R', 'G310GS', 'F750GS', 'F850GS', 'R1250GS', 'S1000RR', 'R nineT', 'C400X'] },
    { marca: 'Ducati', modelos: ['Monster 797', 'Scrambler Icon', 'Panigale V2', 'Multistrada 950', 'Diavel 1260', 'Supersport 950'] },
    { marca: 'Harley-Davidson', modelos: ['Street 750', 'Iron 883', 'Sportster 1200', 'Fat Boy', 'Road King', 'Street Glide'] }
];

const nombres = [
    'Juan Pérez', 'María González', 'Carlos Rodríguez', 'Ana Martínez', 'Luis López',
    'Carmen Sánchez', 'José Ramírez', 'Laura Torres', 'Miguel Flores', 'Isabel Romero',
    'Francisco Díaz', 'Patricia Morales', 'Antonio Jiménez', 'Rosa Ruiz', 'Manuel Hernández',
    'Teresa Castro', 'Pedro Ortiz', 'Marta Vargas', 'Javier Ramos', 'Lucía Medina',
    'Diego Silva', 'Elena Guerrero', 'Andrés Mendoza', 'Sofía Navarro', 'Roberto Campos',
    'Gabriela Reyes', 'Fernando Vega', 'Claudia Cortés', 'Ricardo Herrera', 'Valentina Aguilar'
];

const fallas = [
    'No enciende',
    'Ruido extraño en el motor',
    'Frenos desgastados',
    'Cambio de aceite y filtro',
    'Problema con la cadena',
    'Batería descargada',
    'Luces no funcionan',
    'Fuga de aceite',
    'Neumáticos desgastados',
    'Embrague patina',
    'Carburador sucio',
    'Sistema eléctrico fallando',
    'Suspensión dura',
    'Escape roto',
    'Mantenimiento general',
    'Problema en el arranque',
    'Sobrecalentamiento',
    'Vibraciones excesivas',
    'Pérdida de potencia',
    'Ruido en la transmisión'
];

function generarPatente() {
    const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numeros = '0123456789';

    let patente = '';
    for (let i = 0; i < 3; i++) {
        patente += letras.charAt(Math.floor(Math.random() * letras.length));
    }
    patente += '-';
    for (let i = 0; i < 3; i++) {
        patente += numeros.charAt(Math.floor(Math.random() * numeros.length));
    }

    return patente;
}

function generarTelefono() {
    return `+56 9 ${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(1000 + Math.random() * 9000)}`;
}

function generarFechaAleatoria(diasAtras) {
    const ahora = new Date();
    const fecha = new Date(ahora.getTime() - (Math.random() * diasAtras * 24 * 60 * 60 * 1000));
    return fecha.toISOString();
}

console.log('Insertando 100 fichas de prueba...\n');

const patentesUsadas = new Set();

for (let i = 0; i < 100; i++) {
    // Generar patente única
    let patente;
    do {
        patente = generarPatente();
    } while (patentesUsadas.has(patente));
    patentesUsadas.add(patente);

    // Seleccionar marca y modelo aleatorio
    const motoData = motorcycles[Math.floor(Math.random() * motorcycles.length)];
    const marca = motoData.marca;
    const modelo = motoData.modelos[Math.floor(Math.random() * motoData.modelos.length)];

    // Seleccionar cliente y falla aleatoria
    const cliente = nombres[Math.floor(Math.random() * nombres.length)];
    const telefono = generarTelefono();
    const descripcionFalla = fallas[Math.floor(Math.random() * fallas.length)];

    // Fecha de ingreso (últimos 60 días)
    const fechaIngreso = generarFechaAleatoria(60);

    // 70% de probabilidad de estar entregado
    const estaEntregado = Math.random() < 0.7;
    const estado = estaEntregado ? 'Entregado' : 'Pendiente';

    let fechaEntrega = null;
    let trabajoRealizado = null;

    if (estaEntregado) {
        // Fecha de entrega posterior al ingreso
        const ingresoDate = new Date(fechaIngreso);
        const diasDespues = Math.floor(1 + Math.random() * 14); // 1-14 días después
        fechaEntrega = new Date(ingresoDate.getTime() + (diasDespues * 24 * 60 * 60 * 1000)).toISOString();

        trabajoRealizado = `Se realizó ${descripcionFalla.toLowerCase()}. Revisión completa del sistema. Pruebas de funcionamiento OK.`;
    }

    const sql = `INSERT INTO motos (patente, marca, modelo, cliente, telefono, descripcion_falla, fecha_ingreso, fecha_entrega, estado, trabajo_realizado)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    db.run(sql, [patente, marca, modelo, cliente, telefono, descripcionFalla, fechaIngreso, fechaEntrega, estado, trabajoRealizado], (err) => {
        if (err) {
            console.error(`Error insertando ${patente}:`, err.message);
        } else {
            console.log(`✓ ${i + 1}/100 - ${patente} - ${marca} ${modelo} - ${cliente}`);
        }
    });
}

// Cerrar la base de datos después de todas las inserciones
setTimeout(() => {
    db.close((err) => {
        if (err) {
            console.error('Error cerrando la base de datos:', err.message);
        } else {
            console.log('\n✓ Base de datos cerrada correctamente.');
            console.log('✓ 100 fichas insertadas exitosamente!');
        }
    });
}, 2000);
