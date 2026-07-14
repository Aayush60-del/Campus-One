import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RequestWithUser } from '@/common/interfaces/request-with-user.interface';
import { AuthenticatedUser } from '@/modules/auth/types/auth.types';

export const CurrentUser = createParamDecorator(
  (data: keyof AuthenticatedUser | undefined, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!data) {
      return user;
    }

    return user?.[data];
  },
);
