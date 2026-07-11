import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { AgentKey, StepStatus } from '../../common/enums/generation.enums';
import { GenerationJob } from './generation-job.entity';

@Entity('generation_steps')
export class GenerationStep {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => GenerationJob, (job) => job.steps, { onDelete: 'CASCADE' })
  job!: GenerationJob;

  @Column({ type: 'enum', enum: AgentKey })
  agent!: AgentKey;

  @Column({ type: 'int', default: 0 })
  order!: number;

  @Column({ type: 'enum', enum: StepStatus, default: StepStatus.PENDING })
  status!: StepStatus;

  @Column({ type: 'varchar', length: 300, nullable: true })
  message!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @Column({ type: 'timestamptz', nullable: true })
  startedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  finishedAt!: Date | null;
}
