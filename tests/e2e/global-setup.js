import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const distributionDirectory = resolve('dist');
const contentTypes = Object.freeze({
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
});

const sendFile = async (request, response) => {
  const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
  const requestedPath = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
  const filePath = resolve(distributionDirectory, `.${requestedPath}`);
  const isInsideDistribution =
    filePath === distributionDirectory || filePath.startsWith(`${distributionDirectory}${sep}`);

  if (!isInsideDistribution) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  try {
    const contents = await readFile(filePath);
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(filePath)] ?? 'application/octet-stream',
    });
    response.end(contents);
  } catch {
    response.writeHead(404).end('Not found');
  }
};

export default async function globalSetup() {
  const server = createServer((request, response) => {
    sendFile(request, response);
  });

  await new Promise((resolveListening) => {
    server.listen(4173, '127.0.0.1', resolveListening);
  });

  return async () => {
    await new Promise((resolveClosed, rejectClosed) => {
      server.close((error) => (error ? rejectClosed(error) : resolveClosed()));
      server.closeAllConnections();
    });
  };
}
