const { query } = require('./db.js');
const bcrypt = require('bcrypt');

async function verifyBasicAuth(encoded) {
  // encoded is base64 of login:password
  if (!encoded) return null;
  try {
    const buff = Buffer.from(encoded, 'base64');
    const [login, password] = buff.toString('utf8').split(':');
    if (!login || !password) return null;

    const res = await query('SELECT id, login, password_hash FROM users WHERE login = $1', [login]);
    if (res.rowCount === 0) return null;
    const user = res.rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return null;
    return { id: user.id, login: user.login };
  } catch (err) {
    return null;
  }
}

function fastifyAuthHook() {
  return async function (request, reply) {
    const auth = request.headers['authorization'];
    if (!auth || !auth.startsWith('Basic ')) {
      reply.header('WWW-Authenticate', 'Basic');
      reply.code(401).send({ error: 'Unauthorized' });
      return;
    }
    const encoded = auth.slice('Basic '.length).trim();
    const user = await verifyBasicAuth(encoded);
    if (!user) {
      reply.header('WWW-Authenticate', 'Basic');
      reply.code(401).send({ error: 'Unauthorized' });
      return;
    }
    request.user = user;
  };
}

module.exports = { verifyBasicAuth, fastifyAuthHook };