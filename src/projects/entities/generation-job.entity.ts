import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { GenerationStatus } from '../../common/enums/generation.enums';
import { GeneratedAsset } from './generated-asset.entity';
import { GenerationStep } from './generation-step.entity';
import { WebsiteProject } from './website-project.entity';

@Entity('generation_jobs')
export class GenerationJob {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @ManyToOne(() => WebsiteProject, (project) => project.jobs, {
    onDelete: 'CASCADE',
  })
  project!: WebsiteProject;

  @Column({
    type: 'enum',
    enum: GenerationStatus,
    default: GenerationStatus.QUEUED,
  })
  status!: GenerationStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  outputDir!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  startedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  finishedAt!: Date | null;

  @Column({ type: 'int', nullable: true })
  durationMs!: number | null;

  @Column({ type: 'int', default: 0 })
  pageCount!: number;

  @Column({ type: 'int', default: 0 })
  imageCount!: number;

  @Column({ type: 'boolean', default: false })
  logoGenerated!: boolean;

  @Column({ type: 'text', nullable: true })
  error!: string | null;

  @OneToMany(() => GenerationStep, (step) => step.job, { cascade: true })
  steps!: GenerationStep[];

  @OneToMany(() => GeneratedAsset, (asset) => asset.job, { cascade: true })
  assets!: GeneratedAsset[];

  @CreateDateColumn()
  createdAt!: Date;
}
