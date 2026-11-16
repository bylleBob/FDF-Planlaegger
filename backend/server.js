
// Importerer de pakker, som backend-serveren skal bruge
const express = require('express');
const cors = require('cors');
require('dotenv').config();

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

// Vælger porten til backend-serveren
const PORT = process.env.PORT || 3000;

// Starter backend-serveren
app.listen(PORT, '0.0.0.0', () => {
    console.log(`FDF Planlaegger backend kører på port ${PORT}`);
});
