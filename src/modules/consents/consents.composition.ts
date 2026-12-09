import { consentsRepository, userRepository } from '@/database/repositories';
import { ConsentsController } from './consents.controller';
import { ConsentsService } from './consents.service';

const consentsService = new ConsentsService(consentsRepository, userRepository);
export const consentsController = new ConsentsController(consentsService);
