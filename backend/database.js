// Importerer SQL Server-driveren
const sql = require('mssql');

// Indlæser databaseoplysninger fra .env
require('dotenv').config();

// Forbindelse til SQL Server på den anden computer
const config = {
    user: 'FDFAppLogin',
    password: process.env.DB_PASSWORD,
    server: '192.168.1.172',
    database: 'FDFPlanlægger',
    options: {
    encrypt: true,
    trustServerCertificate: true
},
connectionTimeout: 30000,
requestTimeout: 30000
};

// Funktion til at forbinde til databasen
async function connectToDatabase() {
    try {
        const pool = await sql.connect(config);

        console.log('Forbindelse til FDFPlanlaegger lykkedes!');

        return pool;
    } catch (error) {
        console.error('Fejl ved forbindelse til databasen:', error);
        throw error;
    }
}

// Gør forbindelsesfunktionen tilgængelig for andre filer
module.exports = {
    connectToDatabase
};
