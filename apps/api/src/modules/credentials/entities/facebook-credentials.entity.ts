import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'facebook_credentials' })
export class FacebookCredentialsEntity {
  @PrimaryGeneratedColumn({ name: 'id' })
  @ApiProperty()
  id!: number;

  @Column({ name: 'app_id', type: 'varchar' })
  @ApiProperty()
  appId!: string;

  @Column({ name: 'app_secret', type: 'varchar' })
  appSecret!: string;

  @Column({ name: 'user_access_token', type: 'text' })
  userAccessToken!: string;

  @Column({ name: 'page_access_token', type: 'text' })
  pageAccessToken!: string;

  @Column({ name: 'token_expires_at', type: 'timestamptz' })
  @ApiProperty()
  tokenExpiresAt!: Date;

  @Column({ name: 'last_refreshed_at', type: 'timestamptz' })
  @ApiProperty()
  lastRefreshedAt!: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @ApiProperty()
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  @ApiProperty()
  updatedAt!: Date;
}

export type FacebookCredentials = FacebookCredentialsEntity;
