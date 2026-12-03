import 'reflect-metadata';
import { request as httpRequest, type IncomingHttpHeaders } from 'node:http';
import { type AddressInfo } from 'node:net';

import cors from '@fastify/cors';
import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ActivityStreamController } from '@infra/controllers/activity-stream-controller.ts';
import { RegisterController } from '@infra/http/register-controller.ts';
import { InMemoryActivityBroadcaster } from '@infra/realtime/activity-broadcaster.ts';

const PARKING_LOT_ID = '11111111-1111-4111-8111-111111111111';
const DASHBOARD_ORIGIN = 'http://localhost:5173';

function readStreamHeaders(
  port: number,
): Promise<{ status?: number; headers: IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const streamRequest = httpRequest(
      {
        host: '127.0.0.1',
        port,
        path: `/parking-lots/${PARKING_LOT_ID}/activity-stream`,
        headers: { Origin: DASHBOARD_ORIGIN },
      },
      (response) => {
        resolve({ status: response.statusCode, headers: response.headers });
        streamRequest.destroy();
      },
    );
    streamRequest.on('error', reject);
    streamRequest.end();
  });
}

describe('ActivityStreamController', () => {
  let server: FastifyInstance;
  let port: number;

  beforeEach(async () => {
    server = Fastify();
    await server.register(cors, {
      methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    });
    RegisterController(server, new ActivityStreamController(new InMemoryActivityBroadcaster()));
    await server.listen({ port: 0, host: '127.0.0.1' });
    port = (server.server.address() as AddressInfo).port;
  });

  afterEach(async () => {
    await server.close();
  });

  it('should send the cors allow-origin header on the event stream response', async () => {
    const { status, headers } = await readStreamHeaders(port);

    expect(status).toBe(200);
    expect(headers['access-control-allow-origin']).toBe('*');
  });

  it('should keep the event stream headers', async () => {
    const { headers } = await readStreamHeaders(port);

    expect(headers['content-type']).toBe('text/event-stream');
    expect(headers['cache-control']).toBe('no-cache');
    expect(headers['x-accel-buffering']).toBe('no');
  });
});
