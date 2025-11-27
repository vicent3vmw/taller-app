const http = require('http');

// Helper to make requests with cookies
let cookie = null;

function request(method, path, body = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        if (cookie) {
            options.headers['Cookie'] = cookie;
        }

        const req = http.request(options, (res) => {
            if (res.headers['set-cookie']) {
                cookie = res.headers['set-cookie'][0].split(';')[0];
            }

            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, body: JSON.parse(data) });
                } catch (e) {
                    resolve({ status: res.statusCode, body: data });
                }
            });
        });

        req.on('error', reject);

        if (body) {
            req.write(JSON.stringify(body));
        }
        req.end();
    });
}

async function runTests() {
    console.log('--- Starting Verification ---');

    // 1. Register User A
    const userA = `userA_${Date.now()}`;
    console.log(`\n1. Registering ${userA}...`);
    let res = await request('POST', '/api/auth/register', { username: userA, password: 'password', workshop_name: 'Taller A' });
    console.log('Status:', res.status, res.body.message);

    // 2. Login User A
    console.log(`\n2. Logging in ${userA}...`);
    res = await request('POST', '/api/auth/login', { username: userA, password: 'password' });
    console.log('Status:', res.status, res.body.message);

    // 3. Create Moto for User A
    console.log('\n3. Creating Moto for User A...');
    res = await request('POST', '/api/motos', {
        patente: 'AAA-111',
        marca: 'Honda',
        modelo: 'CB1',
        cliente: 'Cliente A',
        telefono: '123',
        descripcion_falla: 'Falla A',
        email: 'clienteA@test.com'
    });
    console.log('Status:', res.status, res.body.message);

    // 4. List Motos for User A
    console.log('\n4. Listing Motos for User A...');
    res = await request('GET', '/api/motos');
    console.log('Count:', res.body.data.length);
    if (res.body.data.length !== 1) console.error('FAIL: Expected 1 moto');

    // 5. Logout
    console.log('\n5. Logging out...');
    res = await request('POST', '/api/auth/logout');
    cookie = null; // Clear cookie client-side
    console.log('Status:', res.status, res.body.message);

    // 6. Register User B
    const userB = `userB_${Date.now()}`;
    console.log(`\n6. Registering ${userB}...`);
    res = await request('POST', '/api/auth/register', { username: userB, password: 'password', workshop_name: 'Taller B' });
    console.log('Status:', res.status, res.body.message);

    // 7. Login User B
    console.log(`\n7. Logging in ${userB}...`);
    res = await request('POST', '/api/auth/login', { username: userB, password: 'password' });
    console.log('Status:', res.status, res.body.message);

    // 8. List Motos for User B (Should be 0)
    console.log('\n8. Listing Motos for User B...');
    res = await request('GET', '/api/motos');
    console.log('Count:', res.body.data.length);
    if (res.body.data.length !== 0) console.error('FAIL: Expected 0 motos for new user');
    else console.log('SUCCESS: Data isolation verified');

    // 9. Check Clients for User A (Login again)
    console.log('\n9. Checking Clients for User A...');
    // Logout B
    await request('POST', '/api/auth/logout');
    cookie = null;
    // Login A
    await request('POST', '/api/auth/login', { username: userA, password: 'password' });
    res = await request('GET', '/api/clients');
    console.log('Clients Count:', res.body.data.length);
    console.log('Client Email:', res.body.data[0].email);
    if (res.body.data[0].email === 'clienteA@test.com') console.log('SUCCESS: Client email verified');

    console.log('\n--- Verification Complete ---');
}

runTests().catch(console.error);
