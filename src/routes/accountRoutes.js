const { query } = require('../db.js');
const bcrypt = require('bcrypt');

async function accountRoutes(fastify) {
  fastify.post('/account/register', async (request, reply) => {
    const { login, password } = request.body || {};
    if (!login || !password) return reply.code(400).send({ error: 'login and password required' });

    const hash = await bcrypt.hash(password, 12);
    try {
      await query('INSERT INTO users (login, password_hash) VALUES ($1, $2)', [login, hash]);
      reply.code(201).send({ success: true });
    } catch (err) {
      if (err.code === '23505') return reply.code(409).send({ error: 'login already exists' });
      reply.code(500).send({ error: 'internal error' });
    }
  });
}

module.exports = accountRoutes;
