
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
            error: 'Kunne ikke hente grupper',
            details: error.message,
            code: error.code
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
        // Tjekker om lederen blev fundet og slettet
        if (result.rowsAffected[0] === 0) {
            await transaction.rollback();
            return res.status(404).json({
                error: 'Lederen blev ikke fundet'
            });
        }
        // Bekræfter transaktionen
        await transaction.commit();

        // Sender en succesbesked tilbage til klienten
        res.json({ message: 'Lederen er slettet' });

        // Logger en succesbesked til konsollen
    } catch (error) {
        await transaction.rollback();
        console.error('Fejl ved sletning af leder:', error);

        // Sender en fejlbesked tilbage til klienten
        res.status(500).json({
            error: 'Kunne ikke slette lederen'
        });
    }
});

// Henter lederne, der er tilknyttet en bestemt gruppe
app.get('/groups/:id/leaders', async (req, res) => {
    try {
        const pool = await connectToDatabase();
        // Henter lederne, der er tilknyttet den angivne gruppe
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
        // Sender resultatet tilbage til klienten
        res.json(result.recordset);

    // Logger en fejl, hvis der opstår en fejl under forespørgslen            
    } catch (error) {
        console.error('Fejl ved hentning af ledere:', error);
        res.status(500).json({
            error: 'Kunne ikke hente ledere'
        });
    }
});


