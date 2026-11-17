// Importerer SQL Server-driveren
const sql = require('mssql');

// Indlæser databaseoplysninger fra .env
require('dotenv').config();

// Forbindelse til SQL Server på den anden computer
const config = {
    user: 'FDFAppLogin',
    password: process.env.DB_PASSWORD,
    server: '192.168.1.172',
    port: 1433,
    database: 'FDFPlanlægger',
    options: {
        encrypt: false,
        trustServerCertificate: true
    },
    connectionTimeout: 30000,
    requestTimeout: 30000
};

// Funktion til at forbinde til databasen
let pool;

async function connectToDatabase() {
    try {
        if (pool && pool.connected) {
            return pool;
        }

        pool = await new sql.ConnectionPool(config).connect();

        console.log('Forbindelse til FDFPlanlaegger lykkedes!');

        return pool;
    } catch (error) {
        console.error('Fejl ved forbindelse til databasen:', error);
        pool = null;
        throw error;
    }
}

// Gør forbindelsesfunktionen tilgængelig for andre filer
module.exports = {
    connectToDatabase
};
