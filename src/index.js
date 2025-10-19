const Fastify = require('fastify');
const multipart = require('fastify-multipart');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const accountRoutes = require('./routes/accountRoutes.js');
const messageRoutes = require('./routes/messageRoutes.js');
const { pool } = require('./db.js');
const { bootstrapDatabase } = require('./bootstrap.js');
const openapiPath = path.join(process.cwd(), 'openapi.yaml');

dotenv.config();

const fastify = Fastify({ logger: true });
fastify.register(multipart);

// ensure upload dir
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// register routes
fastify.register(accountRoutes);
fastify.register(messageRoutes);

// serve OpenAPI spec and docs
fastify.get('/openapi.yaml', async (request, reply) => {
  if (!fs.existsSync(openapiPath)) return reply.code(404).send({ error: 'spec not found' });
  reply.header('Content-Type', 'application/yaml; charset=utf-8');
  return reply.send(fs.createReadStream(openapiPath));
});

fastify.get('/docs', async (request, reply) => {
  const redocHtml = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>API Docs</title>
    <style>
      body { margin: 0; padding: 0; }
      redoc { height: 100vh; }
    </style>
  </head>
  <body>
    <redoc spec-url="/openapi.yaml"></redoc>
    <script src="https://cdn.redoc.ly/redoc/latest/bundles/redoc.standalone.js"></script>
  </body>
</html>`;
  reply.header('Content-Type', 'text/html; charset=utf-8');
  return reply.send(redocHtml);
});

fastify.get('/swagger', async (request, reply) => {
  const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Swagger UI</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: '/openapi.yaml',
        dom_id: '#swagger-ui',
        presets: [SwaggerUIBundle.presets.apis],
      });
    </script>
  </body>
</html>`;
  reply.header('Content-Type', 'text/html; charset=utf-8');
  return reply.send(html);
});

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    // ensure DB exists and schema is applied before connecting pool
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
    await bootstrapDatabase(process.env.DATABASE_URL);
    await pool.query('SELECT 1');
    fastify.log.info('Database connected');
    await fastify.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`Server running on port ${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
})();
