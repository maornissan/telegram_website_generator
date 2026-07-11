import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { GenerationJob } from './generation-job.entity';
import { ProjectSettings } from './project-settings.entity';

@Entity('website_projects')
export class WebsiteProject {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Telegram chat id that owns this project. */
  @Index()
  @Column({ type: 'varchar', length: 64 })
  ownerChatId!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ownerUserId!: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  slug!: string | null;

  /** True while this is the chat's active draft. */
  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @OneToOne(() => ProjectSettings, { cascade: true, eager: true })
  @JoinColumn()
  settings!: ProjectSettings;

  @OneToMany(() => GenerationJob, (job) => job.project)
  jobs!: GenerationJob[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
