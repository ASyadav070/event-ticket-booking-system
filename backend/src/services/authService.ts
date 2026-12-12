import type { IUserRepository, UserRecord } from '../repositories/userRepository';
import {
  ConflictError,
  UnauthorizedError,
  ValidationError,
} from '../utils/errors';
import { signAccessToken, type UserRole } from '../utils/jwt';
import {
  comparePassword,
  hashPassword,
  validatePasswordComplexity,
} from '../utils/password';

export interface PublicUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface RegisterInput {
  email: string;
  password: string;
}

export interface RegisterResult {
  user: PublicUser;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  user: PublicUser;
  token: string;
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly jwtSecret: string,
  ) {}

  async register(input: RegisterInput): Promise<RegisterResult> {
    const email = normalizeEmail(input.email);

    if (!validatePasswordComplexity(input.password)) {
      throw new ValidationError(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character',
      );
    }

    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('VALIDATION_ERROR', 'Email already registered');
    }

    const passwordHash = await hashPassword(input.password);
    const created = await this.userRepository.createUser({
      email,
      passwordHash,
      role: 'USER',
    });

    return {
      user: toPublicUser(created),
    };
  }

  async login(input: LoginInput): Promise<LoginResult> {
    const email = normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await comparePassword(
      input.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!this.jwtSecret) {
      throw new Error('JWT_SECRET is not configured');
    }

    const token = signAccessToken(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
      },
      this.jwtSecret,
    );

    return {
      user: toPublicUser(user),
      token,
    };
  }
}
