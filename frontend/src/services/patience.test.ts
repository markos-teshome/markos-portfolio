import { NotAwakeError, patiently } from './patience';

describe('patiently', () => {
  it('asks a sleeping server again until it answers', async () => {
    const ask = vi.fn().mockRejectedValueOnce(new NotAwakeError()).mockRejectedValueOnce(new NotAwakeError()).mockResolvedValue('content');
    expect(await patiently(ask, { patience: 1000, pause: 1 })).toBe('content');
    expect(ask).toHaveBeenCalledTimes(3);
  });

  it('gives up when the time is over, and at once for a real error or without patience', async () => {
    const asleep = vi.fn().mockRejectedValue(new NotAwakeError());
    await expect(patiently(asleep, { patience: 20, pause: 5 })).rejects.toThrow(NotAwakeError);
    expect(asleep.mock.calls.length).toBeGreaterThan(1);
    const broken = vi.fn().mockRejectedValue(new Error('500'));
    await expect(patiently(broken, { patience: 1000, pause: 1 })).rejects.toThrow('500');
    expect(broken).toHaveBeenCalledTimes(1);
    const once = vi.fn().mockRejectedValue(new NotAwakeError());
    await expect(patiently(once, { patience: 0 })).rejects.toThrow(NotAwakeError);
    expect(once).toHaveBeenCalledTimes(1);
  });
});
