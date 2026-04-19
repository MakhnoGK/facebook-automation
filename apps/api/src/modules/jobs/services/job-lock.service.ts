import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { JobLockNotAcquiredError } from '../errors/job-lock-not-acquired.error';

@Injectable()
export class JobLockService {
  constructor(private readonly dataSource: DataSource) {}

  async withLock<T>(
    jobName: string,
    callback: () => Promise<T>,
  ): Promise<T> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    let lockAcquired = false;

    try {
      const result = (await queryRunner.query(
        'SELECT pg_try_advisory_lock(hashtext($1)) AS acquired',
        [jobName],
      )) as Array<{ acquired: boolean }>;

      lockAcquired = result[0]?.acquired === true;

      if (!lockAcquired) {
        throw new JobLockNotAcquiredError(jobName);
      }

      return callback();
    } finally {
      if (lockAcquired) {
        await queryRunner.query('SELECT pg_advisory_unlock(hashtext($1))', [
          jobName,
        ]);
      }

      await queryRunner.release();
    }
  }
}
