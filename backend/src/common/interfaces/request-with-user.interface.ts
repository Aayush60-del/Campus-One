import { RequestWithId } from './request-with-id.interface';
import { AuthenticatedUser } from '@/modules/auth/types/auth.types';

export interface RequestWithUser extends RequestWithId {
  user?: AuthenticatedUser;
}
