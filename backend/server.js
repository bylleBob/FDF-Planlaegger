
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

// Henter alle ledere, der er tilknyttet en bestemt gruppe.
app.get('/groups/:groupId/leaders', async (req, res) => {
    try {
        const groupId = parseInt(req.params.groupId, 10);

        if (isNaN(groupId)) {
            return res.status(400).json({
                error: 'Ugyldigt gruppe-id'
            });
        }

        const pool = await connectToDatabase();

        const result = await pool.request()
            .input('groupId', require('mssql').Int, groupId)
            .query(`
                SELECT L.LeaderId, L.Name, L.IsActive
                FROM Leaders L
                INNER JOIN LeaderGroups LG
                    ON L.LeaderId = LG.LeaderId
                WHERE LG.GroupId = @groupId
                  AND L.IsActive = 1
                ORDER BY L.Name
            `);

        res.json(result.recordset);

    } catch (error) {
        console.error('Fejl ved hentning af gruppens ledere:', error);
        res.status(500).json({
            error: 'Kunne ikke hente gruppens ledere'
        });
    }
});

// Tilføjer en leder til en bestemt gruppe.
app.post('/groups/:groupId/leaders', async (req, res) => {
    try {
        const groupId = parseInt(req.params.groupId, 10);
        const leaderId = parseInt(req.body.leaderId, 10);

        if (isNaN(groupId) || isNaN(leaderId)) {
            return res.status(400).json({
                error: 'Ugyldigt gruppe-id eller leder-id'
            });
        }

        const pool = await connectToDatabase();

        const existing = await pool.request()
            .input('groupId', require('mssql').Int, groupId)
            .input('leaderId', require('mssql').Int, leaderId)
            .query(`
                SELECT *
                FROM LeaderGroups
                WHERE GroupId = @groupId
                  AND LeaderId = @leaderId
            `);

        if (existing.recordset.length > 0) {
            return res.status(409).json({
                error: 'Lederen er allerede tilknyttet gruppen'
            });
        }

        await pool.request()
            .input('groupId', require('mssql').Int, groupId)
            .input('leaderId', require('mssql').Int, leaderId)
            .query(`
                INSERT INTO LeaderGroups (LeaderId, GroupId)
                VALUES (@leaderId, @groupId)
            `);

        res.status(201).json({
            message: 'Lederen er tilføjet til gruppen'
        });

    } catch (error) {
        console.error('Fejl ved tilknytning af leder:', error);
        res.status(500).json({
            error: 'Kunne ikke tilføje lederen'
        });
    }
});

// Fjerner en leder fra en gruppe.
app.delete('/groups/:groupId/leaders/:leaderId', async (req, res) => {
    try {
        const groupId = parseInt(req.params.groupId, 10);
        const leaderId = parseInt(req.params.leaderId, 10);

        if (isNaN(groupId) || isNaN(leaderId)) {
            return res.status(400).json({
                error: 'Ugyldigt gruppe-id eller leder-id'
            });
        }

        const pool = await connectToDatabase();

        const result = await pool.request()
            .input('groupId', require('mssql').Int, groupId)
            .input('leaderId', require('mssql').Int, leaderId)
            .query(`
                DELETE FROM LeaderGroups
                WHERE GroupId = @groupId
                  AND LeaderId = @leaderId
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                error: 'Tilknytningen blev ikke fundet'
            });
        }

        res.json({
            message: 'Lederen er fjernet fra gruppen'
        });

    } catch (error) {
        console.error('Fejl ved fjernelse af leder:', error);
        res.status(500).json({
            error: 'Kunne ikke fjerne lederen fra gruppen'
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

// Sletter en leder og lederens tilknytninger.
app.delete('/leaders/:id', async (req, res) => {
    const transaction = new (require('mssql').Transaction)(
        await connectToDatabase()
    );

    try {
        const leaderId = parseInt(req.params.id, 10);

        await transaction.begin();

        // Fjerner lederens tilknytninger til grupper.
        await transaction.request()
            .input('leaderId', require('mssql').Int, leaderId)
            .query(`
                DELETE FROM LeaderGroups
                WHERE LeaderId = @leaderId
            `);

        // Fjerner lederens tilknytninger til aktiviteter.
        await transaction.request()
            .input('leaderId', require('mssql').Int, leaderId)
            .query(`
                DELETE FROM ActivityLeaders
                WHERE LeaderId = @leaderId
            `);

        // Sletter selve lederen.
        const result = await transaction.request()
            .input('leaderId', require('mssql').Int, leaderId)
            .query(`
                DELETE FROM Leaders
                WHERE LeaderId = @leaderId
            `);

        if (result.rowsAffected[0] === 0) {
            await transaction.rollback();
            return res.status(404).json({
                error: 'Lederen blev ikke fundet'
            });
        }

        await transaction.commit();

        res.json({ message: 'Lederen er slettet' });

    } catch (error) {
        await transaction.rollback();
        console.error('Fejl ved sletning af leder:', error);

        res.status(500).json({
            error: 'Kunne ikke slette lederen'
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
