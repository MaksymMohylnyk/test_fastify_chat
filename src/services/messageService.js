const { query } = require("../db.js");

async function createTextMessage(userId, text) {
  const res = await query(
    'INSERT INTO messages (user_id, type, text_content) VALUES ($1, $2, $3) RETURNING id, created_at',
    [userId, 'text', text]
  );
  return res.rows[0];
}

async function createFileMessage(userId, filename, filepath, mime) {
  const res = await query(
    'INSERT INTO messages (user_id, type, file_name, file_path, mime_type) VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at',
    [userId, 'file', filename, filepath, mime]
  );
  return res.rows[0];
}

async function listMessages(limit, offset) {
  const res = await query(
    `SELECT m.id, m.type, m.text_content, m.file_name, m.mime_type, m.created_at, u.login as user_login
     FROM messages m
     LEFT JOIN users u ON u.id = m.user_id
     ORDER BY m.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return res.rows;
}

async function getMessageById(id) {
  const res = await query('SELECT * FROM messages WHERE id = $1', [id]);
  return res.rows[0];
}
 
module.exports = {
  createTextMessage,
  createFileMessage,
  listMessages,
  getMessageById,
};
