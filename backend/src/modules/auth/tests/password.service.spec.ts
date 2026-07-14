import { PasswordService } from '../services/password.service';

describe('PasswordService', () => {
  let service: PasswordService;

  beforeEach(() => {
    service = new PasswordService();
  });

  it('hashes and verifies a password with Argon2id', async () => {
    const hash = await service.hash('StrongPassword@123');

    expect(hash).not.toBe('StrongPassword@123');
    expect(hash).toContain('argon2id');
    await expect(service.verify(hash, 'StrongPassword@123')).resolves.toBe(true);
    await expect(service.verify(hash, 'WrongPassword@123')).resolves.toBe(false);
  });
});
