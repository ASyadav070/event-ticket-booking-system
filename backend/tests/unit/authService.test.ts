import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/authService';
import type { IUserRepository, UserRecord } from '../../src/repositories/userRepository';
import { hashPassword } from '../../src/utils/password';
import { verifyAccessToken } from '../../src/utils/jwt';

describe('AuthService (FR-04, FR-05, FR-06, OD-01, OD-03, OD-04, OD-05)', () => {
  const jwtSecret = 'test-jwt-secret-key-at-least-32-characters';
  let mockUserRepo: IUserRepository;
  let authService: AuthService;

  beforeEach(() => {
    mockUserRepo = {
      findByEmail: vi.fn(),
      createUser: vi.fn(),
    };
    authService = new AuthService(mockUserRepo, jwtSecret);
  });

  describe('register', () => {
    it('registers a new USER with normalized email, hashed password, and no token', async () => {
      vi.mocked(mockUserRepo.findByEmail).mockResolvedValue(null);
      vi.mocked(mockUserRepo.createUser).mockImplementation(async (data) => ({
        id: '11111111-1111-1111-1111-111111111111',
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
      }));

      const result = await authService.register({
        email: '  Alice@Example.COM ',
        password: 'ValidPassword1!',
      });

      expect(mockUserRepo.findByEmail).toHaveBeenCalledWith('alice@example.com');
      expect(mockUserRepo.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'alice@example.com',
          role: 'USER',
        }),
      );
      const createdArgs = vi.mocked(mockUserRepo.createUser).mock.calls[0][0];
      expect(createdArgs.passwordHash).not.toBe('ValidPassword1!');
      expect(result).toEqual({
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          email: 'alice@example.com',
          role: 'USER',
        },
      });
      expect('token' in result).toBe(false);
    });

    it('rejects weak passwords violating OD-03 complexity', async () => {
      await expect(
        authService.register({
          email: 'alice@example.com',
          password: 'weak',
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
      expect(mockUserRepo.createUser).not.toHaveBeenCalled();
    });

    it('rejects duplicate email registration with 409 conflict (EC-22)', async () => {
      vi.mocked(mockUserRepo.findByEmail).mockResolvedValue({
        id: 'existing-id',
        email: 'alice@example.com',
        passwordHash: 'hash',
        role: 'USER',
      });

      await expect(
        authService.register({
          email: 'alice@example.com',
          password: 'ValidPassword1!',
        }),
      ).rejects.toMatchObject({
        statusCode: 409,
      });
      expect(mockUserRepo.createUser).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('authenticates valid credentials and returns user + 15-minute HS256 JWT', async () => {
      const passwordHash = await hashPassword('ValidPassword1!');
      const user: UserRecord = {
        id: '22222222-2222-2222-2222-222222222222',
        email: 'bob@example.com',
        passwordHash,
        role: 'USER',
      };
      vi.mocked(mockUserRepo.findByEmail).mockResolvedValue(user);

      const result = await authService.login({
        email: 'Bob@Example.COM',
        password: 'ValidPassword1!',
      });

      expect(result.user).toEqual({
        id: user.id,
        email: 'bob@example.com',
        role: 'USER',
      });
      expect('passwordHash' in result.user).toBe(false);

      const claims = verifyAccessToken(result.token, jwtSecret);
      expect(claims).toEqual({
        sub: user.id,
        email: 'bob@example.com',
        role: 'USER',
      });
    });

    it('returns generic 401 UNAUTHORIZED when email does not exist', async () => {
      vi.mocked(mockUserRepo.findByEmail).mockResolvedValue(null);

      await expect(
        authService.login({
          email: 'missing@example.com',
          password: 'ValidPassword1!',
        }),
      ).rejects.toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
        message: 'Invalid email or password',
      });
    });

    it('returns the same generic 401 UNAUTHORIZED when password is wrong', async () => {
      const passwordHash = await hashPassword('ValidPassword1!');
      vi.mocked(mockUserRepo.findByEmail).mockResolvedValue({
        id: '22222222-2222-2222-2222-222222222222',
        email: 'bob@example.com',
        passwordHash,
        role: 'USER',
      });

      await expect(
        authService.login({
          email: 'bob@example.com',
          password: 'WrongPassword1!',
        }),
      ).rejects.toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
        message: 'Invalid email or password',
      });
    });
  });
});
