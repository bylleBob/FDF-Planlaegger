
// Importerer SQL Server-driveren
const sql = require('mssql');
const path = require('path');
// Importerer filsystemmodulet
const fs = require('fs');
// Definerer stien til .env-filen
const envPath = path.join(__dirname, '.env');
// Indlæser miljøvariabler fra .env-filen
require('dotenv').config({
    path: envPath,
    override: true
});
// Logger miljøvariabler for fejlfinding
console.log('ENV-fil findes:', fs.existsSync(envPath));
console.log('ENV-sti:', envPath);
console.log('DB_SERVER:', process.env.DB_SERVER || 'MANGLER');
console.log('DB_USER indlæst:', !!process.env.DB_USER);
console.log('DB_PASSWORD indlæst:', !!process.env.DB_PASSWORD);
console.log('DB_NAME:', process.env.DB_NAME || 'MANGLER');

// Forbindelse til SQL Server på den anden computer
const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    port: parseInt(process.env.DB_PORT || '1433', 10),
    database: process.env.DB_NAME,
    options: {
        encrypt: false,
        trustServerCertificate: true
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    },
    connectionTimeout: 30000,
    requestTimeout: 30000
};

// Funktion til at forbinde til databasen
let pool;
let poolPromise;

async function connectToDatabase() {
    // Genbruger en eksisterende forbindelse
    if (pool && pool.connected) {
        return pool;
    }

    // Venter på en forbindelse, der allerede er ved at blive oprettet
    if (poolPromise) {
        return poolPromise;
    }

    // Opretter kun én forbindelsespulje
    pool = new sql.ConnectionPool(config);

    poolPromise = pool.connect()
        .then((connectedPool) => {
            console.log('Forbindelse til FDFPlanlaegger lykkedes!');
            return connectedPool;
        })
        .catch((error) => {
            console.error('Fejl ved forbindelse til databasen:', error);
            pool = null;
            throw error;
        })
        .finally(() => {
            poolPromise = null;
        });

    return poolPromise;
}

// Gør forbindelsesfunktionen tilgængelig for andre filer
module.exports = {
    connectToDatabase
};
