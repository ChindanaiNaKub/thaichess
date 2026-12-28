import { describe, expect, it } from 'vitest';
import { AvatarImageError, createAvatarBlob } from '../lib/avatarImage';

describe('createAvatarBlob', () => {
  it('rejects unsupported image types before decoding', async () => {
    const file = new File(['gif'], 'avatar.gif', { type: 'image/gif' });

    await expect(createAvatarBlob(file)).rejects.toBeInstanceOf(AvatarImageError);
    await expect(createAvatarBlob(file)).rejects.toMatchObject({ code: 'type' });
  });

  it('rejects images larger than the source size limit', async () => {
    const file = new File([new Uint8Array(6 * 1024 * 1024)], 'huge.png', { type: 'image/png' });

    await expect(createAvatarBlob(file)).rejects.toBeInstanceOf(AvatarImageError);
    await expect(createAvatarBlob(file)).rejects.toMatchObject({ code: 'size' });
  });
});
