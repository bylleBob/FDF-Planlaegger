
// Importerer funktionen til databaseforbindelsen
const { connectToDatabase } = require('./database');

// Tester forbindelsen til SQL Server
async function testDatabase() {

    console.log('DB_USER:', process.env.DB_USER);
    console.log('DB_PASSWORD indlæst:', Boolean(process.env.DB_PASSWORD));
    console.log('DB_PASSWORD længde:', process.env.DB_PASSWORD?.length);

    try {
        // Opretter forbindelse til databasen
        const pool = await connectToDatabase();

        // Undersøger hvilken database vi er forbundet til
        const result = await pool.request().query(
            'SELECT DB_NAME() AS DatabaseName'
        );

        // Viser databasenavnet i terminalen
        console.log('Vi er forbundet til:', result.recordset[0].DatabaseName);

        // Lukker forbindelsen efter testen
        await pool.close();

    } catch (error) {
        console.error('Database-testen mislykkedes:', error.message);
        process.exitCode = 1;
    }
}

// Starter testen
testDatabase();
