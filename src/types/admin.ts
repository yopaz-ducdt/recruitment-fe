import type { UserStatus } from './auth';

export interface UpdateUserStatusRequest {
  status: UserStatus;
}
