import { Transactional } from '@nestjs-cls/transactional';
import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { DeepPartial, In } from 'typeorm';
import { UserRepository } from '../repositories/user.repository';
import { UserUploadService } from './user-upload.service';
import { UserEntity } from '../entities/user.entity';
import { UserNotFoundException } from '@softsurgery/nsa-um/errors/user/user.notfound.error';
import { UserUploadEntity } from '../entities/user-upload.entity';
import { CreateUserUploadDto } from '../dtos/user-upload/create-user-upload.dto';
import { UpdateUserUploadDto } from '../dtos/user-upload/update-user-upload.dto';
import { AbstractUserService } from '@softsurgery/nsa-um/services/abstract-user.service';
import { OAuthProvider } from '@softsurgery/nsa-auth/enums/oauth.enum';
import { hashPassword } from '@softsurgery/nsa-helpers/hash';
import { RefParamRepository } from '@softsurgery/nsa-reference-types/repositories/ref-param.repository';
import { RefParamEntity } from '@softsurgery/nsa-reference-types/entities/ref-param.entity';
import { StorageService } from '@softsurgery/nsa-storage/services/storage.service';
import { StorageFolderVariantService } from '@softsurgery/nsa-storage/services/storage-folder-variant.service';
import { STORAGE_FOLDER_SYSTEMATICS } from '@/app/constants/storage-systematics.constants';
import { UserConfigurationService } from './user-configuration.service';
import { NotificationService } from '@softsurgery/nsa-notifications/services/notification.service';
import { LoggerService } from '@softsurgery/nsa-logger/services/logger.service';
import { SessionService } from '@softsurgery/nsa-sessions/services/session.service';
import { ConfigurationNamespaceService } from '@softsurgery/nsa-configurations/services/configuration-namespace.service';

