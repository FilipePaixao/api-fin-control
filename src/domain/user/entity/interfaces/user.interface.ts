import { IDocument } from './document.interface';
import { ISalary } from './salary.interface';
import { IUserProfile } from './user-profile.interface';

/** User data that is safe to return to its owner. */
interface IUserData {
  id: string;
  name: string;
  email: string;
  age?: number;
  document?: IDocument;
  salary?: ISalary;
  profile?: IUserProfile;
  createdAt: Date;
  updatedAt?: Date;
}

export interface IUser extends IUserData {
  passwordHash?: string;
}

export interface IUserPublicProfile extends IUserData {
  onboardingRequired?: boolean;
}

export interface IRegisterUserInput {
  name: string;
  email: string;
  password: string;
  document: IDocument;
  age?: number;
}
