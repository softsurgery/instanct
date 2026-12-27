import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { Request, Response } from 'express';
import { Observable, firstValueFrom, from } from 'rxjs';

export const PERMISSION_EVALUATION_DRY_RUN_HEADER =
  'x-permission-evaluation-dry-run';
export const PERMISSION_EVALUATION_ROLLED_BACK_HEADER =
  'x-permission-evaluation-rolled-back';

const READ_ONLY_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

class DryRunRollbackSentinel extends Error {
  constructor(
    readonly value?: unknown,
    readonly error?: unknown,
    readonly hasError = false,
  ) {
    super('Permission evaluation dry run rollback');
  }
}

@Injectable()
export class PermissionEvaluationDryRunInterceptor implements NestInterceptor {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();

    const dryRunHeader = req.headers?.[PERMISSION_EVALUATION_DRY_RUN_HEADER];
    if (dryRunHeader !== 'true') {
      return next.handle();
    }

    if (READ_ONLY_METHODS.has(req.method?.toUpperCase())) {
      return next.handle();
    }

    return from(this.runWithRollback(next, res));
  }

  private async runWithRollback(
    next: CallHandler,
    res: Response,
  ): Promise<unknown> {
    let sentinel: DryRunRollbackSentinel | undefined;

    try {
      await this.txHost.withTransaction(async () => {
        try {
          const result = await firstValueFrom(next.handle());
          sentinel = new DryRunRollbackSentinel(result);
        } catch (err) {
          sentinel = new DryRunRollbackSentinel(undefined, err, true);
        }
        // Always throw sentinel so @nestjs-cls/transactional rolls back the DB transaction
        throw sentinel;
      });
    } catch (err) {
      if (!(err instanceof DryRunRollbackSentinel)) {
        throw err;
      }
      sentinel = err;
    }

    if (!res.headersSent) {
      res.setHeader(PERMISSION_EVALUATION_ROLLED_BACK_HEADER, 'true');
    }

    if (sentinel?.hasError) {
      throw sentinel.error;
    }

    return sentinel?.value;
  }
}
