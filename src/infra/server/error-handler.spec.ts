import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';

import { RegisterCameraRequest } from '@app/dto/inputs/camera/register-camera-input.ts';
import { registerErrorHandler } from '@infra/server/error-handler.ts';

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
});
