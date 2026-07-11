import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ImageSource } from '../../common/enums/image-source.enum';
import { OutputType } from '../../common/enums/output-type.enum';
import { WebsiteType } from '../../common/enums/website-type.enum';

@Entity('project_settings')
export class ProjectSettings {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  subject!: string | null;

  /** Explicit company / brand name shown in the logo and copy. When null, the
   *  pipeline derives one from the subject. */
  @Column({ type: 'varchar', length: 80, nullable: true })
  brandName!: string | null;

  @Column({ type: 'text', nullable: true })
  brief!: string | null;

  @Column({ type: 'int', default: 3 })
  pageCount!: number;

  @Column({ type: 'varchar', length: 80, nullable: true })
  country!: string | null;

  @Column({ type: 'varchar', length: 8, default: 'en' })
  languageCode!: string;

  @Column({ type: 'varchar', length: 40, default: 'English' })
  languageName!: string;

  @Column({ type: 'varchar', length: 3, default: 'ltr' })
  direction!: 'ltr' | 'rtl';

  @Column({ type: 'int', default: 6 })
  imageCount!: number;

  @Column({ type: 'enum', enum: ImageSource, default: ImageSource.STOCK })
  imageSource!: ImageSource;

  @Column({ type: 'enum', enum: WebsiteType, nullable: true })
  websiteType!: WebsiteType | null;

  @Column({ type: 'enum', enum: OutputType, default: OutputType.STATIC })
  outputType!: OutputType;

  @Column({ type: 'varchar', length: 9, default: '#2563eb' })
  primaryColor!: string;

  @Column({ type: 'varchar', length: 9, default: '#7c3aed' })
  accentColor!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
