const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = 3000;
const API_KEY = process.env.GOOGLE_API_KEY;
const SESSION_SECRET = crypto.randomBytes(32).toString('hex');

if (!API_KEY) {
    console.error('Error: GOOGLE_API_KEY no encontrada en .env');
    process.exit(1);
}

app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.static('.'));

const rateLimiter = new Map();
const RATE_LIMIT = 10;
const RATE_WINDOW = 60000;

function checkRateLimit(ip) {
    const now = Date.now();
    const userRequests = rateLimiter.get(ip) || [];
    const recentRequests = userRequests.filter(time => now - time < RATE_WINDOW);
    
    if (recentRequests.length >= RATE_LIMIT) {
        return false;
    }
    
    recentRequests.push(now);
    rateLimiter.set(ip, recentRequests);
    return true;
}

app.get('/api/places/textsearch', async (req, res) => {
    try {
        const clientIP = req.ip || req.connection.remoteAddress;
        
        if (!checkRateLimit(clientIP)) {
            return res.status(429).json({ error: 'Demasiadas solicitudes' });
        }
        
        const { query } = req.query;
        if (!query || query.length > 100) {
            return res.status(400).json({ error: 'Consulta inválida' });
        }
        
        const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${API_KEY}`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        delete data.html_attributions;
        delete data.next_page_token;
        
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

app.get('/api/places/details', async (req, res) => {
    try {
        const clientIP = req.ip || req.connection.remoteAddress;
        
        if (!checkRateLimit(clientIP)) {
            return res.status(429).json({ error: 'Demasiadas solicitudes' });
        }
        
        const { place_id } = req.query;
        if (!place_id || !/^[A-Za-z0-9_-]+$/.test(place_id)) {
            return res.status(400).json({ error: 'ID de lugar inválido' });
        }
        
        const fields = 'name,formatted_address,website,rating,formatted_phone_number';
        const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place_id}&fields=${fields}&key=${API_KEY}`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        delete data.html_attributions;
        
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});