@Injectable()
export class UserService extends AbstractUserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly userUploadService: UserUploadService,
    private readonly userConfigurationService: UserConfigurationService,
    private readonly storageService: StorageService,
    private readonly storageFolderVariantService: StorageFolderVariantService,
    private readonly refParamRepository: RefParamRepository,
    private readonly notificationService: NotificationService,
    private readonly loggerService: LoggerService,
    @Inject(forwardRef(() => SessionService))
    private readonly sessionService: SessionService,
    private readonly configurationNamespaceService: ConfigurationNamespaceService,
  ) {
    super(userRepository);
  }

  //Extended Methods ===========================================================================

  @Transactional()
  async extendedSave(
    createUserDto: DeepPartial<UserEntity>,
    industries: number[] = [],
  ): Promise<UserEntity> {
    const { uploads, ...rest } = createUserDto;
    if (createUserDto.pictureId)
      await this.storageFolderVariantService.confirmAndAssign(
        createUserDto.pictureId,
        STORAGE_FOLDER_SYSTEMATICS.USER_PICTURES,
      );

    if (
      rest.source &&
      rest.source !== OAuthProvider.EMAIL &&
      !rest.emailVerified
    ) {
      rest.emailVerified = new Date();
    }

    const user = await this.userRepository.save({
      ...rest,
      password: rest.password ? await hashPassword(rest.password) : undefined,
    });

    await this.userConfigurationService.createPersonalMapConfiguration(user.id);

    await this.userUploadService.saveMany(
      uploads?.map((upload: DeepPartial<UserUploadEntity>, index) => ({
        userId: user.id,
        uploadId: upload.uploadId,
        order: index,
      })) || [],
    );

    if (industries && industries.length > 0) {
      await this.updateIndustries(user.id, industries);
    }

    return user;
  }

  @Transactional()
  async extendedUpdate(
    id: string,
    updateUserDto: DeepPartial<UserEntity>,
  ): Promise<UserEntity | null> {
    const { uploads, ...rest } = updateUserDto;
    const existingUser = (await this.findOneById(id)) as UserEntity;
    if (!existingUser) throw new UserNotFoundException();

    await this.userRepository.update(id, rest);
    //confirm new picture
    if (
      updateUserDto.pictureId &&
      updateUserDto.pictureId != existingUser.pictureId
    ) {
      await this.storageFolderVariantService.confirmAndAssign(
        updateUserDto.pictureId,
        STORAGE_FOLDER_SYSTEMATICS.USER_PICTURES,
      );
      if (existingUser.pictureId) {
        await StorageService.deleteUploadIfExists(
          this.storageService,
          existingUser.pictureId,
        );
      }
    }

    const updatedUser = await this.userRepository.findOne({
      where: { id },
      relations: ['uploads'],
    });

    if (!updatedUser) throw new UserNotFoundException();

    const existingUploads = updatedUser?.uploads?.map((j: UserUploadEntity) => {
      return {
        id: j.id,
        userId: j.userId,
        uploadId: j.uploadId,
        order: j.order,
      };
    });

    await this.userRepository.updateJunctionAssociations<
      Pick<UserUploadEntity, 'id' | 'userId' | 'uploadId' | 'order'>
    >({
      existingItems: existingUploads || [],
      updatedItems:
        uploads?.map((upload: UserUploadEntity, index) => ({
          id: upload.id,
          userId: id,
          uploadId: upload.uploadId,
          order: index,
        })) || [],
      keys: ['userId', 'uploadId'],
      onDelete: async (id: number) => this.userUploadService.softDelete(id),
      onCreate: async (j: CreateUserUploadDto) =>
        this.userUploadService.save({
          userId: id,
          uploadId: j.uploadId,
          order: j.order,
        }),
      onUpdate: async (id: number, item: UpdateUserUploadDto) =>
        this.userUploadService.update(id, item),
    });

    return updatedUser;
  }

  async getIndustries(id: string): Promise<number[]> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['industries'],
    });

    if (!user) throw new UserNotFoundException();

    return user.industries.map((industry) => industry.id);
  }

  async updateIndustries(
    id: string,
    industryIds: number[],
  ): Promise<UserEntity> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['industries'],
    });

    if (!user) throw new UserNotFoundException();

    let industries: RefParamEntity[] = [];

    if (industryIds && industryIds.length > 0) {
      const result = await this.refParamRepository.findAll({
        where: { id: In(industryIds) },
      });

      if (result) {
        if (Array.isArray(result)) {
          industries = result;
        } else {
          industries = [result];
        }
      }
    }

    user.industries = industries;
    return await this.userRepository.save(user);
  }

  async updateCover(id: string, coverId: number): Promise<UserEntity | null> {
    const user = await this.userRepository.findOneById(id);
    if (!user) throw new UserNotFoundException();

    if (coverId && coverId != user.coverId) {
      await this.storageFolderVariantService.confirmAndAssign(
        coverId,
        STORAGE_FOLDER_SYSTEMATICS.USER_COVERS,
      );
      if (user.coverId) {
        await StorageService.deleteUploadIfExists(
          this.storageService,
          user.coverId,
        );
      }
    }

    return this.userRepository.update(id, { coverId });
  }

  async updatePassword(
    id: string,
    password: string,
  ): Promise<UserEntity | null> {
    const user = await this.userRepository.findOneById(id);
    if (!user) throw new UserNotFoundException();

    return this.userRepository.update(id, {
      password: await hashPassword(password),
    });
  }

  @Transactional()
  override async softDelete(id: string) {
    const user = await this.userRepository.findOneById(id);
    if (!user) throw new UserNotFoundException();

    // Soft-delete related entities using their respective services
    await this.notificationService.softDeleteByUserId(id);
    await this.loggerService.softDeleteByUserId(id);
    await this.sessionService.softDeleteByUserId(id);
    await this.configurationNamespaceService.deleteByUserId(id);

    // Finally, soft-delete the user itself
    await this.userRepository.softDelete(id);
    return user;
  }

  /**
   * Permanently destroys a user and all associated records across the database.
   */
  @Transactional()
  override async destroy(id: string): Promise<UserEntity> {
    const user = await this.userRepository.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!user) throw new UserNotFoundException();

    const extraUploadIds = await this.userRepository.findUserUploadIds(id);
    const uploadIds = [user.pictureId, user.coverId, ...extraUploadIds].filter(
      (uploadId): uploadId is number => typeof uploadId === 'number',
    );

    await this.userRepository.destroy(id);

    const uniqueUploadIds = Array.from(new Set(uploadIds));
    if (uniqueUploadIds.length > 0) {
      try {
        await this.storageService.deleteMany(uniqueUploadIds);
      } catch {
        // Ignore missing/already-deleted storage assets
      }
    }

    return user;
  }
}
