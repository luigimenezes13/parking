import { z } from 'zod/v4';

import { RequestDto } from '@app/dto/request-dto.ts';
import { ForcePlateSessionRequestSchema } from '@app/dto/inputs/parking-session/force-plate-session-input.ts';

export const ForceOccupySpotRequestSchema = z.object({
  plate: ForcePlateSessionRequestSchema.shape.plate,
});

export type ForceOccupySpotRequestDTO = z.infer<typeof ForceOccupySpotRequestSchema> & {
  parkingSpotId: string;
};

export class ForceOccupySpotRequest extends RequestDto<ForceOccupySpotRequestDTO> {
  constructor(input: ForceOccupySpotRequestDTO) {
    super(input, ForceOccupySpotRequestSchema);
  }
}
