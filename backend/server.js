
// Importerer de pakker, som backend-serveren skal bruge
const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Importerer funktionen til at forbinde med databasen
const { connectToDatabase } = require('./database');

// Opretter backend-serveren
const app = express();

// Tillader kommunikation mellem mobilappen og backend-serveren
app.use(cors());

// Gør det muligt at modtage JSON-data fra mobilappen
app.use(express.json());

// Tester om backend-serveren fungerer
app.get('/', (req, res) => {
    res.json({
        message: 'FDF Planlaegger backend fungerer!'
    });
});

// Henter alle grupper fra databasen
app.get('/groups', async (req, res) => {
    try {
        const pool = await connectToDatabase();

        const result = await pool.request().query(
            'SELECT * FROM Groups ORDER BY SortOrder'
        );

        res.json(result.recordset);

    } catch (error) {
        console.error('Fejl ved hentning af grupper:', error);
        res.status(500).json({
            error: 'Kunne ikke hente grupper'
        });
    }
});

// Henter alle aktive ledere fra databasen
app.get('/leaders', async (req, res) => {
    try {
        const pool = await connectToDatabase();

        const result = await pool.request().query(`
            SELECT LeaderId, Name, IsActive
            FROM Leaders
            WHERE IsActive = 1
            ORDER BY Name
        `);

        res.json(result.recordset);

    } catch (error) {
        console.error('Fejl ved hentning af ledere:', error);
        res.status(500).json({
            error: 'Kunne ikke hente ledere'
        });
    }
});

// Opretter en ny leder i databasen
app.post('/leaders', async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                error: 'Lederens navn skal udfyldes'
            });
        }

        const pool = await connectToDatabase();

        const result = await pool.request()
            .input('name', require('mssql').NVarChar, name.trim())
            .query(`
                INSERT INTO Leaders (Name, IsActive)
                OUTPUT INSERTED.LeaderId, INSERTED.Name, INSERTED.IsActive
                VALUES (@name, 1)
            `);

        res.status(201).json(result.recordset[0]);

    } catch (error) {
        console.error('Fejl ved oprettelse af leder:', error);
        res.status(500).json({
            error: 'Kunne ikke oprette leder'
        });
    }
});

// Henter lederne, der er tilknyttet en bestemt gruppe
app.get('/groups/:id/leaders', async (req, res) => {
    try {
        const pool = await connectToDatabase();

        const result = await pool.request()
            .input('groupId', require('mssql').Int, req.params.id)
            .query(`
                SELECT Leaders.LeaderId, Leaders.Name
                FROM Leaders
                INNER JOIN LeaderGroups
                    ON Leaders.LeaderId = LeaderGroups.LeaderId
                WHERE LeaderGroups.GroupId = @groupId
                AND Leaders.IsActive = 1
                ORDER BY Leaders.Name
            `);

        res.json(result.recordset);

    } catch (error) {
        console.error('Fejl ved hentning af ledere:', error);
        res.status(500).json({
            error: 'Kunne ikke hente ledere'
        });
    }
});

// Vælger porten til backend-serveren
const PORT = process.env.PORT || 3000;

// Starter backend-serveren
app.listen(PORT, '0.0.0.0', () => {
    console.log(`FDF Planlaegger backend kører på port ${PORT}`);
});
