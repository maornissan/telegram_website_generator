import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AssetType } from '../../common/enums/generation.enums';
import { GenerationJob } from './generation-job.entity';

@Entity('generated_assets')
export class GeneratedAsset {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => GenerationJob, (job) => job.assets, { onDelete: 'CASCADE' })
  job!: GenerationJob;

  @Column({ type: 'enum', enum: AssetType })
  type!: AssetType;

  /** Path relative to the generated site root. */
  @Column({ type: 'varchar', length: 500 })
  path!: string;

  @Column({ type: 'int', default: 0 })
  bytes!: number;

  @Column({ type: 'jsonb', nullable: true })
  meta!: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt!: Date;
}
