import { ECurrency } from '../entity/enums/ECurrency';
import { IAddress } from '../entity/interfaces/address.interface';
import { ISalary } from '../entity/interfaces/salary.interface';
import {
  IOnboardingStatus,
  IUserProfile,
} from '../entity/interfaces/user-profile.interface';
import { IUser, IUserPublicProfile } from '../entity/interfaces/user.interface';
import { IUserRepositoryRead } from '../repository/user.repository.read';
import { IUserRepositoryWrite } from '../repository/user.repository.write';

export interface IUserServiceDependencies {
  userRepositoryRead: IUserRepositoryRead;
  userRepositoryWrite: IUserRepositoryWrite;
}

export type ICreateUserInput = Pick<IUser, 'id' | 'name' | 'email'> & {
  createdAt?: Date;
};

export type IUpdateProfileInput = Pick<
  IUserProfile,
  'occupationArea' | 'investmentProfile' | 'livingSituation'
>;

export interface IUpdateSalaryInput {
  amount: number;
  currency: ECurrency;
  paymentDay?: number;
  source?: string;
}

export interface IUserService {
  createUser(input: ICreateUserInput): Promise<IUser>;
  listUsers(filter?: Partial<IUser>): Promise<IUser[]>;
  getUserById(id: string): Promise<IUser>;
  getUserByEmail(email: string): Promise<IUser>;
  updateUserById(id: string, changes: Partial<IUser>): Promise<IUser>;
  deleteUserById(id: string): Promise<IUser>;

  getAuthenticatedProfile(userId: string): Promise<IUserPublicProfile>;
  updateSalary(userId: string, input: IUpdateSalaryInput): Promise<ISalary>;
  updateProfileAddress(userId: string, input: IAddress): Promise<IAddress>;
  updateProfile(
    userId: string,
    input: IUpdateProfileInput,
  ): Promise<IUserProfile | undefined>;

  getOnboardingStatus(userId: string): Promise<IOnboardingStatus>;
  completeOnboarding(userId: string): Promise<IOnboardingStatus>;
}
