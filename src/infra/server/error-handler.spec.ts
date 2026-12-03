import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';

import { SpotNotFreeError } from '@domain/parking/errors/spot-not-free.ts';
import { SessionAlreadyHasSpotError } from '@domain/parking/errors/session-already-has-spot.ts';
import { RegisterCameraRequest } from '@app/dto/inputs/camera/register-camera-input.ts';
import { registerErrorHandler } from '@infra/server/error-handler.ts';

function serverThrowing(error: Error): FastifyInstance {
  const server = Fastify();
  registerErrorHandler(server);
  server.post('/boom', async () => {
    throw error;
  });
  return server;
}

describe('registerErrorHandler', () => {
  let server: FastifyInstance;

  afterEach(async () => {
    await server.close();
  });

  async function postCamera(body: Record<string, unknown>) {
    server = Fastify({ logger: false });
    registerErrorHandler(server);
    server.post('/cameras', async (request) => {
      const input = new RegisterCameraRequest({
        ...(request.body as { name: string; streamUrl: string }),
        parkingLotId: 'lot-1',
      });
      return input.props;
    });
    return server.inject({ method: 'POST', url: '/cameras', payload: body });
  }

  it('should answer 400 with the validation details when the request body is invalid', async () => {
    const response = await postCamera({ name: 'a', streamUrl: 'not-a-url' });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: 'BadRequestException',
      message: 'Too small: expected string to have >=2 characters',
      details: [
        {
          code: 'too_small',
          message: 'Too small: expected string to have >=2 characters',
          path: ['name'],
        },
        { code: 'invalid_format', message: 'Invalid URL', path: ['streamUrl'] },
      ],
    });
  });

  it('should keep the response body byte for byte identical for an invalid request body', async () => {
    const response = await postCamera({ name: 'a', streamUrl: 'not-a-url' });

    expect(response.body).toBe(
      '{"error":"BadRequestException","message":"Too small: expected string to have >=2 characters","details":[{"code":"too_small","message":"Too small: expected string to have >=2 characters","path":["name"]},{"code":"invalid_format","message":"Invalid URL","path":["streamUrl"]}]}',
    );
  });

  it('should let a valid request body through', async () => {
    const response = await postCamera({ name: 'Gate', streamUrl: 'http://cam.local/stream' });

    expect(response.statusCode).toBe(200);
  });

  it('should answer 409 when the spot is not free', async () => {
    server = serverThrowing(new SpotNotFreeError('A'));

    const response = await server.inject({ method: 'POST', url: '/boom' });

    expect(response.statusCode).toBe(409);
  });

  it('should answer 409 when the session already holds a spot', async () => {
    server = serverThrowing(new SessionAlreadyHasSpotError('session-id'));

    const response = await server.inject({ method: 'POST', url: '/boom' });

    expect(response.statusCode).toBe(409);
  });
});
