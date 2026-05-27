import pool from '../db/pool.js';
import Cursor from 'pg-cursor';

export const getPaisesCursor = async (req, res) => {
    const client = await pool.connect();
    let cursor = null;
    
    try {
        const limit = parseInt(req.query.limit) || 10;
        const offset = parseInt(req.query.offset) || 0;
        
        const query = `
            SELECT p.nombre, p.continente, p.poblacion, 
                   pi.pib_2019, pi.pib_2020
            FROM paises p
            JOIN paises_pib pi ON p.nombre = pi.nombre
            ORDER BY p.nombre
        `;
        
        cursor = client.query(new Cursor(query));
        const rows = await cursor.read(offset + limit + 1);
        const data = rows.slice(offset, offset + limit);
        const hasMore = rows.length > offset + limit;
        
        res.json({ ok: true, data: data, hasMore: hasMore });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({ ok: false, mensaje: 'Error interno' });
    } finally {
        if (cursor) await cursor.close();
        client.release();
    }
};

export const createPais = async (req, res) => {
    const { nombre, continente, poblacion, pib_2019, pib_2020 } = req.body;
    
    if (!nombre || !continente || !poblacion || !pib_2019 || !pib_2020) {
        return res.status(400).json({ ok: false, mensaje: 'Todos los campos son requeridos' });
    }
    
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        await client.query('INSERT INTO paises (nombre, continente, poblacion) VALUES ($1, $2, $3)', 
            [nombre, continente, poblacion]);
        await client.query('INSERT INTO paises_pib (nombre, pib_2019, pib_2020) VALUES ($1, $2, $3)', 
            [nombre, pib_2019, pib_2020]);
        
        await client.query(
            `INSERT INTO paises_data_web (nombre_pais, accion) 
             VALUES ($1, $2) 
             ON CONFLICT (nombre_pais) DO UPDATE SET accion = $2`,
            [nombre, 1]);
        
        await client.query('COMMIT');
        
        res.status(201).json({ ok: true, mensaje: `País "${nombre}" agregado` });
        
    } catch (error) {
        await client.query('ROLLBACK');
        if (error.code === '23505') {
            return res.status(409).json({ ok: false, mensaje: `El país "${nombre}" ya existe` });
        }
        console.error(error);
        res.status(500).json({ ok: false, mensaje: 'Error interno' });
    } finally {
        client.release();
    }
};

export const deletePais = async (req, res) => {
    const { nombre } = req.params;
    
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Verificar si existe
        const existe = await client.query('SELECT nombre FROM paises WHERE nombre = $1', [nombre]);
        if (existe.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ ok: false, mensaje: `País "${nombre}" no existe` });
        }
        
        // Eliminar de paises_pib
        await client.query('DELETE FROM paises_pib WHERE nombre = $1', [nombre]);
        
        // Eliminar de paises
        await client.query('DELETE FROM paises WHERE nombre = $1', [nombre]);
        
        // Insert o update: si existe, actualiza accion = 0
        await client.query(
            `INSERT INTO paises_data_web (nombre_pais, accion) 
             VALUES ($1, $2) 
             ON CONFLICT (nombre_pais) DO UPDATE SET accion = $2`,
            [nombre, 0]);
        
        await client.query('COMMIT');
        
        res.json({ ok: true, mensaje: `País "${nombre}" eliminado` });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error en deletePais:', error);
        res.status(500).json({ ok: false, mensaje: error.message || 'Error interno' });
    } finally {
        client.release();
    }
};