// Henter alle aktiviteter fra databasen.
app.get('/activities', async (req, res) => {
    try {
        const pool = await connectToDatabase();
        // Henter alle aktiviteter fra databasen og formaterer dato og tid korrekt
        const result = await pool.request().query(`
            SELECT
                ActivityId AS id,
                Name AS name,
                CONVERT(varchar(10), StartDate, 105) AS startDate,
                CONVERT(varchar(10), EndDate, 105) AS endDate,
                CONVERT(varchar(5), StartTime, 108) AS startTime,
                CONVERT(varchar(5), EndTime, 108) AS endTime,
                Location AS location,
                Description AS description
            FROM Activities
            ORDER BY StartDate, StartTime
        `);

        // Sender resultatet tilbage til klienten    
        res.json(result.recordset);
    } catch (error) {
        console.error('Fejl ved hentning af aktiviteter:', error);
        res.status(500).json({
            error: 'Kunne ikke hente aktiviteter',
            details: error.message
        });
    }
});
    // Opretter en ny aktivitet i databasen.
    app.post('/activities', async (req, res) => {
        try {

            // Importerer sql-pakken til at arbejde med SQL Server
            const sql = require('mssql');
            const {
                name,
                startDate,
                endDate,
                startTime,
                endTime,
                location,
                description,
                groups
            } = req.body;

            console.log('MODTAGET AKTIVITET:', req.body);

            // Tjekker om navnet på aktiviteten er gyldigt
            if (!name || !name.trim()) {
                return res.status(400).json({
                    error: 'Aktiviteten skal have et navn'
                });
            }

            // Opretter forbindelse til databasen
            const pool = await connectToDatabase();

            // Indsætter den nye aktivitet i databasen og henter det genererede ActivityId
            const result = await pool.request()
                .input('name', sql.NVarChar(255), name.trim())
                .input('startDate', sql.VarChar(10), startDate)
                .input('endDate', sql.VarChar(10), endDate)
                .input('startTime', sql.VarChar(5), startTime)
                .input('endTime', sql.VarChar(5), endTime)
                .input('location', sql.NVarChar(255), location || '')
                .input('description', sql.NVarChar(sql.MAX), description || '')
                .query(`
                    INSERT INTO Activities
                        (Name, StartDate, EndDate, StartTime, EndTime,
                        Location, Description, CreatedAt)
                    OUTPUT INSERTED.ActivityId AS id
                    VALUES (
                        @name,
                        CONVERT(date, @startDate, 105),
                        CONVERT(date, @endDate, 105),
                        CONVERT(time, @startTime),
                        CONVERT(time, @endTime),
                        @location,
                        @description,
                        SYSDATETIME()
                    )
                `);
            // Henter det genererede ActivityId fra resultatet af indsættelsen
            const activityId = result.recordset[0].id;

            // Tilføjer de valgte grupper til den nye aktivitet        
            for (const groupName of groups || []) {
                await pool.request()
                    .input('activityId', sql.Int, activityId)
                    .input('groupName', sql.NVarChar(255), groupName)
                    .query(`
                        INSERT INTO ActivityGroups (ActivityId, GroupId)
                        SELECT @activityId, GroupId
                        FROM Groups
                        WHERE Name = @groupName
                        AND IsParticipantGroup = 1
                    `);
            }

            // Sender en succesbesked tilbage til klienten med det nye ActivityId
            res.status(201).json({
                message: 'Aktiviteten er oprettet',
                id: activityId
            });

            // Logger en succesbesked til konsollen
        } catch (error) {
            console.error('Fejl ved oprettelse af aktivitet:', error);
            res.status(500).json({
                error: 'Kunne ikke oprette aktivitet',
                details: error.message
            });
        }
    });

 // Opdaterer en eksisterende aktivitet i databasen.
    app.put('/activities/:id', async (req, res) => {
        const sql = require('mssql');
        let transaction;

        // Starter en transaktion for at sikre, at alle opdateringer sker atomisk
        try {
            const activityId = Number(req.params.id);
            const {
                name,
                startDate,
                endDate,
                startTime,
                endTime,
                location,
                description,
                groups
            } = req.body;

            // Tjekker om de nødvendige oplysninger er gyldige
            if (
                !Number.isInteger(activityId) ||
                !name ||
                !name.trim()
            ) {
                return res.status(400).json({
                    error: 'Aktivitetens oplysninger er ugyldige'
                });
            }

            // Opretter forbindelse til databasen og starter en transaktion
            const pool = await connectToDatabase();
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            // Opdaterer aktiviteten i databasen med de nye oplysninger
            const result = await new sql.Request(transaction)
                .input('id', sql.Int, activityId)
                .input('name', sql.NVarChar(255), name.trim())
                .input('startDate', sql.VarChar(10), startDate)
                .input('endDate', sql.VarChar(10), endDate)
                .input('startTime', sql.VarChar(5), startTime)
                .input('endTime', sql.VarChar(5), endTime)
                .input('location', sql.NVarChar(255), location || '')
                .input('description', sql.NVarChar(sql.MAX), description || '')
                .query(`
                    UPDATE Activities
                    SET
                        Name = @name,
                        StartDate = CONVERT(date, @startDate, 105),
                        EndDate = CONVERT(date, @endDate, 105),
                        StartTime = CONVERT(time, @startTime),
                        EndTime = CONVERT(time, @endTime),
                        Location = @location,
                        Description = @description
                    WHERE ActivityId = @id
                `);

            // Tjekker om aktiviteten blev fundet og opdateret
            if (result.rowsAffected[0] === 0) {
                await transaction.rollback();
                return res.status(404).json({
                    error: 'Aktiviteten blev ikke fundet'
                });
            }
            // Fjerner alle eksisterende gruppe-tilknytninger for aktiviteten
            await new sql.Request(transaction)
                .input('id', sql.Int, activityId)
                .query(`
                    DELETE FROM ActivityGroups
                    WHERE ActivityId = @id
                `);

            // Tilføjer de valgte grupper til aktiviteten
            for (const groupName of groups || []) {
                const groupResult = await new sql.Request(transaction)
                    .input('id', sql.Int, activityId)
                    .input('groupName', sql.NVarChar(255), groupName)
                    .query(`
                        INSERT INTO ActivityGroups (ActivityId, GroupId)
                        SELECT @id, GroupId
                        FROM Groups
                        WHERE Name = @groupName
                        AND IsParticipantGroup = 1
                    `);

                // Tjekker om gruppen blev fundet og tilføjet korrekt        
                if (groupResult.rowsAffected[0] === 0) {
                    throw new Error(`Holdet "${groupName}" blev ikke fundet`);
                }
            }
            // Bekræfter transaktionen, hvis alt gik godt
            await transaction.commit();
            // Sender en succesbesked tilbage til klienten
            res.json({
                message: 'Aktiviteten er opdateret'
            });
            // Logger en succesbesked til konsollen½
        } catch (error) {
            if (transaction) {
                try {
                    await transaction.rollback();
                } catch (rollbackError) {
                    console.error('Fejl ved rollback:', rollbackError);
                }
            }
            // Logger en fejl, hvis der opstår en fejl under opdateringen
            console.error('Fejl ved opdatering af aktivitet:', error);
            // Sender en fejlbesked tilbage til klienten
            res.status(500).json({
                error: 'Kunne ikke opdatere aktivitet',
                details: error.message
            });
        }
    });


    // Sletter en aktivitet fra databasen.
