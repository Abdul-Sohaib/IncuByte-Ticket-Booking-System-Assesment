import { User, type UserDocument, type UserRole } from './user.model';

export interface CreateUserParams {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export const authRepository = {
  async findByEmail(email: string): Promise<UserDocument | null> {
    return User.findOne({ email: email.toLowerCase() });
  },

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  },

  async findById(id: string): Promise<UserDocument | null> {
    return User.findById(id);
  },

  async create(params: CreateUserParams): Promise<UserDocument> {
    return User.create(params);
  },
};
