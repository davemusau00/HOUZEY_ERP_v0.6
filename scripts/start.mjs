import { createServer } from 'node:http';
import worker from '../dist/server/index.js';
import { localDatabase, nodeHandler, nodeOptions } from '../server/node.mjs';

const options = nodeOptions(8788);
const db = localDatabase(options);
const server = createServer(nodeHandler(request => worker.fetch(request, { DB: db }), options));
server.on('close', () => db.close());
server.listen(options.port, options.host, () => console.log('HOUZEY ERP at http://' + options.host + ':' + options.port));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close());