app.delete('/activities/:id', async (req, res) => {
    const sql = require('mssql');
    let transaction;
    // Starter en transaktion for at sikre, at alle sletninger sker atomisk
    try {
        const activityId = Number(req.params.id);
        // Tjekker om aktivitets-ID'et er gyldigt
        if (
        !Number.isInteger(activityId) ||
        activityId < 1 ||
        activityId > 2147483647
    ) {
        return res.status(400).json({
            error: 'Ugyldigt aktivitets-ID. ID skal være et gyldigt database-ID.'
        });
}
        // Opretter forbindelse til databasen og starter en transaktion
        const pool = await connectToDatabase();
        transaction = new sql.Transaction(pool);
        await transaction.begin();
        // Sletter alle tilknytninger til grupper og ledere for aktiviteten, samt selve aktiviteten
        await new sql.Request(transaction)
            .input('id', sql.Int, activityId)
            .query(`
                DELETE FROM ActivityGroups
                WHERE ActivityId = @id;

                DELETE FROM ActivityLeaders
                WHERE ActivityId = @id;

                DELETE FROM Activities
                WHERE ActivityId = @id;
            `);
        // Bekræfter transaktionen, hvis alt gik godt
        await transaction.commit();
        // Sender en succesbesked tilbage til klienten
        res.json({
            message: 'Aktiviteten er slettet'
        });
        // Logger en succesbesked til konsollen
    } catch (error) {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch (rollbackError) {
                console.error('Fejl ved rollback:', rollbackError);
            }
        }
        // Logger en fejl, hvis der opstår en fejl under sletningen
        console.error('Fejl ved sletning af aktivitet:', error);
        // Sender en fejlbesked tilbage til klienten
        res.status(500).json({
            error: 'Kunne ikke slette aktivitet',
            details: error.message
        });
    }
});


// Vælger porten til backend-serveren
const PORT = process.env.PORT || 3000;


// Hjælpefunktion: Gemmer deltagerantallene for en lejr.
async function gemLejrDeltagerantal(transaction, campId, participants) {
    const sql = require('mssql');

    for (const [groupName, rawCount] of Object.entries(participants || {})) {
        const count = Number(rawCount);

        if (!Number.isInteger(count) || count < 0) {
            throw new Error(`Ugyldigt deltagerantal for ${groupName}`);
        }

        const result = await new sql.Request(transaction)
            .input('campId', sql.Int, campId)
            .input('groupName', sql.NVarChar(255), groupName)
            .input('count', sql.Int, count)
            .query(`
                INSERT INTO CampGroupCounts
                    (CampId, GroupId, ParticipantCount)
                SELECT @campId, GroupId, @count
                FROM Groups
                WHERE Name = @groupName
                AND IsParticipantGroup = 1
            `);

        if (result.rowsAffected[0] === 0) {
            throw new Error(`Gruppen "${groupName}" findes ikke i databasen`);
        }
    }
}


// Henter alle lejre fra databasen.
app.get('/camps', async (req, res) => {
    try {
        const sql = require('mssql');
        const pool = await connectToDatabase();

        const campsResult = await pool.request().query(`
            SELECT
                CampId AS id,
                Name AS name,
                CONVERT(varchar(10), StartDate, 105) AS startDate,
                CONVERT(varchar(10), EndDate, 105) AS endDate,
                IsAnnualRecurring AS isAnnualRecurring
            FROM Camps
            ORDER BY StartDate
        `);

        const countsResult = await pool.request().query(`
            SELECT
                CampGroupCounts.CampId,
                Groups.Name AS GroupName,
                CampGroupCounts.ParticipantCount
            FROM CampGroupCounts
            INNER JOIN Groups
                ON CampGroupCounts.GroupId = Groups.GroupId
        `);

        const participantsByCamp = {};

        for (const row of countsResult.recordset) {
            if (!participantsByCamp[row.CampId]) {
                participantsByCamp[row.CampId] = {};
            }

            participantsByCamp[row.CampId][row.GroupName] =
                String(row.ParticipantCount);
        }

        const camps = campsResult.recordset.map(camp => ({
            ...camp,
            participants: participantsByCamp[camp.id] || {}
        }));

        res.json(camps);

    } catch (error) {
        console.error('Fejl ved hentning af lejre:', error);
        res.status(500).json({
            error: 'Kunne ikke hente lejre',
            details: error.message
        });
    }
});


// Opretter en ny lejr i databasen.
app.post('/camps', async (req, res) => {
    const sql = require('mssql');
    let transaction;

    try {
        const { name, startDate, endDate, participants } = req.body;

        if (
            !name ||
            !String(name).trim() ||
            !/^\d{2}-\d{2}-\d{4}$/.test(startDate || '') ||
            !/^\d{2}-\d{2}-\d{4}$/.test(endDate || '')
        ) {
            return res.status(400).json({
                error: 'Lejrens navn og datoer skal udfyldes korrekt'
            });
        }

        const pool = await connectToDatabase();
        transaction = new sql.Transaction(pool);
        await transaction.begin();

        const result = await new sql.Request(transaction)
            .input('name', sql.NVarChar(255), String(name).trim())
            .input('startDate', sql.VarChar(10), startDate)
            .input('endDate', sql.VarChar(10), endDate)
            .input(
                'isAnnualRecurring',
                sql.Bit,
                req.body.isAnnualRecurring === true
            )
            .query(`
                INSERT INTO Camps
                    (Name, StartDate, EndDate, IsAnnualRecurring, CreatedAt)
                OUTPUT INSERTED.CampId
                VALUES (
                    @name,
                    CONVERT(date, @startDate, 105),
                    CONVERT(date, @endDate, 105),
                    @isAnnualRecurring,
                    SYSDATETIME()
                )
            `);

        const campId = result.recordset[0].CampId;

        await gemLejrDeltagerantal(
            transaction,
            campId,
            participants
        );

        await transaction.commit();

        res.status(201).json({
            message: 'Lejren er oprettet',
            id: campId
        });

    } catch (error) {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch (rollbackError) {
                console.error('Fejl ved rollback:', rollbackError);
            }
        }

        console.error('Fejl ved oprettelse af lejr:', error);

        res.status(500).json({
            error: 'Kunne ikke oprette lejr',
            details: error.message
        });
    }
});


