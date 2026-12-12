import type { PrismaClient, Role } from '@prisma/client';

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  role: Role;
}

export interface IUserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  createUser(data: CreateUserInput): Promise<UserRecord>;
}

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        role: true,
      },
    });
  }

  async createUser(data: CreateUserInput): Promise<UserRecord> {
    return this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
      },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        role: true,
      },
    });
  }
}