// Opdaterer en eksisterende lejr.
app.put('/camps/:id', async (req, res) => {
    const sql = require('mssql');
    let transaction;

    try {
        const campId = Number(req.params.id);
        const { name, startDate, endDate, participants } = req.body;

        if (
            !Number.isInteger(campId) ||
            !name ||
            !String(name).trim() ||
            !/^\d{2}-\d{2}-\d{4}$/.test(startDate || '') ||
            !/^\d{2}-\d{2}-\d{4}$/.test(endDate || '')
        ) {
            return res.status(400).json({
                error: 'Lejrens oplysninger er ugyldige'
            });
        }

        const pool = await connectToDatabase();
        transaction = new sql.Transaction(pool);
        await transaction.begin();

        const result = await new sql.Request(transaction)
            .input('campId', sql.Int, campId)
            .input('name', sql.NVarChar(255), String(name).trim())
            .input('startDate', sql.VarChar(10), startDate)
            .input('endDate', sql.VarChar(10), endDate)
            .input(
                'isAnnualRecurring',
                sql.Bit,
                req.body.isAnnualRecurring === true
            )
            .query(`
                UPDATE Camps
                SET
                    Name = @name,
                    StartDate = CONVERT(date, @startDate, 105),
                    EndDate = CONVERT(date, @endDate, 105),
                    IsAnnualRecurring = @isAnnualRecurring
                WHERE CampId = @campId
            `);

        if (result.rowsAffected[0] === 0) {
            await transaction.rollback();
            return res.status(404).json({
                error: 'Lejren blev ikke fundet'
            });
        }

        await new sql.Request(transaction)
            .input('campId', sql.Int, campId)
            .query(`
                DELETE FROM CampGroupCounts
                WHERE CampId = @campId
            `);

        await gemLejrDeltagerantal(
            transaction,
            campId,
            participants
        );

        await transaction.commit();

        res.json({
            message: 'Lejren er opdateret'
        });

    } catch (error) {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch (rollbackError) {
                console.error('Fejl ved rollback:', rollbackError);
            }
        }

        console.error('Fejl ved opdatering af lejr:', error);

        res.status(500).json({
            error: 'Kunne ikke opdatere lejr',
            details: error.message
        });
    }
});


// Sletter en lejr fra databasen.
app.delete('/camps/:id', async (req, res) => {
    const sql = require('mssql');
    let transaction;

    try {
        const campId = Number(req.params.id);

        if (!Number.isInteger(campId)) {
            return res.status(400).json({
                error: 'Ugyldigt lejr-ID'
            });
        }

        const pool = await connectToDatabase();
        transaction = new sql.Transaction(pool);
        await transaction.begin();

        const existingCamp = await new sql.Request(transaction)
            .input('campId', sql.Int, campId)
            .query(`
                SELECT CampId
                FROM Camps
                WHERE CampId = @campId
            `);

        if (existingCamp.recordset.length === 0) {
            await transaction.rollback();
            return res.status(404).json({
                error: 'Lejren blev ikke fundet'
            });
        }

        await new sql.Request(transaction)
            .input('campId', sql.Int, campId)
            .query(`
                DELETE FROM CampGroupCounts
                WHERE CampId = @campId;

                DELETE FROM Camps
                WHERE CampId = @campId;
            `);

        await transaction.commit();

        res.json({
            message: 'Lejren er slettet'
        });

    } catch (error) {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch (rollbackError) {
                console.error('Fejl ved rollback:', rollbackError);
            }
        }

        console.error('Fejl ved sletning af lejr:', error);

        res.status(500).json({
            error: 'Kunne ikke slette lejr',
            details: error.message
        });
    }
});

console.log('TEST: Activities-route er registreret');

// Starter backend-serveren
app.listen(PORT, '0.0.0.0', () => {
    console.log(`FDF Planlaegger backend kører på port ${PORT}`);
});
